import { FORMATIONS, FormationType } from './formations';
import { mockSquads, personKeyOf } from './mockData';
import type { MentalityType } from '@/store/useTeamStore';

export interface SharedTeamSnapshot {
  version: 1;
  formation: FormationType;
  mentality: MentalityType;
  blindMode: boolean;
  captainId: string | null;
  squadName?: string;
  playerIds: (string | null)[];
}

const SQUAD_SIZE = 11;
const MAX_SQUAD_NAME = 32;
const MAX_CODE_LENGTH = 2048;
const DEFAULT_SQUAD_NAME = 'Efsane 11';
const MENTALITIES: readonly MentalityType[] = ['Gegenpress', 'ParkTheBus', 'Balanced'];
const FORMATION_IDS = new Set<string>(FORMATIONS.map((formation) => formation.id));
const PLAYERS_BY_ID = new Map(mockSquads.flatMap((squad) => squad.players.map((player) => [player.id, player] as const)));

const toBase64Url = (bytes: Uint8Array) => {
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
};

const fromBase64Url = (value: string) => {
  const base = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base.padEnd(base.length + ((4 - (base.length % 4)) % 4), '='));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
};

/** Unknown ids and repeats of the same person become empty slots, so a crafted link cannot field one legend eleven times. */
const sanitizePlayerIds = (value: unknown[]): (string | null)[] => {
  const seen = new Set<string>();
  return value
    .slice(0, SQUAD_SIZE)
    .concat(Array(SQUAD_SIZE).fill(null))
    .slice(0, SQUAD_SIZE)
    .map((id) => {
      const player = typeof id === 'string' ? PLAYERS_BY_ID.get(id) : undefined;
      if (!player || seen.has(personKeyOf(player))) return null;
      seen.add(personKeyOf(player));
      return player.id;
    });
};

export const sanitizeSquadName = (value: unknown) => {
  const name = typeof value === 'string' ? value.trim().slice(0, MAX_SQUAD_NAME) : '';
  return name || DEFAULT_SQUAD_NAME;
};

export const encodeShareCode = (snapshot: SharedTeamSnapshot): string =>
  toBase64Url(new TextEncoder().encode(JSON.stringify(snapshot)));

export const decodeShareCode = (code: string): SharedTeamSnapshot | null => {
  if (!code || code.length > MAX_CODE_LENGTH) return null;

  try {
    // Older links were plain btoa over ASCII JSON; UTF-8 decoding reads them unchanged.
    const decoded: unknown = JSON.parse(new TextDecoder().decode(fromBase64Url(code)));
    if (typeof decoded !== 'object' || decoded === null) return null;

    const data = decoded as Record<string, unknown>;
    if (
      data.version !== 1 ||
      typeof data.formation !== 'string' ||
      !FORMATION_IDS.has(data.formation) ||
      !MENTALITIES.includes(data.mentality as MentalityType) ||
      !Array.isArray(data.playerIds)
    ) {
      return null;
    }

    const playerIds = sanitizePlayerIds(data.playerIds);
    const captainId = typeof data.captainId === 'string' && playerIds.includes(data.captainId) ? data.captainId : null;

    return {
      version: 1,
      formation: data.formation as FormationType,
      mentality: data.mentality as MentalityType,
      blindMode: data.blindMode === true,
      captainId,
      squadName: sanitizeSquadName(data.squadName),
      playerIds,
    };
  } catch {
    return null;
  }
};
