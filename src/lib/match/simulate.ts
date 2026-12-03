import { calculateFullMatch } from './engine';
import { buildOpponentLadder, buildSeriesMatches, getSeriesRecord, ladderRating, seriesFormBonus, TROPHY_TARGET_POINTS } from './series';
import type { Match, Rng, Team } from './types';

/** Plays a whole 5-match series without the UI; the result tells whether the cup was won. */
export const simulateSeries = (userTeam: Team, rng: Rng) => {
  let matches: Match[] = buildSeriesMatches(userTeam, buildOpponentLadder(ladderRating(userTeam), rng));
  matches.forEach((match, index) => {
    const result = calculateFullMatch(match.team1, match.team2, seriesFormBonus(getSeriesRecord(matches)), rng);
    matches = matches.map((entry, i) => (i === index ? { ...entry, score1: result.s1, score2: result.s2, winnerId: result.winnerId } : entry));
  });
  const record = getSeriesRecord(matches);
  return { record, champion: record.points >= TROPHY_TARGET_POINTS };
};

/** Share of series won over many seeded runs. */
export const cupRate = (makeTeam: () => Team, runs: number, rng: Rng) => {
  let cups = 0;
  for (let i = 0; i < runs; i += 1) if (simulateSeries(makeTeam(), rng).champion) cups += 1;
  return cups / runs;
};
