import type { Player, Squad } from '@/types';
import { isPersonOnPitch, mockSquads } from './mockData';
import type { Rng } from './match/types';

/**
 * The draft as plain state and steps. The store applies these steps as the player drafts, and the
 * server replays the same steps with the day's dice to check a Günün Draft'ı result: the final eleven
 * must come out of the rolls everyone got that day.
 */

export const SQUAD_SIZE = 11;
export const REROLLS_PER_DRAFT = 3;
/** Longer logs are not a real draft; the server refuses them before replaying. */
export const MAX_DRAFT_STEPS = 400;

export interface DraftState {
  selectedPlayers: (Player | null)[];
  rolledSquad: Squad | null;
  lastRolledSquadId: string | null;
  rerollsLeft: number;
}

/**
 * One draft action as a short string:
 * `r` roll a squad, `t` reroll another team, `y` reroll another season, `c` put the rolled squad away,
 * `p.<slot>.<playerId>` pick from the rolled squad, `m.<from>.<to>` move or swap on the pitch, `x.<slot>` remove.
 */
export type DraftStep = string;

export const emptyDraft = (): DraftState => ({
  selectedPlayers: Array(SQUAD_SIZE).fill(null),
  rolledSquad: null,
  lastRolledSquadId: null,
  rerollsLeft: REROLLS_PER_DRAFT,
});

const PLAYERS_BY_ID = new Map(mockSquads.flatMap((squad) => squad.players.map((player) => [player.id, player] as const)));

const isFull = (state: DraftState) => state.selectedPlayers.every((player) => player !== null);
const isSlot = (value: number) => Number.isInteger(value) && value >= 0 && value < SQUAD_SIZE;
const pickFrom = <T>(items: T[], rng: Rng) => items[Math.floor(rng() * items.length)];

const showSquad = (state: DraftState, squad: Squad, reroll: boolean): DraftState => ({
  ...state,
  rolledSquad: squad,
  lastRolledSquadId: squad.id,
  rerollsLeft: reroll ? state.rerollsLeft - 1 : state.rerollsLeft,
});

const roll = (state: DraftState, rng: Rng): DraftState | null => {
  if (isFull(state)) return null;
  let available = mockSquads.filter((squad) => squad.id !== state.rolledSquad?.id && squad.id !== state.lastRolledSquadId);
  if (available.length === 0) available = mockSquads;
  return showSquad(state, pickFrom(available, rng), false);
};

const rerollTeam = (state: DraftState, rng: Rng): DraftState | null => {
  if (isFull(state) || state.rerollsLeft <= 0) return null;
  const otherTeams = mockSquads.filter((squad) => squad.teamName !== state.rolledSquad?.teamName);
  return showSquad(state, pickFrom(otherTeams, rng), true);
};

const rerollYear = (state: DraftState, rng: Rng): DraftState | null => {
  const current = state.rolledSquad;
  if (isFull(state) || state.rerollsLeft <= 0 || !current) return null;
  const otherYears = mockSquads.filter((squad) => squad.teamName === current.teamName && squad.id !== current.id);
  if (otherYears.length === 0) return null;
  return showSquad(state, pickFrom(otherYears, rng), true);
};

const pick = (state: DraftState, slot: number, playerId: string): DraftState | null => {
  const player = PLAYERS_BY_ID.get(playerId);
  if (!player || !isSlot(slot) || !state.rolledSquad?.players.some((entry) => entry.id === playerId)) return null;
  if (state.selectedPlayers[slot] !== null || isPersonOnPitch(state.selectedPlayers, player)) return null;
  const selectedPlayers = [...state.selectedPlayers];
  selectedPlayers[slot] = player;
  return { ...state, selectedPlayers, rolledSquad: null };
};

const move = (state: DraftState, from: number, to: number): DraftState | null => {
  if (!isSlot(from) || !isSlot(to) || from === to || state.selectedPlayers[from] === null) return null;
  const selectedPlayers = [...state.selectedPlayers];
  [selectedPlayers[from], selectedPlayers[to]] = [selectedPlayers[to], selectedPlayers[from]];
  return { ...state, selectedPlayers };
};

const remove = (state: DraftState, slot: number): DraftState | null => {
  if (!isSlot(slot) || state.selectedPlayers[slot] === null) return null;
  const selectedPlayers = [...state.selectedPlayers];
  selectedPlayers[slot] = null;
  return { ...state, selectedPlayers };
};

/** Applies one step. Returns null when the step is not allowed in this state; then nothing changes and no dice are used. */
export const applyDraftStep = (state: DraftState, step: DraftStep, rng: Rng): DraftState | null => {
  const [kind, first, second] = step.split('.');
  switch (kind) {
    case 'r':
      return roll(state, rng);
    case 't':
      return rerollTeam(state, rng);
    case 'y':
      return rerollYear(state, rng);
    case 'c':
      return state.rolledSquad ? { ...state, rolledSquad: null } : null;
    case 'p':
      return pick(state, Number(first), second ?? '');
    case 'm':
      return move(state, Number(first), Number(second));
    case 'x':
      return remove(state, Number(first));
    default:
      return null;
  }
};

export const pickStep = (slot: number, playerId: string): DraftStep => `p.${slot}.${playerId}`;
export const moveStep = (from: number, to: number): DraftStep => `m.${from}.${to}`;
export const removeStep = (slot: number): DraftStep => `x.${slot}`;

/** Replays a whole draft from an empty pitch; null when any step was not possible with these dice. */
export const replayDraft = (steps: readonly DraftStep[], rng: Rng): DraftState | null => {
  if (steps.length > MAX_DRAFT_STEPS) return null;
  let state = emptyDraft();
  for (const step of steps) {
    const next = typeof step === 'string' ? applyDraftStep(state, step, rng) : null;
    if (!next) return null;
    state = next;
  }
  return state;
};
