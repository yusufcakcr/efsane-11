import { describe, expect, it } from 'vitest';
import { calculateFullMatch } from './engine';
import { buildOpponentLadder } from './series';
import { chancesFromEvents, PitchSim } from './pitchSim';
import { seededRng } from './rng';
import { LiveMatch } from './live';

/** Plays a whole match on the pitch at the given seconds per match minute, in 1/60 s steps. */
const playOnPitch = (seed: number, secondsPerMinute = 0.45) => {
  const rng = seededRng(seed);
  const [home, away] = buildOpponentLadder(86, rng).slice(1, 3);
  const result = calculateFullMatch(home, away, 0, rng);
  const sim = new PitchSim([home.lineup, away.lineup], chancesFromEvents(result.events), seededRng(seed + 1));
  const dt = 1 / 60;
  // Same rule as the match screen: the clock holds at a goal minute until the pitch has shown that goal.
  let minute = 0;
  let held = 0;
  while (minute < 90) {
    sim.step(dt, minute);
    const next = Math.min(90, minute + dt / secondsPerMinute);
    const waiting = sim.goals[0] + sim.goals[1] < sim.goalsDueBy(Math.floor(next));
    if (waiting && held < 12) held += dt;
    else {
      minute = next;
      held = 0;
    }
  }
  // Let the last chance finish travelling after the final whistle.
  for (let t = 0; t < 6; t += dt) sim.step(dt, 90);
  return { result, sim };
};

describe('2D saha', () => {
  it('her iki kadroyu 11 kişi dizer', () => {
    const { sim } = playOnPitch(1);
    expect(sim.players[0]).toHaveLength(11);
    expect(sim.players[1]).toHaveLength(11);
  });

  it('sahadaki goller motorun skoruyla aynı, pozisyonlar neredeyse hep oynanır', () => {
    let total = 0;
    let played = 0;
    for (let seed = 1; seed <= 25; seed += 1) {
      const { result, sim } = playOnPitch(seed);
      const chances = chancesFromEvents(result.events).length;
      expect(sim.goals, `seed ${seed}`).toEqual([result.s1, result.s2]);
      // By design a missed shot the pitch reaches too late is skipped (goals never are); that only happens when chances bunch up.
      expect(chances - sim.chancesPlayed, `seed ${seed}`).toBeLessThanOrEqual(1);
      total += chances;
      played += sim.chancesPlayed;
    }
    expect(played / total).toBeGreaterThan(0.98);
  });

  it('hızlı modda da skor tutar', () => {
    for (let seed = 30; seed <= 40; seed += 1) {
      const { result, sim } = playOnPitch(seed, 0.15);
      expect(sim.goals, `seed ${seed}`).toEqual([result.s1, result.s2]);
    }
  });

  it('oyuncular saha dışına çıkmaz', () => {
    const { sim } = playOnPitch(5);
    sim.players.flat().forEach((player) => {
      expect(player.x).toBeGreaterThanOrEqual(1);
      expect(player.x).toBeLessThanOrEqual(99);
      expect(player.y).toBeGreaterThanOrEqual(1);
      expect(player.y).toBeLessThanOrEqual(63);
    });
  });
});

describe('kaptan hamlesinden sonra 2D saha', () => {
  it('maç ortasında pozisyonlar değişse de sahadaki goller final skoruyla aynı', () => {
    for (let seed = 50; seed <= 70; seed += 1) {
      const rng = seededRng(seed);
      const [home, away] = buildOpponentLadder(86, rng).slice(1, 3);
      const live = new LiveMatch(home, away, 0, seed * 13);
      live.advanceTo(5);
      const sim = new PitchSim([home.lineup, away.lineup], chancesFromEvents(live.events), seededRng(seed + 1));
      const dt = 1 / 60;
      let minute = 1;
      let held = 0;
      let moved = false;
      while (minute < 90) {
        const whole = Math.floor(minute);
        live.advanceTo(whole + 4);
        if (!moved && whole >= 40) {
          moved = true;
          live.addBoost({ side: 1, line: 'attack', amount: 12, from: whole + 1, to: whole + 15 });
          live.advanceTo(whole + 4);
        }
        sim.updateChances(chancesFromEvents(live.events));
        sim.step(dt, minute);
        const next = Math.min(90, minute + dt / 0.45);
        if (sim.goals[0] + sim.goals[1] < sim.goalsDueBy(Math.floor(next)) && held < 12) held += dt;
        else {
          minute = next;
          held = 0;
        }
      }
      for (let t = 0; t < 6; t += dt) sim.step(dt, 90);
      const result = live.result();
      expect(sim.goals, `seed ${seed}`).toEqual([result.s1, result.s2]);
    }
  });
});
