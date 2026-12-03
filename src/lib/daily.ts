import { seededRng } from './match/rng';
import type { Rng } from './match/types';
import type { DraftStep } from './draft';
import type { FormationType } from './formations';
import type { MentalityType } from '@/store/useTeamStore';

/**
 * "Günün Draft'ı": everyone gets the same dice on the same day (Istanbul time). The day's seed drives
 * three independent streams so drafting choices never shift the opponents or the matches.
 */

const LAUNCH_DAY = '2026-12-02';
const STORAGE_PREFIX = 'efsane11:daily:';
export const SITE_HOST = 'efsane-11.vercel.app';

/** Calendar day in Istanbul as YYYY-MM-DD; the daily rolls over at Turkish midnight. */
export const dailyKey = (date: Date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

/** The day before `key`, for runs started before midnight and for yesterday's table. */
export const previousDayKey = (key: string) => new Date(Date.parse(`${key}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

/** Challenge number counted from launch day, which is #1. */
export const dailyNumber = (key: string) =>
  Math.round((Date.parse(`${key}T00:00:00Z`) - Date.parse(`${LAUNCH_DAY}T00:00:00Z`)) / 86_400_000) + 1;

/** FNV-1a hash of the day key: a stable 32-bit seed. */
export const dailySeed = (key: string) => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
};

export const dailyDraftRng = (key: string): Rng => seededRng(dailySeed(key) ^ 0x9e3779b9);
export const dailyLadderRng = (key: string): Rng => seededRng(dailySeed(key) ^ 0x85ebca6b);
export const dailyMatchSeed = (key: string, matchday: number) => (dailySeed(key) + matchday * 1009) >>> 0;

/** Everything needed to replay a daily run on the server: the draft steps, the setup and the captain's moves. */
export interface DailyRun {
  key: string;
  formation: FormationType;
  mentality: MentalityType;
  captainId: string | null;
  steps: DraftStep[];
  /** Minute the captain's move was called in each of the five matches, null when it was not. */
  moves: (number | null)[];
}

export interface DailyResult {
  key: string;
  points: number;
  form: ('G' | 'B' | 'M')[];
  champion: boolean;
  formation: string;
  captain: string | null;
  captainRole: string | null;
  rating: number;
  /** Missing on results saved before the shared leaderboard; those cannot be sent to it. */
  run?: DailyRun;
}

const isDailyResult = (value: unknown): value is DailyResult => {
  if (typeof value !== 'object' || value === null) return false;
  const result = value as Record<string, unknown>;
  return typeof result.key === 'string' && typeof result.points === 'number' && Array.isArray(result.form) && typeof result.champion === 'boolean';
};

export const readDailyResult = (key: string): DailyResult | null => {
  if (typeof window === 'undefined') return null;
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_PREFIX + key) ?? 'null');
    return isDailyResult(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

/** Keeps only the first finished run of the day; replays the same day are practice. Returns whether it was saved. */
export const saveDailyResult = (result: DailyResult): boolean => {
  if (typeof window === 'undefined' || readDailyResult(result.key)) return false;
  try {
    window.localStorage.setItem(STORAGE_PREFIX + result.key, JSON.stringify(result));
    return true;
  } catch {
    return false;
  }
};

const FORM_SQUARE: Record<'G' | 'B' | 'M', string> = { G: '🟩', B: '🟨', M: '🟥' };

/** Wordle-style result to paste anywhere: number, points, match-by-match squares, captain. */
export const dailyShareText = (result: DailyResult) =>
  [
    `EFSANE-11 · Günün Draft'ı #${dailyNumber(result.key)}`,
    `${result.champion ? '🏆' : '❌'} ${result.points}/15 puan`,
    result.form.map((outcome) => FORM_SQUARE[outcome]).join(''),
    result.captain ? `Kaptan: ${result.captain}${result.captainRole ? ` (${result.captainRole})` : ''} · ${result.formation} · R${result.rating}` : `${result.formation} · R${result.rating}`,
    SITE_HOST,
  ].join('\n');
