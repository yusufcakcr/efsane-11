import { mockSquads } from './mockData';

/**
 * Club identity is shown only through the clubs' well-known two colours. No crests, crest shapes,
 * club fonts or official kit designs: names and colours describe the club, they do not imitate its marks.
 */
export interface ClubKit {
  primary: string;
  secondary: string;
}

const CLUB_KITS: Record<string, ClubKit> = {
  Galatasaray: { primary: '#FDB912', secondary: '#A90432' },
  Fenerbahçe: { primary: '#FFED00', secondary: '#002D72' },
  Beşiktaş: { primary: '#F1EFE8', secondary: '#18181B' },
  Trabzonspor: { primary: '#7B1E3B', secondary: '#6CACE4' },
  Bursaspor: { primary: '#00A650', secondary: '#F1EFE8' },
  Başakşehir: { primary: '#F26522', secondary: '#0A2240' },
};

const NEUTRAL_KIT: ClubKit = { primary: '#52525B', secondary: '#18181B' };

export const kitForClub = (teamName: string): ClubKit => CLUB_KITS[teamName] ?? NEUTRAL_KIT;

const clubByPlayerId = new Map(mockSquads.flatMap((squad) => squad.players.map((player) => [player.id, squad.teamName] as const)));

/** Kit of the club a player is listed under; neutral when the player is unknown. */
export const kitForPlayer = (playerId: string): ClubKit => kitForClub(clubByPlayerId.get(playerId) ?? '');

const channels = (hex: string) => {
  const value = hex.replace('#', '');
  return [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16));
};

/** Perceived brightness 0..255, used to keep numbers readable on light and dark shirts. */
export const brightness = (hex: string) => {
  const [r, g, b] = channels(hex);
  return r * 0.299 + g * 0.587 + b * 0.114;
};

/** Number colour on a shirt: the secondary colour when it contrasts, otherwise plain dark or light. */
export const numberInk = (kit: ClubKit) => {
  const gap = Math.abs(brightness(kit.primary) - brightness(kit.secondary));
  if (gap > 90) return kit.secondary;
  return brightness(kit.primary) > 150 ? '#18181B' : '#F1EFE8';
};

const colourDistance = (a: string, b: string) => {
  const [r1, g1, b1] = channels(a);
  const [r2, g2, b2] = channels(b);
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
};

/** On the 2D pitch the opponent wears its second colour when its first would be confused with ours. */
export const pitchKit = (kit: ClubKit, againstColour: string): ClubKit =>
  colourDistance(kit.primary, againstColour) < 140 ? { primary: kit.secondary, secondary: kit.primary } : kit;
