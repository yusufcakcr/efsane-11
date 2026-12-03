import { describe, expect, it } from 'vitest';
import { FORMATIONS } from './formations';
import { isPersonOnPitch, mockSquads, personKeyOf } from './mockData';
import type { Player, Position } from '@/types';

const POSITIONS: readonly Position[] = ['KL', 'STP', 'SLB', 'SĞB', 'MO', 'SLK', 'SĞK', 'SF'];
const allPlayers = mockSquads.flatMap((squad) => squad.players);
const byId = (id: string) => allPlayers.find((player) => player.id === id)!;

describe('player data', () => {
  it('has unique record ids', () => {
    expect(new Set(allPlayers.map((player) => player.id)).size).toBe(allPlayers.length);
  });

  it('gives every squad eleven players with distinct shirt numbers', () => {
    for (const squad of mockSquads) {
      expect(squad.players, squad.id).toHaveLength(11);
      const numbers = squad.players.map((player) => player.jersey_number);
      expect(new Set(numbers).size, `${squad.id} numbers ${numbers.join(',')}`).toBe(11);
    }
  });

  it('uses only known positions, in data and in formations', () => {
    for (const player of allPlayers) {
      expect(POSITIONS, player.id).toContain(player.position);
      if (player.secondary_position) expect(POSITIONS, player.id).toContain(player.secondary_position);
    }
    for (const formation of FORMATIONS) {
      for (const slot of formation.positions) expect(POSITIONS, formation.id).toContain(slot.allowedPosition);
    }
  });

  it('links records of the same name to one person, and only real repeats carry a personId', () => {
    const keysByName = new Map<string, Set<string>>();
    for (const player of allPlayers) {
      keysByName.set(player.name, (keysByName.get(player.name) ?? new Set()).add(personKeyOf(player)));
    }
    for (const [name, keys] of keysByName) expect(keys.size, name).toBe(1);

    const recordsPerPerson = new Map<string, number>();
    for (const player of allPlayers) {
      if (player.personId) recordsPerPerson.set(player.personId, (recordsPerPerson.get(player.personId) ?? 0) + 1);
    }
    for (const [personId, count] of recordsPerPerson) expect(count, personId).toBeGreaterThan(1);
  });
});

describe('isPersonOnPitch', () => {
  it('blocks the same person from another season', () => {
    const pitch: (Player | null)[] = [byId('gs11_13'), null, null];
    expect(isPersonOnPitch(pitch, byId('ts10_11'))).toBe(true);
    expect(isPersonOnPitch(pitch, byId('ts11_11'))).toBe(false);
  });
});
