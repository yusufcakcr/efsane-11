import { create } from 'zustand';
import { Player, Squad } from '../types';
import { mockSquads } from '../lib/mockData';
import { FormationType } from '../lib/formations';
import { teamRatingWithCaptain } from '../lib/captain';
import { dailyDraftRng, dailyKey } from '../lib/daily';
import { applyDraftStep, emptyDraft, moveStep, pickStep, removeStep, REROLLS_PER_DRAFT, type DraftState, type DraftStep } from '../lib/draft';
import type { Rng } from '../lib/match/types';

export type ThemeType = 'dark' | 'light';
export type MentalityType = 'Gegenpress' | 'ParkTheBus' | 'Balanced';
/** Classic draws fresh dice every run; daily gives everyone the same dice for the day. */
export type GameMode = 'classic' | 'daily';

interface TeamState {
  theme: ThemeType;
  toggleTheme: () => void;

  formation: FormationType | null;
  mentality: MentalityType | null;
  blindMode: boolean;
  setSetup: (f: FormationType, m: MentalityType, b: boolean) => void;
  mode: GameMode;
  /** Day the daily run belongs to (YYYY-MM-DD, Istanbul); fixed when the setup starts so midnight cannot switch dice mid-run. */
  dailyKey: string | null;
  setMode: (mode: GameMode) => void;
  /** Dice for rolling squads: seeded by the day in daily mode. */
  draftRng: Rng;
  /** Every draft step since the setup, so the server can replay a daily draft with the same dice. */
  draftLog: DraftStep[];
  squadName: string;
  setSquadName: (name: string) => void;

  selectedPlayers: (Player | null)[];
  teamRating: number;
  captainId: string | null;
  setCaptain: (playerId: string | null) => void;
  activePlayerToPlace: Player | null;
  sourceSlotIndex: number | null;
  setActivePlayerToPlace: (player: Player | null, sourceIndex?: number | null) => void;
  placePlayer: (player: Player, targetIndex: number) => void;
  removePlayer: (slotIndex: number) => void;

  rolledSquad: Squad | null;
  lastRolledSquadId: string | null;
  rollSquad: () => void;
  rollTeam: () => void;
  rollYear: () => void;
  clearRolledSquad: () => void;

  needsNextRoll: boolean;
  setNeedsNextRoll: (val: boolean) => void;
  autoRoll: boolean;
  toggleAutoRoll: () => void;

  rerollsLeft: number;
  loadSharedTeam: (payload: {
    formation: FormationType;
    mentality: MentalityType;
    blindMode: boolean;
    captainId: string | null;
    squadName?: string;
    playerIds: (string | null)[];
  }) => void;
}

const allPlayers = mockSquads.flatMap((squad) => squad.players);

const resolvePlayerIds = (playerIds: (string | null)[]): (Player | null)[] => {
  return playerIds
    .slice(0, 11)
    .concat(Array(11).fill(null))
    .slice(0, 11)
    .map((id) => (id ? allPlayers.find((player) => player.id === id) ?? null : null));
};

const draftOf = (state: TeamState): DraftState => ({
  selectedPlayers: state.selectedPlayers,
  rolledSquad: state.rolledSquad,
  lastRolledSquadId: state.lastRolledSquadId,
  rerollsLeft: state.rerollsLeft,
});

/** Applies a draft step to the store and logs it; a step that is not allowed changes nothing. */
const draftUpdate = (state: TeamState, step: DraftStep) => {
  const next = applyDraftStep(draftOf(state), step, state.draftRng);
  if (!next) return null;
  const captainId = state.captainId && next.selectedPlayers.some((player) => player?.id === state.captainId) ? state.captainId : null;
  return {
    ...next,
    captainId,
    teamRating: teamRatingWithCaptain(next.selectedPlayers, captainId),
    draftLog: [...state.draftLog, step],
    activePlayerToPlace: null,
    sourceSlotIndex: null,
  };
};

export const useTeamStore = create<TeamState>((set) => ({
  theme: 'dark',
  toggleTheme: () => set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),

  formation: null,
  mentality: null,
  blindMode: false,
  squadName: 'Efsane 11',
  setSquadName: (name) => set({ squadName: name.slice(0, 32) }),
  mode: 'classic',
  dailyKey: null,
  draftRng: Math.random,
  draftLog: [],
  setMode: (mode) => set({ mode }),
  setSetup: (f, m, b) => set((state) => {
    const key = state.mode === 'daily' ? dailyKey() : null;
    return {
      ...emptyDraft(),
      dailyKey: key,
      draftRng: key ? dailyDraftRng(key) : Math.random,
      draftLog: [],
      formation: f,
      mentality: m,
      blindMode: b,
      activePlayerToPlace: null,
      sourceSlotIndex: null,
      captainId: null,
      teamRating: 0,
    };
  }),

  selectedPlayers: Array(11).fill(null),
  teamRating: 0,
  captainId: null,
  setCaptain: (playerId) => set((state) => {
    const validCaptain = playerId && state.selectedPlayers.some((player) => player?.id === playerId);
    const captainId = validCaptain ? playerId : null;
    return {
      captainId,
      teamRating: teamRatingWithCaptain(state.selectedPlayers, captainId),
    };
  }),
  activePlayerToPlace: null,
  sourceSlotIndex: null,
  rolledSquad: null,
  lastRolledSquadId: null,

  needsNextRoll: false,
  setNeedsNextRoll: (val) => set({ needsNextRoll: val }),
  autoRoll: false,
  toggleAutoRoll: () => set((state) => ({ autoRoll: !state.autoRoll })),

  rerollsLeft: REROLLS_PER_DRAFT,

  loadSharedTeam: (payload) => set(() => {
    const classic = { mode: 'classic' as GameMode, dailyKey: null, draftRng: Math.random, draftLog: [] };
    const selectedPlayers = resolvePlayerIds(payload.playerIds);
    const validCaptain = payload.captainId && selectedPlayers.some((player) => player?.id === payload.captainId);
    const captainId = validCaptain ? payload.captainId : null;

    return {
      ...classic,
      formation: payload.formation,
      mentality: payload.mentality,
      blindMode: payload.blindMode,
      squadName: payload.squadName?.slice(0, 32) || 'Efsane 11',
      selectedPlayers,
      teamRating: teamRatingWithCaptain(selectedPlayers, captainId),
      captainId,
      rolledSquad: null,
      lastRolledSquadId: null,
      activePlayerToPlace: null,
      sourceSlotIndex: null,
      rerollsLeft: REROLLS_PER_DRAFT,
      needsNextRoll: false,
    };
  }),

  rollSquad: () => set((state) => draftUpdate(state, 'r') ?? {}),
  rollTeam: () => set((state) => draftUpdate(state, 't') ?? {}),
  rollYear: () => set((state) => draftUpdate(state, 'y') ?? {}),
  clearRolledSquad: () => set((state) => draftUpdate(state, 'c') ?? { activePlayerToPlace: null, sourceSlotIndex: null }),

  setActivePlayerToPlace: (player, sourceIndex = null) => set({ activePlayerToPlace: player, sourceSlotIndex: sourceIndex }),

  placePlayer: (player, targetIndex) => set((state) => {
    const sourceIdx = state.sourceSlotIndex;

    // From the rolled squad onto the pitch.
    if (sourceIdx === null) {
      const update = draftUpdate(state, pickStep(targetIndex, player.id));
      if (!update) return {};
      return { ...update, needsNextRoll: state.autoRoll && update.selectedPlayers.some((entry) => entry === null) };
    }

    // On the pitch: move to an empty slot or swap.
    return draftUpdate(state, moveStep(sourceIdx, targetIndex)) ?? { activePlayerToPlace: null, sourceSlotIndex: null };
  }),

  removePlayer: (slotIndex) => set((state) => draftUpdate(state, removeStep(slotIndex)) ?? {}),
}));
