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
}

export const getCaptainRole = (player: Player | null | undefined): CaptainRole | null => {
  if (!player) return null;

  if (player.position === 'KL') {
    return {
      title: 'Son Kale',
      bonus: 1,
      line: 'goalkeeper',
      lineBonus: 6,
      description: 'Kaleden gelen liderlik kurtarış gücünü artırır.',
    };
  }

  if (['STP', 'SLB', 'SĞB'].includes(player.position)) {
    return {
      title: 'Duvar Lider',
      bonus: 1,
      line: 'defense',
      lineBonus: 5,
      description: 'Savunma hattı sakin kalır, zor maçlarda kolay dağılmaz.',
    };
  }

  if (player.position === 'MO') {
    return {
      title: 'Maestro',
      bonus: 2,
      line: 'control',
      lineBonus: 5,
      description: 'Oyunun ritmini belirler, orta sahada topu takımında tutar.',
    };
  }

  return {
    title: 'Bitirici Kaptan',
    bonus: 2,
    line: 'attack',
    lineBonus: 5,
    description: 'Final anlarında gol ihtimalini ve hücum cesaretini artırır.',
  };
};

export const getCaptainBonus = (player: Player | null | undefined): number => {
  return getCaptainRole(player)?.bonus ?? 0;
};
