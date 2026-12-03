import { Player } from '@/types';
import { FormationType } from './formations';
import { mockSquads, personKeyOf } from './mockData';

export type SavedRunOutcome = 'draft' | 'shared' | 'champion' | 'eliminated';

export interface SavedRun {
  id: string;
  createdAt: string;
  formation: FormationType;
  rating: number;
  captainId: string | null;
  playerIds: (string | null)[];
  outcome: SavedRunOutcome;
  headline?: string;
}

export interface LeaderboardEntry {
  player: Player;
  count: number;
}

export const STATS_UPDATED_EVENT = 'efsane11:stats-updated';

const STORAGE_KEY = 'efsane11:runs';
const allPlayers = mockSquads.flatMap((squad) => squad.players);

const getPlayerById = (id: string) => allPlayers.find((player) => player.id === id);

const hash = (value: string) => {
  let result = 0;
  for (let i = 0; i < value.length; i += 1) {
    result = ((result << 5) - result + value.charCodeAt(i)) | 0;
  }
  return Math.abs(result).toString(36);
};

/** Stored data can be hand-edited or left over from an older version; keep only entries the readers below can use. */
const isSavedRun = (value: unknown): value is SavedRun => {
  if (typeof value !== 'object' || value === null) return false;
  const run = value as Record<string, unknown>;
  return (
    typeof run.id === 'string' &&
    typeof run.createdAt === 'string' &&
    typeof run.formation === 'string' &&
    typeof run.rating === 'number' &&
    typeof run.outcome === 'string' &&
    Array.isArray(run.playerIds) &&
    run.playerIds.every((id) => id === null || typeof id === 'string')
  );
};

const readRawRuns = (): SavedRun[] => {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isSavedRun) : [];
  } catch {
    return [];
  }
};

const writeRawRuns = (runs: SavedRun[]) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(runs.slice(0, 40)));
  } catch {
    // Storage can be full or blocked (private mode); stats are optional, the game goes on.
    return;
  }
  window.dispatchEvent(new Event(STATS_UPDATED_EVENT));
};

export const saveTeamSnapshot = (input: Omit<SavedRun, 'id' | 'createdAt'>) => {
  const fingerprint = [
    input.outcome,
    input.formation,
    input.captainId ?? 'no-captain',
    input.playerIds.join('|'),
  ].join(':');

  const nextRun: SavedRun = {
    ...input,
    id: hash(fingerprint),
    createdAt: new Date().toISOString(),
  };

  const existing = readRawRuns().filter((run) => run.id !== nextRun.id);
  writeRawRuns([nextRun, ...existing]);
};

export const readSavedRuns = () => readRawRuns();

/** Counts by person, so Muslera 2012-13 and 2023-24 share one row; the row shows that person's highest rated season. */
export const readMostSelectedPlayers = (limit = 5): LeaderboardEntry[] => {
  const byPerson = new Map<string, LeaderboardEntry>();

  readRawRuns().forEach((run) => {
    run.playerIds.forEach((id) => {
      const player = id ? getPlayerById(id) : undefined;
      if (!player) return;
      const entry = byPerson.get(personKeyOf(player));
      if (!entry) {
        byPerson.set(personKeyOf(player), { player, count: 1 });
        return;
      }
      entry.count += 1;
      if (player.overall_rating > entry.player.overall_rating) entry.player = player;
    });
  });

  return Array.from(byPerson.values())
    .sort((a, b) => b.count - a.count || b.player.overall_rating - a.player.overall_rating)
    .slice(0, limit);
};
