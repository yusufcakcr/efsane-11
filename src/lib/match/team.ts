import type { Player } from '@/types';
import type { MentalityType } from '@/store/useTeamStore';
import { FORMATIONS, FormationType } from '@/lib/formations';
import { getCaptainRole } from '@/lib/captain';
import type { ClubKit } from '@/lib/clubColors';
import type { Line, LineRatings, LineupPlayer, Team } from './types';

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const rounded = (value: number) => Math.round(value * 100) / 100;

/** Outfield shape the depth bonus is measured against. Counts sum to 10, so the bonus is zero-sum across lines. */
const BASELINE_COUNTS: Record<Exclude<Line, 'goalkeeper'>, number> = { defense: 4, control: 3, attack: 3 };

/** Rating points a line gains (or loses) for each player above (or below) the baseline shape. */
export const DEPTH_BONUS_PER_PLAYER = 2.5;

export const lineOfPosition = (position: string): Line => {
  if (position === 'KL') return 'goalkeeper';
  if (position === 'STP' || position === 'SLB' || position === 'SĞB') return 'defense';
  if (position === 'MO') return 'control';
  return 'attack';
};

const average = (values: number[], fallback: number) =>
  values.length === 0 ? fallback : values.reduce((total, value) => total + value, 0) / values.length;

/**
 * Line ratings from (line, rating) pairs: each line is its players' average plus a depth bonus,
 * so a 4-2-4 really attacks harder and a 5-3-2 really defends deeper.
 */
const linesFromAssignments = (assignments: { line: Line; rating: number }[], fallback: number): LineRatings => {
  const byLine = (line: Line) => assignments.filter((entry) => entry.line === line).map((entry) => entry.rating);
  const depth = (line: Exclude<Line, 'goalkeeper'>) => (byLine(line).length - BASELINE_COUNTS[line]) * DEPTH_BONUS_PER_PLAYER;

  return {
    goalkeeper: average(byLine('goalkeeper'), fallback),
    defense: average(byLine('defense'), fallback) + depth('defense'),
    control: average(byLine('control'), fallback) + depth('control'),
    attack: average(byLine('attack'), fallback) + depth('attack'),
  };
};

/** User lines follow the formation's slots, not the players' natural positions. */
export const userLineRatings = (
  players: (Player | null)[],
  formationId: FormationType | null,
  fallback: number,
): LineRatings => {
  const formation = FORMATIONS.find((entry) => entry.id === formationId) ?? FORMATIONS[1];
  const assignments = formation.positions.flatMap((slot) => {
    const player = players[slot.index];
    return player ? [{ line: lineOfPosition(slot.allowedPosition), rating: player.overall_rating }] : [];
  });
  return linesFromAssignments(assignments, fallback);
};

/** Opponent squads have no formation, so their players' own positions decide the lines. */
export const squadLineRatings = (players: Player[], fallback: number): LineRatings =>
  linesFromAssignments(players.map((player) => ({ line: lineOfPosition(player.position), rating: player.overall_rating })), fallback);

/**
 * Every mentality adds the same +3 to the three outfield lines; they differ in where it goes and in tempo and risk.
 * The engine turns risk into exposure: a pressing side leaves space behind, which a deep block can counter into.
 */
const laneOfPosition = (position: string) => (position === 'SLB' || position === 'SLK' ? -1 : position === 'SĞB' || position === 'SĞK' ? 1 : 0);

/** Pitch lineup from (position, player) pairs; positions decide line and side. */
export const lineupFrom = (entries: { position: string; player: Player }[]): LineupPlayer[] =>
  entries.map(({ position, player }) => ({
    name: player.name,
    number: player.jersey_number,
    line: lineOfPosition(position),
    lane: laneOfPosition(position),
  }));

export const mentalityBoosts = (mentality: MentalityType | null | undefined) => {
  if (mentality === 'Gegenpress') {
    return { attack: 4, control: 1, defense: -2, tempo: 12, risk: 12, discipline: -6 };
  }

  if (mentality === 'ParkTheBus') {
    return { attack: -2, control: -3, defense: 8, tempo: -4, risk: -9, discipline: 5 };
  }

  return { attack: 1, control: 1, defense: 1, tempo: 0, risk: 0, discipline: 1 };
};

export const buildTeam = (input: {
  id: string;
  name: string;
  rating: number;
  mentality: MentalityType | null;
  scorers: string[];
  isUser?: boolean;
  lines?: LineRatings;
  captain?: Player | null;
  lineup?: LineupPlayer[];
  kit?: ClubKit | null;
}): Team => {
  const boosts = mentalityBoosts(input.mentality);
  const lines: LineRatings = { ...(input.lines ?? { goalkeeper: input.rating, defense: input.rating, control: input.rating, attack: input.rating }) };
  const role = getCaptainRole(input.captain);
  if (role) lines[role.line] += role.lineBonus;
  const disciplineBonus = role?.line === 'defense' ? 6 : 0;

  return {
    id: input.id,
    name: input.name,
    rating: input.rating,
    isUser: input.isUser,
    mentality: input.mentality,
    scorers: input.scorers.length > 0 ? input.scorers : [input.name],
    attack: Math.round(clamp(lines.attack + boosts.attack, 55, 99)),
    control: Math.round(clamp(lines.control + boosts.control, 55, 99)),
    defense: Math.round(clamp(lines.defense + boosts.defense, 55, 99)),
    goalkeeper: Math.round(clamp(lines.goalkeeper, 55, 99)),
    tempo: Math.round(clamp(70 + boosts.tempo + input.rating * 0.12, 45, 96)),
    risk: Math.round(clamp(45 + boosts.risk + (input.rating - 80) * 0.8, 18, 85)),
    discipline: Math.round(clamp(72 + boosts.discipline + disciplineBonus - boosts.risk * 0.25, 38, 96)),
    captainLine: role?.line ?? null,
    lineup: input.lineup ?? [],
    kit: input.kit ?? null,
  };
};
