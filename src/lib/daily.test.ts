import { describe, expect, it } from 'vitest';
import { dailyDraftRng, dailyKey, dailyLadderRng, dailyNumber, dailySeed, dailyShareText } from './daily';
import { buildOpponentLadder } from './match/series';

describe('Günün Draft\'ı', () => {
  it('gün İstanbul saatine göre döner', () => {
    expect(dailyKey(new Date('2026-12-02T20:59:00Z'))).toBe('2026-12-02');
    expect(dailyKey(new Date('2026-12-02T21:01:00Z'))).toBe('2026-12-03');
  });

  it('ilk gün #1, sonraki gün #2', () => {
    expect(dailyNumber('2026-12-02')).toBe(1);
    expect(dailyNumber('2026-12-03')).toBe(2);
    expect(dailyNumber('2027-01-01')).toBe(31);
  });

  it('aynı gün herkese aynı zarlar ve rakipler, farklı gün farklı', () => {
    const rolls = (key: string) => { const rng = dailyDraftRng(key); return Array.from({ length: 5 }, () => rng()); };
    expect(rolls('2026-12-05')).toEqual(rolls('2026-12-05'));
    expect(rolls('2026-12-05')).not.toEqual(rolls('2026-12-06'));
    const ladder = (key: string) => buildOpponentLadder(86, dailyLadderRng(key)).map((team) => team.name);
    expect(ladder('2026-12-05')).toEqual(ladder('2026-12-05'));
    expect(dailySeed('2026-12-05')).not.toBe(dailySeed('2026-12-06'));
  });

  it('paylaşım metni puanı ve maç maç kareleri içerir', () => {
    const text = dailyShareText({ key: '2026-12-02', points: 13, form: ['G', 'G', 'B', 'G', 'M'], champion: true, formation: '4-3-3', captain: 'Hagi', captainRole: 'Maestro', rating: 89 });
    expect(text).toBe("EFSANE-11 · Günün Draft'ı #1\n🏆 13/15 puan\n🟩🟩🟨🟩🟥\nKaptan: Hagi (Maestro) · 4-3-3 · R89\nefsane-11.vercel.app");
  });
});
