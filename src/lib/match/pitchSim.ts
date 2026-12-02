import type { Line, LineupPlayer, MatchEvent, Rng } from './types';

/**
 * 2D pitch playback for a match the engine has already decided. Players move with the
 * behaviour of docs/prototypes/mac-motoru-v3.html (defensive line, press and cover, marking,
 * runs into space, scored passing, constant-speed ball). The pitch never decides a result:
 * a director steers possession towards each engine chance and plays it out with the engine's outcome.
 *
 * Coordinates: x 0..100 along the pitch (side 0 attacks towards 100), y 0..64 across it.
 */

export type Side = 0 | 1;

export interface SimPlayer {
  side: Side;
  index: number;
  line: Line;
  name: string;
  number: number;
  offX: number;
  offY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  lock: boolean;
  press: boolean;
}

type BallMode = 'held' | 'pass' | 'shot' | 'loose' | 'reset';

interface Ball {
  x: number;
  y: number;
  mode: BallMode;
  toX: number;
  toY: number;
  speed: number;
  trail: { x: number; y: number }[];
}

export interface ScriptedChance {
  minute: number;
  side: Side;
  outcome: 'goal' | 'save' | 'miss';
  scorer?: string;
}

const RUN_SPEED = 8;
const PASS_SPEED = 36;
const SHOT_SPEED = 62;
/** Minutes before a chance at which the director starts steering possession towards it. */
const LEAD_MINUTES = 2.5;
/** A missed shot or save the pitch reaches this many minutes late is skipped; goals are never skipped. */
const STALE_MINUTES = 1.5;
const LINE_DEPTH: Record<Line, number> = { goalkeeper: 0, defense: 0, control: 12, attack: 25 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const forward = (side: Side) => (side === 0 ? 1 : -1);
const ownGoalX = (side: Side) => (side === 0 ? 0 : 100);

/** Engine events that end in a shot become scripted chances; cards and info lines stay in the commentary. */
export const chancesFromEvents = (events: MatchEvent[]): ScriptedChance[] =>
  events
    .filter((event) => event.type === 'goal' || event.type === 'save' || event.type === 'shot' || event.type === 'corner')
    .map((event) => ({
      minute: event.minute,
      side: (event.team === 1 ? 0 : 1) as Side,
      outcome: (event.type === 'goal' ? 'goal' : event.type === 'save' ? 'save' : 'miss') as ScriptedChance['outcome'],
      scorer: event.scorer,
    }))
    .sort((a, b) => a.minute - b.minute);

/** Spreads each line across the pitch, left lane first; the side attacking left mirrors so its left wing stays on its left. */
const placeLineup = (lineup: LineupPlayer[], side: Side): SimPlayer[] => {
  const order: Line[] = ['goalkeeper', 'defense', 'control', 'attack'];
  return order.flatMap((line) => {
    const group = lineup.filter((player) => player.line === line).sort((a, b) => a.lane - b.lane);
    return group.map((player, k) => {
      const spread = line === 'goalkeeper' ? 32 : 8 + (48 * (k + 0.5)) / group.length;
      const offY = side === 0 ? spread : 64 - spread;
      return {
        side, index: 0, line, name: player.name, number: player.number,
        offX: LINE_DEPTH[line], offY,
        x: side === 0 ? (line === 'goalkeeper' ? 5 : 30) : (line === 'goalkeeper' ? 95 : 70),
        y: offY, vx: 0, vy: 0, tx: 0, ty: 0, lock: false, press: false,
      };
    });
  }).map((player, index) => ({ ...player, index }));
};

export class PitchSim {
  readonly players: [SimPlayer[], SimPlayer[]];
  readonly ball: Ball = { x: 50, y: 32, mode: 'held', toX: 50, toY: 32, speed: 0, trail: [] };
  /** Side in possession and the index of the player holding (or last receiving) the ball. */
  owner: Side = 0;
  holder = 0;
  defensiveLine: [number, number] = [30, 70];
  /** Goals the pitch has played out per side; always ends equal to the engine score. */
  readonly goals: [number, number] = [0, 0];
  /** Scripted chances played out so far. */
  get chancesPlayed() {
    return this.chanceIndex;
  }
  private decideIn = 1.1;
  private tackleClock = 0;
  private pause = 0;
  private chaser: SimPlayer | null = null;
  private onArrive: (() => void) | null = null;
  private chanceIndex = 0;
  private active: ScriptedChance | null = null;
  private executed = false;
  private shootOnReceive: SimPlayer | null = null;

  constructor(lineups: [LineupPlayer[], LineupPlayer[]], private chances: ScriptedChance[], private readonly rng: Rng = Math.random) {
    this.players = [placeLineup(lineups[0], 0), placeLineup(lineups[1], 1)];
    this.holder = this.kickoffTaker(0);
  }

  /** True once the match has started; before that the pitch only shows the kick-off shape. */
  private running = false;

  get holderPlayer(): SimPlayer | null {
    return this.running && this.ball.mode === 'held' ? this.players[this.owner][this.holder] ?? null : null;
  }

  /** Before kick-off and after the whistle: players walk into shape, the ball stays put. */
  idle(dt: number) {
    if (this.players[0].length === 0 || this.players[1].length === 0) return;
    this.players.forEach((team, side) => team.forEach((player) => {
      player.tx = this.kickoffX(side as Side, player.line);
      player.ty = player.offY;
    }));
    this.move(dt);
  }

  private kickoffX(side: Side, line: Line) {
    const depth = line === 'goalkeeper' ? 5 : line === 'defense' ? 22 : line === 'control' ? 36 : 46;
    return ownGoalX(side) + forward(side) * depth;
  }

  /** Advances the pitch by dt seconds; `minute` is the match clock the engine replay is showing. */
  step(dt: number, minute: number) {
    if (this.players[0].length === 0 || this.players[1].length === 0) return;
    this.running = true;
    this.direct(minute);
    this.plan();
    if (this.pause > 0) {
      this.pause -= dt;
      this.move(dt);
      return;
    }
    if (this.ball.mode === 'held') this.carry(dt);
    else this.flyBall(dt);
    if (this.ball.mode === 'loose') this.chaseLoose();
    this.move(dt);
  }

  private opponents(side: Side) {
    return this.players[side === 0 ? 1 : 0];
  }

  private kickoffTaker(side: Side) {
    const team = this.players[side];
    const index = team.findIndex((player) => player.line === 'control');
    return index >= 0 ? index : Math.min(5, team.length - 1);
  }

  private keeperIndex(side: Side) {
    return Math.max(0, this.players[side].findIndex((player) => player.line === 'goalkeeper'));
  }

  /**
   * Swaps in a new list of upcoming chances (the engine replays minutes after a captain's move). Chances
   * already played stay; the one being steered towards is dropped if the new list no longer has it.
   */
  updateChances(next: ScriptedChance[]) {
    const key = (chance: ScriptedChance) => `${chance.minute}:${chance.side}:${chance.outcome}:${chance.scorer ?? ''}`;
    const played = this.chances.slice(0, this.chanceIndex);
    const playedKeys = new Set(played.map(key));
    const upcoming = next.filter((chance) => !playedKeys.has(key(chance))).sort((a, b) => a.minute - b.minute);
    this.chances = [...played, ...upcoming];
    if (this.active && (!upcoming[0] || key(upcoming[0]) !== key(this.active))) {
      this.active = null;
      this.executed = false;
      this.shootOnReceive = null;
    }
  }

  /** Goals the engine scored up to `minute`; the match clock waits until the pitch has shown them. */
  goalsDueBy(minute: number) {
    return this.chances.filter((chance) => chance.outcome === 'goal' && chance.minute <= minute).length;
  }

  /** Picks the next engine chance, then tilts possession and the final ball towards it. */
  private direct(minute: number) {
    // Highlights only: when the pitch falls behind, lesser chances drop to the commentary.
    if (this.active && !this.executed && this.active.outcome !== 'goal' && minute > this.active.minute + STALE_MINUTES) this.finishChance();
    while (!this.active && this.chances[this.chanceIndex] && this.chances[this.chanceIndex].outcome !== 'goal' && minute > this.chances[this.chanceIndex].minute + STALE_MINUTES) {
      this.chanceIndex += 1;
    }
    if (!this.active) {
      const next = this.chances[this.chanceIndex];
      if (next && minute >= next.minute - LEAD_MINUTES) {
        this.active = next;
        this.executed = false;
      }
    }
    const chance = this.active;
    if (!chance || this.executed || this.ball.mode !== 'held' || this.pause > 0) return;

    const late = minute >= chance.minute + 1.5;
    if (this.owner !== chance.side && late) {
      // The steering did not win the ball in time; a long clearance falls to the chance side.
      const target = this.mostAdvanced(chance.side, chance.scorer);
      this.passTo(target, { x: target.x, y: target.y });
      return;
    }
    if (this.owner === chance.side && minute >= chance.minute) {
      this.executed = true;
      const carrier = this.players[this.owner][this.holder];
      const toGoal = Math.abs(ownGoalX(this.owner === 0 ? 1 : 0) - carrier.x);
      const scorerHolds = !chance.scorer || carrier.name === chance.scorer;
      if (toGoal < 32 && scorerHolds && carrier.line !== 'goalkeeper') this.shoot(carrier, chance);
      else {
        const target = this.mostAdvanced(chance.side, chance.scorer);
        if (target === carrier) this.shoot(carrier, chance);
        else {
          this.shootOnReceive = target;
          this.passTo(target, { x: clamp(target.x + forward(chance.side) * 3, 3, 97), y: target.y });
        }
      }
    }
  }

  private finishChance() {
    this.active = null;
    this.chanceIndex += 1;
    this.shootOnReceive = null;
  }

  private mostAdvanced(side: Side, name?: string) {
    const team = this.players[side];
    const named = name ? team.find((player) => player.name === name) : undefined;
    if (named) return named;
    return [...team].filter((player) => player.line !== 'goalkeeper').sort((a, b) => forward(side) * (b.x - a.x))[0] ?? team[0];
  }

  private defensiveLineFor(side: Side) {
    const fromOwn = (this.ball.x - ownGoalX(side)) * forward(side);
    return ownGoalX(side) + forward(side) * clamp(fromOwn - 20, 13, 38);
  }

  /** Targets for everyone not locked onto the ball: team shape, runs, press, cover and marking. */
  private plan() {
    const ball = this.ball;
    const attackingSide = this.owner;
    const defendingSide: Side = attackingSide === 0 ? 1 : 0;
    this.defensiveLine = [this.defensiveLineFor(0), this.defensiveLineFor(1)];
    this.players.forEach((team) => team.forEach((player) => (player.press = false)));

    ([0, 1] as Side[]).forEach((side) => {
      const f = forward(side);
      const attacking = side === attackingSide && ball.mode !== 'reset';
      const base = this.defensiveLine[side] + (attacking ? f * 7 : 0);
      const shiftY = (ball.y - 32) * 0.35;
      this.players[side].forEach((player) => {
        if (player.lock) return;
        if (ball.mode === 'reset') {
          player.tx = this.kickoffX(side, player.line);
          player.ty = player.offY;
          return;
        }
        if (player.line === 'goalkeeper') {
          player.tx = ownGoalX(side) + f * clamp(Math.abs(ball.x - ownGoalX(side)) * 0.06 + 2, 2, 7);
          player.ty = 32 + (ball.y - 32) * 0.18;
          return;
        }
        player.tx = base + f * player.offX;
        player.ty = player.offY + shiftY;
        if (attacking && player.line === 'attack') {
          player.tx = this.defensiveLine[side === 0 ? 1 : 0] - f * 1.5;
          if (player.offY < 20 || player.offY > 44) player.ty = player.offY < 32 ? 6 : 58;
        }
        if (attacking && player.line === 'control') player.tx += f * 3;
      });
    });

    if (ball.mode !== 'held') return;
    const defenders = this.opponents(attackingSide).filter((player) => player.line !== 'goalkeeper' && !player.lock).sort((a, b) => dist(a, ball) - dist(b, ball));
    if (defenders.length === 0) return;
    const goal = { x: ownGoalX(defendingSide), y: 32 };
    const toGoal = Math.hypot(goal.x - ball.x, goal.y - ball.y) || 1;
    const presser = defenders[0];
    presser.tx = ball.x + ((goal.x - ball.x) / toGoal) * 1.6;
    presser.ty = ball.y + ((goal.y - ball.y) / toGoal) * 1.6;
    presser.press = true;
    if (defenders[1]) {
      defenders[1].tx = ball.x + ((goal.x - ball.x) / toGoal) * 6;
      defenders[1].ty = ball.y + ((goal.y - ball.y) / toGoal) * 6;
    }
    const attackers = this.players[attackingSide].filter((player) => player.line !== 'goalkeeper' && player.index !== this.holder);
    defenders.slice(2).forEach((defender) => {
      if (defender.line !== 'defense') return;
      let best: SimPlayer | null = null;
      let bestDistance = 9;
      attackers.forEach((attacker) => {
        const d = Math.hypot(attacker.x - defender.tx, attacker.y - defender.ty);
        if (d < bestDistance) {
          bestDistance = d;
          best = attacker;
        }
      });
      const mark = best as SimPlayer | null;
      if (mark) {
        defender.tx = mark.x + (ownGoalX(defendingSide) - mark.x > 0 ? 2.2 : -2.2);
        defender.ty = mark.y + (32 - mark.y) * 0.12;
      }
    });
  }

  private move(dt: number) {
    this.players.forEach((team) =>
      team.forEach((player) => {
        const holding = player.side === this.owner && player.index === this.holder && this.ball.mode === 'held';
        const maxSpeed = (holding ? 0.62 : 1) * RUN_SPEED * (player.lock ? 1.1 : 1);
        const dx = player.tx - player.x;
        const dy = player.ty - player.y;
        const d = Math.hypot(dx, dy);
        const want = d < 0.3 ? 0 : Math.min(maxSpeed, d * 2.2);
        const k = Math.min(1, dt * 4);
        player.vx += ((d ? (dx / d) * want : 0) - player.vx) * k;
        player.vy += ((d ? (dy / d) * want : 0) - player.vy) * k;
        player.x = clamp(player.x + player.vx * dt, 1, 99);
        player.y = clamp(player.y + player.vy * dt, 1, 63);
      }),
    );
  }

  /** Carrier dribbles away from pressure towards goal, is tackled or beats his man, then passes or shoots. */
  private carry(dt: number) {
    const ball = this.ball;
    const carrier = this.players[this.owner][this.holder];
    const f = forward(this.owner);
    const targetGoal = ownGoalX(this.owner === 0 ? 1 : 0);
    const scripted = this.active?.side === this.owner;
    const opponents = this.opponents(this.owner);

    let dx = (targetGoal - carrier.x) * 0.04;
    let dy = (32 - carrier.y) * 0.02;
    let nearest = 99;
    opponents.forEach((opponent) => {
      const d = dist(opponent, carrier);
      if (d < 8 && d > 0) {
        const weight = (8 - d) / 8;
        dx += ((carrier.x - opponent.x) / d) * weight * 1.6;
        dy += ((carrier.y - opponent.y) / d) * weight * 2.2;
      }
      nearest = Math.min(nearest, d);
    });
    dx += f * 0.6;
    // Without a chance to play out, the carrier turns away from the box instead of walking into it.
    if (!scripted && Math.abs(targetGoal - carrier.x) < 22) dx = -f * 0.4;
    const length = Math.hypot(dx, dy) || 1;
    carrier.tx = carrier.x + (dx / length) * 4;
    carrier.ty = clamp(carrier.y + (dy / length) * 4, 3, 61);

    const speed = Math.hypot(carrier.vx, carrier.vy) || 1;
    ball.x += (carrier.x + (carrier.vx / speed) * 1.3 - ball.x) * Math.min(1, dt * 12);
    ball.y += (carrier.y + (carrier.vy / speed) * 1.3 - ball.y) * Math.min(1, dt * 12);

    const presser = opponents.find((opponent) => opponent.line !== 'goalkeeper' && dist(opponent, carrier) < 1.8);
    if (presser && carrier.line !== 'goalkeeper') {
      this.tackleClock += dt;
      if (this.tackleClock > 0.35) {
        this.tackleClock = 0;
        // The director favours the side that owns the next chance; otherwise duels are close to a coin flip.
        const favoured = this.active && !this.executed ? this.active.side : null;
        const keepChance = favoured === null ? 0.42 : favoured === this.owner ? 0.85 : 0.1;
        if (this.rng() < keepChance) {
          carrier.vx += f * 3;
          presser.vx -= f * 4;
          this.decideIn = Math.max(this.decideIn, 0.4);
        } else {
          this.owner = presser.side;
          this.holder = presser.index;
          this.decideIn = 0.5;
          return;
        }
      }
    }

    if (nearest < 4) this.decideIn -= dt * 1.8;
    this.decideIn -= dt;
    if (this.decideIn <= 0) this.decide(carrier);
  }

  private decide(carrier: SimPlayer) {
    const side = this.owner;
    const f = forward(side);
    const opponents = this.opponents(side);
    const openness = (p: { x: number; y: number }) => Math.min(...opponents.map((opponent) => dist(opponent, p)));
    const laneOpenness = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      let min = 99;
      const lengthSq = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1;
      opponents.forEach((o) => {
        const t = clamp(((o.x - a.x) * (b.x - a.x) + (o.y - a.y) * (b.y - a.y)) / lengthSq, 0, 1);
        min = Math.min(min, Math.hypot(a.x + (b.x - a.x) * t - o.x, a.y + (b.y - a.y) * t - o.y));
      });
      return min;
    };
    const scripted = this.active?.side === side && !this.executed;

    const candidates = this.players[side]
      .filter((player) => player.index !== carrier.index && player.line !== 'goalkeeper')
      .map((player) => {
        const lead = { x: clamp(player.x + player.vx * 0.6 + f * 2, 3, 97), y: clamp(player.y + player.vy * 0.6, 3, 61) };
        const d = dist(lead, carrier);
        const progress = (lead.x - carrier.x) * f * (scripted ? 0.3 : 0.12);
        const score = progress + Math.min(openness(lead), 8) * 0.35 + Math.min(laneOpenness(carrier, lead), 6) * 0.5 - Math.abs(d - 14) * 0.08;
        return { player, lead, score, d };
      })
      .filter((option) => option.d > 4 && option.d < 34)
      .sort((a, b) => b.score - a.score);
    if (candidates.length === 0) {
      this.decideIn = 0.4;
      return;
    }

    const pick = candidates[this.rng() < 0.7 ? 0 : Math.min(candidates.length - 1, 1 + Math.floor(this.rng() * 2))];
    const lane = laneOpenness(carrier, pick.lead);
    const favoured = this.active && !this.executed ? this.active.side : null;
    const baseCut = lane < 1.6 ? 0.6 : lane < 3 ? 0.25 : 0.05;
    const cutChance = favoured === null ? baseCut : favoured === side ? baseCut * 0.2 : Math.max(baseCut, 0.6);
    if (this.rng() < cutChance) {
      const middle = { x: (carrier.x + pick.lead.x) / 2, y: (carrier.y + pick.lead.y) / 2 };
      const cutter = opponents.filter((o) => o.line !== 'goalkeeper').sort((a, b) => dist(a, middle) - dist(b, middle))[0];
      if (cutter) {
        this.passTo(cutter, { x: (cutter.x + middle.x) / 2, y: (cutter.y + middle.y) / 2 });
        return;
      }
    }
    this.passTo(pick.player, pick.lead);
  }

  private passTo(receiver: SimPlayer, spot: { x: number; y: number }) {
    this.players.forEach((team) => team.forEach((player) => (player.lock = false)));
    this.chaser = receiver;
    receiver.lock = true;
    this.kick(spot, PASS_SPEED, 'pass', null);
  }

  private shoot(shooter: SimPlayer, chance: ScriptedChance) {
    const defending: Side = shooter.side === 0 ? 1 : 0;
    const goalLineX = shooter.side === 0 ? 100.5 : -0.5;
    const keeper = this.players[defending][this.keeperIndex(defending)];
    this.players.forEach((team) => team.forEach((player) => (player.lock = false)));

    if (chance.outcome === 'goal') {
      this.chaser = null;
      this.kick({ x: goalLineX, y: 29 + this.rng() * 6 }, SHOT_SPEED, 'shot', () => {
        this.goals[shooter.side] += 1;
        this.finishChance();
        this.pause = 1.6;
        this.restart(defending, { x: 50, y: 32 }, this.kickoffTaker(defending));
      });
      return;
    }
    if (chance.outcome === 'save') {
      keeper.lock = true;
      this.chaser = keeper;
      this.kick({ x: keeper.x, y: clamp(keeper.y + (this.rng() * 6 - 3), 26, 38) }, SHOT_SPEED, 'shot', () => this.finishChance());
      return;
    }
    this.chaser = null;
    this.kick({ x: goalLineX, y: this.rng() < 0.5 ? 21 : 43 }, SHOT_SPEED, 'shot', () => {
      this.finishChance();
      this.restart(defending, { x: ownGoalX(defending) + forward(defending) * 5, y: 32 }, this.keeperIndex(defending));
    });
  }

  private kick(to: { x: number; y: number }, speed: number, mode: BallMode, onArrive: (() => void) | null) {
    Object.assign(this.ball, { mode, toX: to.x, toY: to.y, speed });
    this.onArrive = onArrive;
  }

  private restart(side: Side, spot: { x: number; y: number }, takerIndex: number) {
    this.chaser = null;
    this.players.forEach((team) => team.forEach((player) => (player.lock = false)));
    Object.assign(this.ball, { mode: 'reset' as BallMode, toX: spot.x, toY: spot.y, speed: 16 });
    this.onArrive = () => {
      const taker = this.players[side][takerIndex];
      this.chaser = taker;
      taker.lock = true;
      this.ball.mode = 'loose';
    };
  }

  private flyBall(dt: number) {
    const ball = this.ball;
    const d = Math.hypot(ball.toX - ball.x, ball.toY - ball.y);
    const travel = ball.speed * dt;
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 8) ball.trail.shift();
    if (d <= travel) {
      ball.x = ball.toX;
      ball.y = ball.toY;
      const arrive = this.onArrive;
      this.onArrive = null;
      ball.mode = 'loose';
      arrive?.();
    } else {
      ball.x += ((ball.toX - ball.x) / d) * travel;
      ball.y += ((ball.toY - ball.y) / d) * travel;
      ball.speed = Math.max(ball.mode === 'shot' ? 22 : 16, ball.speed - dt * (ball.mode === 'pass' ? 12 : 6));
    }
    if (this.chaser && ball.mode !== 'loose') {
      this.chaser.tx = ball.toX;
      this.chaser.ty = ball.toY;
    }
  }

  private chaseLoose() {
    const ball = this.ball;
    ball.trail = [];
    if (!this.chaser) {
      const nearest = [...this.players[0], ...this.players[1]].sort((a, b) => dist(a, ball) - dist(b, ball))[0];
      this.chaser = nearest;
      nearest.lock = true;
    }
    const chaser = this.chaser;
    chaser.tx = ball.x;
    chaser.ty = ball.y;
    if (dist(chaser, ball) < 1.5) {
      this.owner = chaser.side;
      this.holder = chaser.index;
      chaser.lock = false;
      this.chaser = null;
      ball.mode = 'held';
      this.decideIn = chaser.line === 'goalkeeper' ? 1 : 0.5 + this.rng() * 0.9;
      if (this.shootOnReceive === chaser && this.active) {
        const chance = this.active;
        this.shootOnReceive = null;
        this.shoot(chaser, chance);
      } else if (this.shootOnReceive && this.shootOnReceive.side !== chaser.side && this.active) {
        // The final ball was cut out; the chance still happens, from whoever gets it back next.
        this.executed = false;
        this.shootOnReceive = null;
      }
    }
  }
}
