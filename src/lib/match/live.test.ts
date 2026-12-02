import { describe, expect, it } from 'vitest';
import type { Player, Position } from '@/types';
import { FORMATIONS } from '@/lib/formations';
import { getCaptainRole } from '@/lib/captain';
import { buildOpponentLadder, buildSeriesMatches, buildUserTeam, getSeriesRecord, seriesFormBonus, TROPHY_TARGET_POINTS } from './series';
import { LiveMatch } from './live';
import { seededRng } from './rng';
import type { Match } from './types';

const squad = (): Player[] =>
  FORMATIONS.find((entry) => entry.id === '4-3-3')!.positions.map((slot) => ({
    id: `p${slot.index}`, name: `Oyuncu ${slot.index}`, era: '00-01', position: slot.allowedPosition as Position,
    overall_rating: 86, image_url: '', jersey_number: slot.index + 1,
  }));

const captainIndex = FORMATIONS.find((entry) => entry.id === '4-3-3')!.positions.find((slot) => slot.allowedPosition === 'MO')!.index;
const players = squad();
const captain = players[captainIndex];
const userTeam = () => buildUserTeam({ rating: 86, mentality: 'Balanced', players, formationId: '4-3-3', captainId: captain.id, name: 'Test' });

/** A series played through LiveMatch, optionally calling the captain's move at `moveMinute` in every match. */
const series = (seed: number, moveMinute: number | null) => {
  const rng = seededRng(seed);
  let matches: Match[] = buildSeriesMatches(userTeam(), buildOpponentLadder(86, rng));
  const role = getCaptainRole(captain)!;
  matches.forEach((match, index) => {
    const live = new LiveMatch(match.team1, match.team2, seriesFormBonus(getSeriesRecord(matches)), Math.floor(rng() * 1e9));
    if (moveMinute !== null) {
      live.advanceTo(moveMinute + 4);
      const side = match.team1.isUser ? 1 : 2;
      live.addBoost({ side, line: role.line, amount: role.move.amount, from: moveMinute + 1, to: moveMinute + role.move.minutes });
    }
    const result = live.result();
    matches = matches.map((entry, i) => (i === index ? { ...entry, score1: result.s1, score2: result.s2 } : entry));
  });
  return getSeriesRecord(matches).points >= TROPHY_TARGET_POINTS;
};

const cupRate = (moveMinute: number | null) => {
  let cups = 0;
  for (let seed = 1; seed <= 2000; seed += 1) if (series(seed, moveMinute)) cups += 1;
  return cups / 2000;
};

describe('canlı maç ve kaptan hamlesi', () => {
  it('hamlesiz canlı maç her seferinde aynı sonucu verir', () => {
    const [home, away] = buildOpponentLadder(86, seededRng(3)).slice(0, 2);
    const a = new LiveMatch(home, away, 0, 42).result();
    const b = new LiveMatch(home, away, 0, 42);
    b.advanceTo(30);
    expect(b.result()).toEqual(a);
  });

  it('hamle öncesindeki dakikalar değişmez', () => {
    const [home, away] = buildOpponentLadder(86, seededRng(4)).slice(0, 2);
    const plain = new LiveMatch(home, away, 0, 7).result();
    const boosted = new LiveMatch(home, away, 0, 7);
    boosted.advanceTo(50);
    boosted.addBoost({ side: 1, line: 'attack', amount: 8, from: 41, to: 50 });
    const result = boosted.result();
    const early = (events: typeof plain.events) => events.filter((event) => event.minute <= 40);
    expect(early(result.events)).toEqual(early(plain.events));
  });

  it('kaptan hamlesi kupa şansını artırır ama oyunu bozmaz', () => {
    const without = cupRate(null);
    const withMove = cupRate(60);
    console.log(`hamle yok ${Math.round(without * 1000) / 10}% · 60. dakikada Maestro hamlesi ${Math.round(withMove * 1000) / 10}%`);
    expect(withMove - without).toBeGreaterThan(0.02);
    expect(withMove - without).toBeLessThan(0.12);
  });
});
