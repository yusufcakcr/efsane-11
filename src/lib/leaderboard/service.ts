import { createHash } from 'node:crypto';
import { dailyKey, previousDayKey } from '@/lib/daily';
import { parseDailyRun, replayDailyRun } from '@/lib/dailyRun';
import { TROPHY_TARGET_POINTS } from '@/lib/match/series';
import { checkNickname } from './nickname';
import { rankScore, TABLE_DAYS, TOP_ROWS, type ScoreRow, type Standings } from './standings';
import type { ScoreStorage } from './storage';

/** What the API answers: a status code and a JSON body. Kept apart from Next so tests can call it directly. */
export interface ServiceReply {
  status: number;
  body: Record<string, unknown>;
}

/** Results one network address may send per day; schools and offices share an address, so it is generous. */
export const SUBMISSIONS_PER_ADDRESS = 30;

const PLAYER_TOKEN = /^[A-Za-z0-9-]{16,64}$/;
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
/** The table never sees the device token itself, only a hash of it. */
const playerIdOf = (token: string) => sha256(`player:${token}`).slice(0, 24);

const fail = (status: number, error: string): ServiceReply => ({ status, body: { error } });

const tokenOf = (value: unknown) => (typeof value === 'string' && PLAYER_TOKEN.test(value) ? value : null);

/** Days whose table can be read: today and the kept days before it. */
const readableDays = (now: Date) => {
  const days = [dailyKey(now)];
  while (days.length < TABLE_DAYS) days.push(previousDayKey(days[days.length - 1]));
  return days;
};

export const readStandings = async (storage: ScoreStorage, input: { day?: string | null; token?: string | null }, now = new Date()): Promise<ServiceReply> => {
  const day = input.day || dailyKey(now);
  if (!DAY_KEY.test(day) || !readableDays(now).includes(day)) return fail(400, 'Bu günün tablosu yok.');
  const token = tokenOf(input.token);
  const [{ total, rows }, me] = await Promise.all([
    storage.top(day, TOP_ROWS),
    token ? storage.standing(day, playerIdOf(token)) : Promise.resolve(null),
  ]);
  const standings: Standings = { day, total, rows, me };
  return { status: 200, body: { ...standings } };
};

export interface SubmitInput {
  token: unknown;
  name: unknown;
  run: unknown;
  /** What the player's game showed; a different replay means the game and the server disagree. */
  claimed: unknown;
  /** Caller's network address, only hashed into a daily counter. */
  address: string;
  /** Salt for the address hash, so the counter keys cannot be turned back into addresses. */
  salt: string;
}

export const submitDailyRun = async (storage: ScoreStorage, input: SubmitInput, now = new Date()): Promise<ServiceReply> => {
  const token = tokenOf(input.token);
  if (!token) return fail(400, 'Oyuncu kimliği geçersiz.');
  const nickname = checkNickname(input.name);
  if (!nickname.ok) return fail(400, nickname.reason);
  const run = parseDailyRun(input.run);
  if (!run) return fail(400, 'Sonuç okunamadı.');

  const today = dailyKey(now);
  // A run started just before midnight belongs to the day before; that day's table still takes it.
  if (run.key !== today && run.key !== previousDayKey(today)) return fail(400, 'Bu günün tablosu kapandı.');

  const sent = await storage.count(`lb:sent:${today}:${sha256(`${input.salt}:${input.address}`).slice(0, 20)}`);
  if (sent > SUBMISSIONS_PER_ADDRESS) return fail(429, 'Bugün bu bağlantıdan çok fazla sonuç gönderildi.');

  const outcome = replayDailyRun(run);
  if (!outcome) return fail(422, 'Bu draft günün zarlarıyla oynanamaz.');
  const claimed = (typeof input.claimed === 'object' && input.claimed !== null ? input.claimed : {}) as Record<string, unknown>;
  const form = outcome.record.form.join('');
  if (claimed.points !== outcome.record.points || claimed.form !== form) return fail(422, 'Sonuç doğrulanamadı.');

  const playerId = playerIdOf(token);
  const row: ScoreRow = {
    name: nickname.name,
    points: outcome.record.points,
    goalsFor: outcome.record.goalsFor,
    goalsAgainst: outcome.record.goalsAgainst,
    form,
    champion: outcome.record.points >= TROPHY_TARGET_POINTS,
    formation: run.formation,
    captain: outcome.captain.name,
    rating: outcome.rating,
    at: now.toISOString(),
  };
  const created = await storage.addFirst(run.key, playerId, row, rankScore(outcome.record, run.key, now));
  const [me, total] = await Promise.all([storage.standing(run.key, playerId), storage.size(run.key)]);
  return { status: created ? 201 : 200, body: { created, day: run.key, total, me } };
};
