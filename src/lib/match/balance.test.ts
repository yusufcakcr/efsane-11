import { describe, expect, it } from 'vitest';
import type { Player, Position } from '@/types';
import type { MentalityType } from '@/store/useTeamStore';
import { FORMATIONS, FormationType } from '@/lib/formations';
import { getCaptainBonus } from '@/lib/captain';
import { mockSquads } from '@/lib/mockData';
import { LADDER_REFERENCE, buildOpponentLadder, buildUserTeam, ladderRating, ladderTargets } from './series';
import { cupRate } from './simulate';
import { seededRng } from './rng';

const RUNS = 3000;

/** Synthetic squad for a formation: every slot gets a player of that slot's position and the rating `rate` picks. */
const squad = (formationId: FormationType, rate: (position: string, index: number) => number): Player[] => {
  const formation = FORMATIONS.find((entry) => entry.id === formationId)!;
  return formation.positions.map((slot) => ({
    id: `p${slot.index}`,
    name: `Oyuncu ${slot.index}`,
    era: '00-01',
    position: slot.allowedPosition as Position,
    overall_rating: rate(slot.allowedPosition, slot.index),
    image_url: '',
    jersey_number: slot.index + 1,
  }));
};

const team = (opts: { formation?: FormationType; rate?: (position: string, index: number) => number; captainIndex?: number | null; mentality?: MentalityType; rating?: number }) => {
  const formationId = opts.formation ?? '4-3-3';
  const players = squad(formationId, opts.rate ?? (() => LADDER_REFERENCE));
  const captain = opts.captainIndex == null ? null : players[opts.captainIndex];
  // Same as the game: the shown team rating carries the captain's bonus.
  const rating = opts.rating ?? Math.round(players.reduce((total, player) => total + player.overall_rating, 0) / players.length) + getCaptainBonus(captain);
  const build = () => buildUserTeam({ rating, mentality: opts.mentality ?? 'Balanced', players, formationId, captainId: captain?.id ?? null, name: 'Test' });
  // A fixed `rating` also pins the ladder, so line effects are measured against the same opponents.
  return opts.rating == null ? build : () => ({ ...build(), strength: opts.rating });
};

const rate = (make: () => ReturnType<ReturnType<typeof team>>, seed: number) => cupRate(make, RUNS, seededRng(seed));
const pct = (value: number) => `${Math.round(value * 1000) / 10}%`;
const firstSlot = (formation: FormationType, position: string) => FORMATIONS.find((entry) => entry.id === formation)!.positions.find((slot) => slot.allowedPosition === position)!.index;

describe('maç dengesi', () => {
  it('kaptan seçmek kupa şansını artırır', () => {
    const none = rate(team({ captainIndex: null }), 1);
    const maestro = rate(team({ captainIndex: firstSlot('4-3-3', 'MO') }), 1);
    const keeper = rate(team({ captainIndex: 0 }), 1);
    console.log(`kaptan yok ${pct(none)} · Maestro ${pct(maestro)} · Son Kale ${pct(keeper)}`);
    expect(maestro - none).toBeGreaterThan(0.03);
    expect(keeper - none).toBeGreaterThan(0.02);
  });

  it('kaptan bonusu rakipleri güçlendirmez', () => {
    const plain = team({ captainIndex: null })();
    const captained = team({ captainIndex: firstSlot('4-3-3', 'MO') })();
    expect(captained.rating).toBeGreaterThan(plain.rating);
    expect(ladderTargets(ladderRating(captained))).toEqual(ladderTargets(ladderRating(plain)));
  });

  it('güçlü orta sahalı gerçek kadroda da Maestro kupa şansını düşürmez', () => {
    // Hagi, Alex and Sneijder in midfield: before the fix, naming Hagi captain lowered the cup rate.
    const ids = ['gs1_00', 'fb5_08', 'bjk3_03', 'gs4_00', 'gs2_13', 'fb7_08', 'gs7_00', 'gs8_13', 'fb8_14', 'gs10_13', 'fb9_14'];
    const all = mockSquads.flatMap((entry) => entry.players);
    const players = ids.map((id) => all.find((player) => player.id === id)!);
    const average = Math.round(players.reduce((total, player) => total + player.overall_rating, 0) / players.length);
    const make = (captainId: string | null) => () => {
      const captain = players.find((player) => player.id === captainId) ?? null;
      return buildUserTeam({ rating: average + getCaptainBonus(captain), mentality: 'Balanced', players, formationId: '4-3-3', captainId, name: 'Rüya' });
    };
    const none = rate(make(null), 9);
    const hagi = rate(make('gs7_00'), 9);
    console.log(`rüya 11: kaptan yok ${pct(none)} · Hagi (Maestro) ${pct(hagi)}`);
    expect(hagi).toBeGreaterThan(none);
  });

  it('iyi kaleci gol yemeyi azaltır', () => {
    const weak = rate(team({ rate: (position) => (position === 'KL' ? LADDER_REFERENCE - 8 : LADDER_REFERENCE), rating: LADDER_REFERENCE }), 2);
    const strong = rate(team({ rate: (position) => (position === 'KL' ? LADDER_REFERENCE + 7 : LADDER_REFERENCE), rating: LADDER_REFERENCE }), 2);
    console.log(`kaleci ${LADDER_REFERENCE - 8} ${pct(weak)} · kaleci ${LADDER_REFERENCE + 7} ${pct(strong)}`);
    expect(strong - weak).toBeGreaterThan(0.08);
  });

  it('diziliş kadronun güçlü hattına uyunca fark yaratır', () => {
    const attackHeavy = (position: string) => (['SF', 'SLK', 'SĞK'].includes(position) ? LADDER_REFERENCE + 7 : LADDER_REFERENCE - 4);
    const fourTwoFour = rate(team({ formation: '4-2-4', rate: attackHeavy, rating: LADDER_REFERENCE }), 3);
    const fiveThreeTwo = rate(team({ formation: '5-3-2', rate: attackHeavy, rating: LADDER_REFERENCE }), 3);
    console.log(`hücumcu kadro: 4-2-4 ${pct(fourTwoFour)} · 5-3-2 ${pct(fiveThreeTwo)}`);
    expect(fourTwoFour - fiveThreeTwo).toBeGreaterThan(0.04);
  });

  it('hiçbir zihniyet her durumda ezici değil', () => {
    const rates = (['Gegenpress', 'Balanced', 'ParkTheBus'] as MentalityType[]).map((mentality) => rate(team({ mentality }), 4));
    console.log(`Gegenpress ${pct(rates[0])} · Balanced ${pct(rates[1])} · ParkTheBus ${pct(rates[2])}`);
    expect(Math.max(...rates) - Math.min(...rates)).toBeLessThan(0.12);
  });

  it('daha iyi draft daha çok kupa getirir ama zirve garanti değil', () => {
    const weak = rate(team({ rate: () => LADDER_REFERENCE - 4 }), 5);
    const average = rate(team({ rate: () => LADDER_REFERENCE }), 5);
    const strong = rate(team({ rate: () => LADDER_REFERENCE + 4 }), 5);
    console.log(`${LADDER_REFERENCE - 4} ${pct(weak)} · ${LADDER_REFERENCE} ${pct(average)} · ${LADDER_REFERENCE + 4} ${pct(strong)}`);
    expect(strong - weak).toBeGreaterThan(0.15);
    expect(average).toBeGreaterThan(0.3);
    expect(average).toBeLessThan(0.65);
    expect(strong).toBeLessThan(0.9);
  });
});

describe('rakip merdiveni', () => {
  it('beş farklı gerçek kadro, zayıftan güçlüye', () => {
    const ladder = buildOpponentLadder(LADDER_REFERENCE, seededRng(6));
    expect(new Set(ladder.map((opponent) => opponent.name)).size).toBe(5);
    expect(ladder.map((opponent) => opponent.rating)).toEqual(ladderTargets(LADDER_REFERENCE));
    expect(ladderTargets(LADDER_REFERENCE)).toEqual([...ladderTargets(LADDER_REFERENCE)].sort((a, b) => a - b));
  });

  it('farklı oyunlarda farklı rakipler gelir', () => {
    const rng = seededRng(7);
    const runs = Array.from({ length: 20 }, () => buildOpponentLadder(LADDER_REFERENCE, rng).map((opponent) => opponent.name).join('|'));
    expect(new Set(runs).size).toBeGreaterThan(5);
  });
});
