import type { Player } from '@/types';
import { CAPTAIN_LINE_LABEL, type CaptainRole } from '@/lib/captain';
import { copyState, finishMatch, playMinute, startMatch } from './engine';
import type { LineBoost, MatchState } from './engine';
import { seededRng } from './rng';
import type { FullMatchResult, MatchEvent, Team } from './types';

/** Momentum swing when a captain's move is called. */
export const MOVE_MOMENTUM = 10;

/** Each minute draws from its own seeded generator, so a rewound minute replays the same unless a boost changes it. */
const minuteRng = (seed: number, minute: number) => seededRng((seed + minute * 7919) >>> 0);

/**
 * A match simulated minute by minute ahead of what the screen shows. The 2D pitch needs a few minutes of
 * look-ahead; when the user calls a captain's move, the minutes already simulated past that point are
 * rewound and played again with the boost.
 */
export class LiveMatch {
  private state: MatchState;
  private readonly snapshots = new Map<number, MatchState>();
  private readonly boosts: LineBoost[] = [];
  /** Last minute simulated so far. */
  played = 1;

  constructor(team1: Team, team2: Team, userFormBonus: number, private readonly seed: number) {
    this.state = startMatch(team1, team2, userFormBonus, seededRng(seed));
    this.snapshots.set(1, copyState(this.state));
  }

  get events(): MatchEvent[] {
    return this.state.events;
  }

  get stats() {
    return this.state.stats;
  }

  advanceTo(minute: number) {
    const target = Math.min(90, minute);
    while (this.played < target) {
      const next = this.played + 1;
      playMinute(this.state, next, minuteRng(this.seed, next), this.boosts);
      this.played = next;
      this.snapshots.set(next, copyState(this.state));
    }
  }

  /** Adds a boost from `boost.from` on; minutes already simulated from then are discarded and replayed later. */
  addBoost(boost: LineBoost, event?: MatchEvent) {
    const keep = Math.max(1, Math.min(this.played, boost.from - 1));
    this.state = copyState(this.snapshots.get(keep) ?? this.state);
    for (const minute of [...this.snapshots.keys()]) if (minute > keep) this.snapshots.delete(minute);
    this.played = keep;
    this.boosts.push(boost);
    // The call itself swings the momentum towards the side making it.
    this.state.momentum = Math.min(92, Math.max(8, this.state.momentum + (boost.side === 1 ? MOVE_MOMENTUM : -MOVE_MOMENTUM)));
    if (event) this.state.events.push(event);
    this.snapshots.set(keep, copyState(this.state));
  }

  result(): FullMatchResult {
    this.advanceTo(90);
    return finishMatch(copyState(this.state), seededRng((this.seed + 104729) >>> 0));
  }
}

/**
 * The captain's move called at `minute`: from the next minute the captain's line plays above itself.
 * The game and the leaderboard's replay both go through here, so a replayed match ends the same.
 */
export const callCaptainMove = (live: LiveMatch, captain: Player, role: CaptainRole, side: 1 | 2, minute: number): MatchEvent => {
  const { move } = role;
  const from = minute + 1;
  const event: MatchEvent = {
    minute,
    team: side,
    type: 'momentum',
    text: `KAPTAN HAMLESİ: ${move.call.replace('{captain}', captain.name)} ${move.minutes} dakika ${CAPTAIN_LINE_LABEL[role.line]} +${move.amount}.`,
  };
  // The rewind point is the call minute, so that minute must already be simulated (the game runs a few minutes ahead).
  live.advanceTo(minute);
  live.addBoost({ side, line: role.line, amount: move.amount, from, to: Math.min(90, from + move.minutes - 1) }, event);
  return event;
};
