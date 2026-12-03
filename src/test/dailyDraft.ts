import { useTeamStore } from '@/store/useTeamStore';
import type { Player } from '@/types';
import type { DailyRun } from '@/lib/daily';
import { FORMATIONS, type FormationType } from '@/lib/formations';
import { isPersonOnPitch } from '@/lib/mockData';

/** Test helpers: a real Günün Draft'ı drafted through the store, and the run the game would save for it. */

export const store = () => useTeamStore.getState();

/** Drafts a daily eleven through the store like a player would: rolls, rerolls, picks by position, one move and one removal. */
export const draftDaily = (formation: FormationType) => {
  useTeamStore.setState({ mode: 'daily' });
  store().setSetup(formation, 'Gegenpress', false);
  const slots = FORMATIONS.find((entry) => entry.id === formation)!.positions;
  let removed = false;

  for (let guard = 0; guard < 200 && store().selectedPlayers.some((player) => player === null); guard += 1) {
    store().rollSquad();
    const squad = store().rolledSquad!;
    const open = slots.filter((slot) => store().selectedPlayers[slot.index] === null);
    const fits = (player: Player) => !isPersonOnPitch(store().selectedPlayers, player);
    const match = open.flatMap((slot) => squad.players.filter((player) => fits(player) && player.position === slot.allowedPosition).map((player) => ({ slot, player })))[0];
    if (!match && store().rerollsLeft > 0) {
      store().rollTeam();
      continue;
    }
    const choice = match ?? { slot: open[0], player: squad.players.find(fits)! };
    if (!choice.player) {
      store().clearRolledSquad();
      continue;
    }
    store().placePlayer(choice.player, choice.slot.index);
    if (!removed && store().selectedPlayers.filter(Boolean).length === 3) {
      // Drop one pick and fill the slot again later, as players sometimes do.
      const slot = store().selectedPlayers.findIndex(Boolean);
      store().removePlayer(slot);
      removed = true;
    }
  }
  // Swap two placed players and swap them back, so move steps are in the log too.
  store().setActivePlayerToPlace(store().selectedPlayers[0], 0);
  store().placePlayer(store().selectedPlayers[0]!, 1);
  store().setActivePlayerToPlace(store().selectedPlayers[1], 1);
  store().placePlayer(store().selectedPlayers[1]!, 0);
  const captain = store().selectedPlayers.find((player) => player?.position === 'MO') ?? store().selectedPlayers[0]!;
  store().setCaptain(captain.id);
};

export const runFromStore = (moves: (number | null)[]): DailyRun => {
  const state = store();
  return { key: state.dailyKey!, formation: state.formation!, mentality: state.mentality!, captainId: state.captainId, steps: state.draftLog, moves };
};
