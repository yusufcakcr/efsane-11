import type { DailyResult } from '@/lib/daily';
import type { RankedRow, Standings } from './standings';

/** Browser side of the shared table: a random device id and the last nickname, kept in localStorage. */

const PLAYER_KEY = 'efsane11:player';
const ENDPOINT = '/api/leaderboard';
const PLAYER_HEADER = 'x-efsane-player';

interface PlayerIdentity {
  token: string;
  name: string;
}

const randomToken = () =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');

/** The device's player id, created on first use. Only a hash of it ever reaches the table. */
export const readPlayer = (): PlayerIdentity => {
  try {
    const stored = JSON.parse(window.localStorage.getItem(PLAYER_KEY) ?? 'null') as Partial<PlayerIdentity> | null;
    if (stored && typeof stored.token === 'string' && stored.token.length >= 16) return { token: stored.token, name: typeof stored.name === 'string' ? stored.name : '' };
  } catch {
    // Unreadable entry: start a new identity below.
  }
  const player = { token: randomToken(), name: '' };
  savePlayer(player);
  return player;
};

const savePlayer = (player: PlayerIdentity) => {
  try {
    window.localStorage.setItem(PLAYER_KEY, JSON.stringify(player));
  } catch {
    // Private mode: the id lasts for this page only.
  }
};

export type StandingsLoad = { state: 'ready'; standings: Standings } | { state: 'closed' } | { state: 'error'; message: string };

const errorOf = async (response: Response) => {
  try {
    const body = (await response.json()) as { error?: unknown };
    return typeof body.error === 'string' ? body.error : 'Bir şeyler ters gitti.';
  } catch {
    return 'Bir şeyler ters gitti.';
  }
};

export const fetchStandings = async (day: string): Promise<StandingsLoad> => {
  try {
    const response = await fetch(`${ENDPOINT}?day=${encodeURIComponent(day)}`, { headers: { [PLAYER_HEADER]: readPlayer().token }, cache: 'no-store' });
    if (response.status === 503) return { state: 'closed' };
    if (!response.ok) return { state: 'error', message: await errorOf(response) };
    return { state: 'ready', standings: (await response.json()) as Standings };
  } catch {
    return { state: 'error', message: 'Skor tablosuna ulaşılamadı.' };
  }
};

export type SubmitOutcome = { ok: true; me: RankedRow; total: number } | { ok: false; message: string };

/** Sends the day's official result; the server replays it and answers with the player's place. */
export const submitDailyResult = async (result: DailyResult, name: string): Promise<SubmitOutcome> => {
  if (!result.run) return { ok: false, message: 'Bu sonuç tablo açılmadan önce kaydedildi, gönderilemez.' };
  const player = readPlayer();
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: player.token, name, run: result.run, claimed: { points: result.points, form: result.form.join('') } }),
    });
    if (!response.ok) return { ok: false, message: await errorOf(response) };
    const body = (await response.json()) as { me: RankedRow | null; total: number };
    if (!body.me) return { ok: false, message: 'Sonuç kaydedildi ama sıran okunamadı.' };
    savePlayer({ ...player, name });
    return { ok: true, me: body.me, total: body.total };
  } catch {
    return { ok: false, message: 'Skor tablosuna ulaşılamadı.' };
  }
};
