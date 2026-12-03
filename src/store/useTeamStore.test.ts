import { describe, expect, it } from 'vitest';
import { mockSquads } from '@/lib/mockData';
import { decodeShareCode, encodeShareCode } from '@/lib/shareCode';
import { useTeamStore } from './useTeamStore';

const player = (id: string) => mockSquads.flatMap((squad) => squad.players).find((p) => p.id === id)!;

describe('one person, one slot', () => {
  it('rejects the same person from another season in a second slot', () => {
    const store = useTeamStore.getState();
    store.setSetup('4-4-2', 'Balanced', false);
    // Burak Yılmaz: Galatasaray 2012-13 and Trabzonspor 2010-11, both strikers; 4-4-2 has two SF slots (9, 10).
    useTeamStore.getState().placePlayer(player('gs11_13'), 9);
    useTeamStore.getState().placePlayer(player('ts10_11'), 10);
    const pitch = useTeamStore.getState().selectedPlayers;
    expect(pitch[9]?.id).toBe('gs11_13');
    expect(pitch[10]).toBeNull();

    useTeamStore.getState().placePlayer(player('ts11_11'), 10);
    expect(useTeamStore.getState().selectedPlayers[10]?.id).toBe('ts11_11');
  });

  it('drops a repeated person from a shared link', () => {
    const ids: (string | null)[] = Array(11).fill(null);
    ids[9] = 'gs11_13';
    ids[10] = 'ts10_11';
    const code = encodeShareCode({ version: 1, formation: '4-4-2', mentality: 'Balanced', blindMode: false, captainId: null, playerIds: ids });
    const decoded = decodeShareCode(code);
    expect(decoded?.playerIds[9]).toBe('gs11_13');
    expect(decoded?.playerIds[10]).toBeNull();
  });
});
