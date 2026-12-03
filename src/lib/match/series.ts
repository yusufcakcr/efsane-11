import type { Player, Squad } from '@/types';
import type { MentalityType } from '@/store/useTeamStore';
import type { FormationType } from '@/lib/formations';
import { mockSquads } from '@/lib/mockData';
import { kitForClub } from '@/lib/clubColors';
import { FORMATIONS } from '@/lib/formations';
import { buildTeam, clamp, lineupFrom, squadLineRatings, userLineRatings } from './team';
import type { LineRatings, Match, Rng, SeriesRecord, Team } from './types';

export const SERIES_LENGTH = 5;
export const TROPHY_TARGET_POINTS = 10;

/** A solid draft: picking the best fitting player from each roll averages about 86, random picks about 82 (2026-12 ratings). */
export const LADDER_REFERENCE = 85;
/**
 * Opponent strengths around the reference, weakest first; the final opponent is above the user. One point
 * higher than when the ladder followed the captain-boosted rating, so a typical run is as hard as before.
 */
const LADDER_OFFSETS = [-5, -3, -1, 0, 2];
/** Share of the user's distance from the reference the ladder follows, so a better draft still pays off. */
const LADDER_FOLLOW = 0.5;
const OPPONENT_MENTALITIES: MentalityType[] = ['Balanced', 'Balanced', 'Gegenpress', 'ParkTheBus'];

const squadRating = (squad: Squad) => squad.players.reduce((total, player) => total + player.overall_rating, 0) / squad.players.length;

const shiftLines = (lines: LineRatings, by: number): LineRatings => ({
  goalkeeper: lines.goalkeeper + by,
  defense: lines.defense + by,
  control: lines.control + by,
  attack: lines.attack + by,
});

/** Leading outfield names, so goals in a match report come from that squad's real players. */
const squadScorers = (players: Player[]) =>
  players
    .filter((player) => player.position !== 'KL')
    .sort((a, b) => b.overall_rating - a.overall_rating)
    .slice(0, 5)
    .map((player) => player.name);

/**
 * What the opponent ladder follows: squad strength without the captain's display bonus. The captain
 * already pays off on the pitch (line bonus and the captain's move); if the bonus also raised the ladder,
 * naming a captain would make the opponents stronger and could cost the cup.
 */
export const ladderRating = (team: Team) => team.strength ?? team.rating;

export const ladderTargets = (userRating: number) =>
  LADDER_OFFSETS.map((offset) => Math.round(LADDER_REFERENCE + offset + (userRating - LADDER_REFERENCE) * LADDER_FOLLOW));

/**
 * Five different real squads, weakest to strongest. Each squad keeps its own line profile and is
 * shifted to its ladder strength, so a run never repeats the same five opponents in the same order.
 */
export const buildOpponentLadder = (userRating: number, rng: Rng = Math.random, squads: Squad[] = mockSquads): Team[] => {
  const used = new Set<string>();

  return ladderTargets(userRating).map((target, index) => {
    const candidates = squads
      .filter((squad) => !used.has(squad.id))
      .sort((a, b) => Math.abs(squadRating(a) - target) - Math.abs(squadRating(b) - target))
      .slice(0, 3);
    const squad = candidates[Math.floor(rng() * candidates.length)];
    used.add(squad.id);

    const rating = squadRating(squad);
    return buildTeam({
      id: `bot${index + 1}`,
      name: `${squad.teamName} ${squad.year}`,
      rating: target,
      mentality: OPPONENT_MENTALITIES[Math.floor(rng() * OPPONENT_MENTALITIES.length)],
      scorers: squadScorers(squad.players),
      lines: shiftLines(squadLineRatings(squad.players, rating), target - rating),
      lineup: lineupFrom(squad.players.map((player) => ({ position: player.position, player }))),
      kit: kitForClub(squad.teamName),
    });
  });
};

export const buildUserTeam = (input: {
  rating: number;
  mentality: MentalityType | null;
  players: (Player | null)[];
  formationId: FormationType | null;
  captainId: string | null;
  name: string;
}): Team => {
  const scorers = input.players
    .filter((player): player is Player => player !== null && player.position !== 'KL')
    .sort((a, b) => b.overall_rating - a.overall_rating)
    .slice(0, 7)
    .map((player) => player.name);
  const captain = input.players.find((player) => player?.id === input.captainId) ?? null;
  const placed = input.players.filter((player): player is Player => player !== null);
  const strength = placed.length ? Math.round(placed.reduce((total, player) => total + player.overall_rating, 0) / placed.length) : input.rating;

  const team = buildTeam({
    id: 'user',
    name: input.name || 'Efsane 11',
    rating: input.rating,
    isUser: true,
    mentality: input.mentality,
    scorers,
    // The team rating already includes the captain's display bonus; lines use raw ratings and the captain's line bonus instead.
    lines: userLineRatings(input.players, input.formationId, input.rating),
    captain,
    lineup: lineupFrom(
      (FORMATIONS.find((entry) => entry.id === input.formationId) ?? FORMATIONS[1]).positions.flatMap((slot) => {
        const player = input.players[slot.index];
        return player ? [{ position: slot.allowedPosition, player }] : [];
      }),
    ),
  });
  return { ...team, strength };
};

/** The five fixtures for this team: the ladder follows its strength, the dice pick the opponents. */
export const buildSeries = (userTeam: Team, rng: Rng): Match[] =>
  buildSeriesMatches(userTeam, buildOpponentLadder(ladderRating(userTeam), rng));

export const buildSeriesMatches = (userTeam: Team, opponents: Team[]): Match[] =>
  opponents.map((opponent, index) => {
    const userIsHome = index % 2 === 0;
    return {
      id: `series-${index + 1}`,
      matchday: index + 1,
      team1: userIsHome ? userTeam : opponent,
      team2: userIsHome ? opponent : userTeam,
      score1: null,
      score2: null,
      winnerId: null,
    };
  });

export const getSeriesRecord = (matches: Match[]): SeriesRecord =>
  matches.reduce<SeriesRecord>((record, match) => {
    if (match.score1 === null || match.score2 === null) return record;

    const userSide = match.team1.isUser ? 1 : 2;
    const userScore = userSide === 1 ? match.score1 : match.score2;
    const opponentScore = userSide === 1 ? match.score2 : match.score1;
    const next = {
      ...record,
      played: record.played + 1,
      goalsFor: record.goalsFor + userScore,
      goalsAgainst: record.goalsAgainst + opponentScore,
    };

    if (userScore > opponentScore) {
      next.wins += 1;
      next.points += 3;
      next.form = [...next.form, 'G'];
    } else if (userScore === opponentScore) {
      next.draws += 1;
      next.points += 1;
      next.form = [...next.form, 'B'];
    } else {
      next.losses += 1;
      next.form = [...next.form, 'M'];
    }

    next.goalDifference = next.goalsFor - next.goalsAgainst;
    return next;
  }, { played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, goalDifference: 0, points: 0, form: [] });

/** Momentum from earlier results in the series, applied to the user's lines in the next match. */
export const seriesFormBonus = (record: SeriesRecord) =>
  clamp(record.wins * 1.35 + record.draws * 0.45 - record.losses * 1.25, -4, 5);
