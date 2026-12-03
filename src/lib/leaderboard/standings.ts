import type { SeriesRecord } from '@/lib/match/types';

/** One line on the shared daily table. Only what is shown is stored: no device token, no address. */
export interface ScoreRow {
  name: string;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  /** Match by match: G win, B draw, M loss. */
  form: string;
  champion: boolean;
  formation: string;
  captain: string;
  rating: number;
  /** ISO time the result reached the table. */
  at: string;
}

export interface RankedRow extends ScoreRow {
  rank: number;
}

export interface Standings {
  day: string;
  total: number;
  rows: RankedRow[];
  /** The asking player's own line, when they are on the table. */
  me: RankedRow | null;
}

/** Days the table is kept, so last week's tables can still be looked at. */
export const TABLE_DAYS = 8;
export const TOP_ROWS = 10;

/** Istanbul has no daylight saving; the daily rolls over at +03:00 midnight. */
const dayStart = (day: string) => Date.parse(`${day}T00:00:00+03:00`);

/**
 * One number that orders the table: points, then goal difference, then goals scored, then whoever sent the
 * result first. Each part has its own decimal range, so a better part above always wins.
 */
export const rankScore = (record: Pick<SeriesRecord, 'points' | 'goalsFor' | 'goalsAgainst'>, day: string, at: Date) => {
  const difference = Math.max(-99, Math.min(99, record.goalsFor - record.goalsAgainst)) + 99;
  const scored = Math.min(99, record.goalsFor);
  const minutesLate = Math.max(0, Math.min(9_999, Math.floor((at.getTime() - dayStart(day)) / 60_000)));
  return record.points * 1e9 + difference * 1e6 + scored * 1e4 + (9_999 - minutesLate);
};
