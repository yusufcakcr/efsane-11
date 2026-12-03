import { describe, expect, it } from 'vitest';
import { draftDaily, runFromStore, store } from '@/test/dailyDraft';
import { getCaptainRole } from './captain';
import { dailyDraftRng, dailyLadderRng, dailyMatchSeed } from './daily';
import { parseDailyRun, replayDailyRun } from './dailyRun';
import { replayDraft } from './draft';
import type { FormationType } from './formations';
import { mockSquads } from './mockData';
import { callCaptainMove, LiveMatch } from './match/live';
import { buildSeries, buildUserTeam, getSeriesRecord, seriesFormBonus } from './match/series';
import type { Match } from './match/types';

/** The series as the game plays it: minute by minute, a few minutes ahead, the captain's move called mid-match. */
const playLikeTheGame = (moves: (number | null)[]) => {
  const state = store();
  const key = state.dailyKey!;
  const userTeam = buildUserTeam({ rating: state.teamRating, mentality: state.mentality, players: state.selectedPlayers, formationId: state.formation, captainId: state.captainId, name: state.squadName });
  const captain = state.selectedPlayers.find((player) => player?.id === state.captainId)!;
  const role = getCaptainRole(captain)!;
  let matches: Match[] = buildSeries(userTeam, dailyLadderRng(key));
  matches.forEach((match, index) => {
    const live = new LiveMatch(match.team1, match.team2, seriesFormBonus(getSeriesRecord(matches)), dailyMatchSeed(key, match.matchday));
    for (let minute = 1; minute <= 90; minute += 1) {
      live.advanceTo(minute + 4);
      if (moves[index] === minute) callCaptainMove(live, captain, role, match.team1.isUser ? 1 : 2, minute);
    }
    const result = live.result();
    matches = matches.map((entry, i) => (i === index ? { ...entry, score1: result.s1, score2: result.s2 } : entry));
  });
  return getSeriesRecord(matches);
};

describe('Günün Draft\'ı replay', () => {
  it('the logged draft steps rebuild the same eleven with the day\'s dice', () => {
    draftDaily('4-3-3');
    const state = store();
    expect(state.draftLog.some((step) => step.startsWith('x.'))).toBe(true);
    expect(state.draftLog.some((step) => step.startsWith('m.'))).toBe(true);
    const replayed = replayDraft(state.draftLog, dailyDraftRng(state.dailyKey!));
    expect(replayed?.selectedPlayers.map((player) => player?.id)).toEqual(state.selectedPlayers.map((player) => player?.id));
  });

  it('the server replay ends every series exactly as the game played it, captain\'s moves included', () => {
    for (const formation of ['4-4-2', '4-2-3-1', '3-5-2'] as FormationType[]) {
      draftDaily(formation);
      for (const moves of [[null, null, null, null, null], [1, 30, 61, 89, 90], [45, null, 12, 77, null]]) {
        const outcome = replayDailyRun(runFromStore(moves));
        expect(outcome, formation).not.toBeNull();
        expect(outcome!.rating).toBe(store().teamRating);
        expect(outcome!.record).toEqual(playLikeTheGame(moves));
      }
    }
  });

  it('a calling minute changes the replay, so the moves really are part of the result', () => {
    draftDaily('4-4-2');
    const scores = new Set([null, 10, 30, 50, 70].map((minute) => {
      const record = replayDailyRun(runFromStore([minute, minute, minute, minute, minute]))!.record;
      return `${record.goalsFor}-${record.goalsAgainst}`;
    }));
    expect(scores.size).toBeGreaterThan(1);
  });

  it('refuses a draft the day\'s dice never offered', () => {
    draftDaily('4-4-2');
    const run = runFromStore([null, null, null, null, null]);
    const lastPick = run.steps.map((step) => step.startsWith('p.')).lastIndexOf(true);
    const [, slot, picked] = run.steps[lastPick].split('.');
    // Same slot, a player from a squad that was not on the table at that point.
    const outsider = mockSquads.find((squad) => !squad.players.some((player) => player.id === picked))!.players[0].id;
    const forged = { ...run, steps: run.steps.map((step, index) => (index === lastPick ? `p.${slot}.${outsider}` : step)) };
    expect(replayDailyRun(forged)).toBeNull();
    // Without a captain, or with a captain who is not in the eleven, the game would not have started the series.
    expect(replayDailyRun({ ...run, captainId: 'nobody' })).toBeNull();
  });

  it('reads only well-formed runs from the network', () => {
    draftDaily('4-4-2');
    const run = runFromStore([null, 20, null, null, null]);
    expect(parseDailyRun(JSON.parse(JSON.stringify(run)))).toEqual(run);
    expect(parseDailyRun({ ...run, moves: [null, 0, null, null, null] })).toBeNull();
    expect(parseDailyRun({ ...run, moves: [null, null] })).toBeNull();
    expect(parseDailyRun({ ...run, formation: '1-1-8' })).toBeNull();
    expect(parseDailyRun({ ...run, key: '03.12.2026' })).toBeNull();
    expect(parseDailyRun({ ...run, steps: Array(401).fill('r') })).toBeNull();
  });
});
