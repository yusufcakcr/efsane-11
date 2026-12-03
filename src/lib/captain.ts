import { Player } from '@/types';

/** Team line a captain lifts during a match; matches the line keys the match engine uses. */
export type CaptainLine = 'goalkeeper' | 'defense' | 'control' | 'attack';

export interface CaptainRole {
  title: string;
  /** Leadership bonus shown on the team rating. */
  bonus: number;
  /** Line the captain strengthens in the match engine. */
  line: CaptainLine;
  /** How much that line rises while the captain is on the pitch. */
  lineBonus: number;
  description: string;
  /** The one-off move the captain can call during a match. */
  move: CaptainMove;
}

/** Captain's move: for a few minutes the captain's line plays above itself. */
export interface CaptainMove {
  name: string;
  amount: number;
  minutes: number;
  /** Commentary line; {captain} is replaced with the captain's name. */
  call: string;
}

/** Line names as the commentary says them. */
export const CAPTAIN_LINE_LABEL: Record<CaptainLine, string> = {
  goalkeeper: 'kaleci',
  defense: 'savunma',
  control: 'orta saha',
  attack: 'hücum',
};

export const getCaptainRole = (player: Player | null | undefined): CaptainRole | null => {
  if (!player) return null;

  if (player.position === 'KL') {
    return {
      title: 'Son Kale',
      bonus: 1,
      line: 'goalkeeper',
      lineBonus: 6,
      description: 'Kaleden gelen liderlik kurtarış gücünü artırır.',
      move: { name: 'Kaleyi kapat', amount: 15, minutes: 15, call: '{captain} arkadaşlarına bağırdı: bu kaleye top girmeyecek.' },
    };
  }

  if (['STP', 'SLB', 'SĞB'].includes(player.position)) {
    return {
      title: 'Duvar Lider',
      bonus: 1,
      line: 'defense',
      lineBonus: 5,
      description: 'Savunma hattı sakin kalır, zor maçlarda kolay dağılmaz.',
      move: { name: 'Duvar ör', amount: 12, minutes: 15, call: '{captain} savunmayı topladı, hat bir adım öne çıktı.' },
    };
  }

  if (player.position === 'MO') {
    return {
      title: 'Maestro',
      bonus: 2,
      line: 'control',
      lineBonus: 5,
      description: 'Oyunun ritmini belirler, orta sahada topu takımında tutar.',
      move: { name: 'Oyunu kontrol et', amount: 12, minutes: 15, call: '{captain} topu ayağına istedi, oyunun ritmini o belirliyor.' },
    };
  }

  return {
    title: 'Bitirici Kaptan',
    bonus: 2,
    line: 'attack',
    lineBonus: 5,
    description: 'Final anlarında gol ihtimalini ve hücum cesaretini artırır.',
    move: { name: 'Son vuruş', amount: 12, minutes: 15, call: '{captain} hücumu ateşledi, herkes ileri.' },
  };
};

export const getCaptainBonus = (player: Player | null | undefined): number => {
  return getCaptainRole(player)?.bonus ?? 0;
};

/** Team rating shown in the game: rounded average of the placed players plus the captain's bonus. */
export const teamRatingWithCaptain = (players: (Player | null)[], captainId: string | null = null): number => {
  const placed = players.filter((player): player is Player => player !== null);
  if (placed.length === 0) return 0;
  const average = Math.round(placed.reduce((total, player) => total + player.overall_rating, 0) / placed.length);
  const captain = placed.find((player) => player.id === captainId);
  return Math.min(99, average + getCaptainBonus(captain));
};
