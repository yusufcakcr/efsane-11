import type { Player } from '@/types';
import type { MentalityType } from '@/store/useTeamStore';
import { getCaptainRole, teamRatingWithCaptain } from './captain';
import { dailyDraftRng, dailyLadderRng, dailyMatchSeed, type DailyRun } from './daily';
import { MAX_DRAFT_STEPS, replayDraft } from './draft';
import { FORMATIONS, type FormationType } from './formations';
import { callCaptainMove, LiveMatch } from './match/live';
import { buildSeries, buildUserTeam, getSeriesRecord, seriesFormBonus, SERIES_LENGTH } from './match/series';
import type { Match, SeriesRecord } from './match/types';

/**
 * Replays a Günün Draft'ı run from its steps: the same dice give the same rolls, opponents and matches,
 * so the server works the result out itself instead of trusting the points a browser sends.
 */

const MENTALITIES: readonly MentalityType[] = ['Gegenpress', 'ParkTheBus', 'Balanced'];
const FORMATION_IDS = new Set<string>(FORMATIONS.map((formation) => formation.id));
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

const isMoveMinute = (value: unknown): value is number | null =>
  value === null || (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 90);

/** Checks the shape of a run that came over the network; anything off is refused, not repaired. */
export const parseDailyRun = (value: unknown): DailyRun | null => {
  if (typeof value !== 'object' || value === null) return null;
  const run = value as Record<string, unknown>;
  if (typeof run.key !== 'string' || !DAY_KEY.test(run.key)) return null;
  if (typeof run.formation !== 'string' || !FORMATION_IDS.has(run.formation)) return null;
  if (!MENTALITIES.includes(run.mentality as MentalityType)) return null;
  if (typeof run.captainId !== 'string') return null;
  if (!Array.isArray(run.steps) || run.steps.length > MAX_DRAFT_STEPS || !run.steps.every((step) => typeof step === 'string' && step.length <= 40)) return null;
  if (!Array.isArray(run.moves) || run.moves.length !== SERIES_LENGTH || !run.moves.every(isMoveMinute)) return null;
  return {
    key: run.key,
    formation: run.formation as FormationType,
    mentality: run.mentality as MentalityType,
    captainId: run.captainId,
    steps: run.steps as string[],
    moves: run.moves as (number | null)[],
  };
};

export interface DailyRunOutcome {
  players: Player[];
  captain: Player;
  rating: number;
  record: SeriesRecord;
}

/** The run's result as the game computes it; null when the draft is not possible with that day's dice or the eleven is incomplete. */
export const replayDailyRun = (run: DailyRun): DailyRunOutcome | null => {
  const draft = replayDraft(run.steps, dailyDraftRng(run.key));
  if (!draft) return null;
  const lineup = draft.selectedPlayers;
  const players = lineup.filter((player): player is Player => player !== null);
  const captain = players.find((player) => player.id === run.captainId);
  const role = getCaptainRole(captain);
  // The game only starts the series with a full eleven and a captain.
  if (players.length !== lineup.length || !captain || !role) return null;

  const rating = teamRatingWithCaptain(lineup, captain.id);
  const userTeam = buildUserTeam({ rating, mentality: run.mentality, players: lineup, formationId: run.formation, captainId: captain.id, name: 'Efsane 11' });
  let matches: Match[] = buildSeries(userTeam, dailyLadderRng(run.key));

  matches.forEach((match, index) => {
    const live = new LiveMatch(match.team1, match.team2, seriesFormBonus(getSeriesRecord(matches)), dailyMatchSeed(run.key, match.matchday));
    const minute = run.moves[index];
    if (minute !== null) callCaptainMove(live, captain, role, match.team1.isUser ? 1 : 2, minute);
    const result = live.result();
    matches = matches.map((entry, i) => (i === index ? { ...entry, score1: result.s1, score2: result.s2, winnerId: result.winnerId } : entry));
  });

  return { players, captain, rating, record: getSeriesRecord(matches) };
};
