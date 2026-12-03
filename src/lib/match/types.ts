import type { MentalityType } from '@/store/useTeamStore';
import type { CaptainLine } from '@/lib/captain';
import type { ClubKit } from '@/lib/clubColors';

/** Random source in [0, 1); injected so tests and seeded modes are reproducible. */
export type Rng = () => number;

export type Line = CaptainLine;

export type LineRatings = Record<Line, number>;

/** A player as the 2D pitch draws them: shirt number, line and side of the pitch (-1 left, 0 centre, 1 right). */
export interface LineupPlayer {
  name: string;
  number: number;
  line: Line;
  lane: number;
}

export interface Team {
  id: string;
  name: string;
  rating: number;
  /** The user's squad strength before the captain's display bonus; the opponent ladder follows this, not `rating`. */
  strength?: number;
  isUser?: boolean;
  mentality?: MentalityType | null;
  scorers: string[];
  attack: number;
  control: number;
  defense: number;
  goalkeeper: number;
  tempo: number;
  risk: number;
  discipline: number;
  /** Line the captain lifted, kept for the match report. */
  captainLine?: Line | null;
  /** Starting eleven for the pitch view; empty when a team has no known players. */
  lineup: LineupPlayer[];
  /** Club colours for opponents built from a real squad; the user's mixed eleven has none. */
  kit?: ClubKit | null;
}

export interface Match {
  id: string;
  matchday: number;
  team1: Team;
  team2: Team;
  score1: number | null;
  score2: number | null;
  winnerId: string | null;
  finalStats?: LiveStats;
}

export interface LiveStats {
  possession: number;
  shots1: number;
  onTarget1: number;
  shots2: number;
  onTarget2: number;
  xg1: number;
  xg2: number;
  corners1: number;
  corners2: number;
  yellow1: number;
  yellow2: number;
  red1: number;
  red2: number;
  momentum: number;
}

export interface MatchEvent {
  minute: number;
  team: 1 | 2;
  type: 'goal' | 'shot' | 'save' | 'corner' | 'card' | 'momentum' | 'info';
  text: string;
  score?: string;
  scorer?: string;
  xg?: number;
  card?: 'yellow' | 'red';
}

export interface FullMatchResult {
  s1: number;
  s2: number;
  winnerId: string | null;
  events: MatchEvent[];
  finalStats: LiveStats;
}

export interface SeriesRecord {
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  form: ('G' | 'B' | 'M')[];
}
