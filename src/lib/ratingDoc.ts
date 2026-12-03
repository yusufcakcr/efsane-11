import { mockSquads } from './mockData';
import { CLASS_LABELS, CLASS_POINTS, CLASS_RULE_TEXTS, RATING_BASE, RATING_MAX, RATING_MIN, careerClass, seasonScore, type ClassTier } from './rating';
import { CAREER, SEASONS } from './ratingSources';

const TIERS: ClassTier[] = ['S', 'A', 'B', 'C', 'D'];
const percent = (value: number) => `%${Math.round(value * 100)}`;
const twoDecimals = (value: number) => value.toFixed(2).replace('.', ',');

const header = () => [
  '# Reyting ölçütü',
  '',
  '> Bu dosya `src/lib/ratingDoc.ts` tarafından üretilir; elle düzenleme. Güncellemek için `npx vitest run -u src/lib/rating.test.ts`.',
  '',
  'Her kart, oyuncunun **kariyer sınıfı** ile **o sezonki katkısının** toplamıdır. Bütün sayılar Transfermarkt\'tan alındı (3 Aralık 2026): sezon performans sayfaları, oyuncu maç kayıtları ve başarılar. Elle girilen tek bilgi Hagi\'nin 1994 Ballon d\'Or 4.\'lüğü.',
  '',
  '```',
  `reyting = ${RATING_BASE} + sınıf puanı + sezon puanı   (${RATING_MIN}-${RATING_MAX} arasında tutulur)`,
  '```',
  '',
  '## Kariyer sınıfı',
  '',
  'Kurallar yukarıdan aşağı denenir; ilk tutan kural sınıfı belirler.',
  '',
  '| Sınıf | Puan | Ölçüt |',
  '|---|---|---|',
  ...TIERS.map((tier) => {
    const rules = CLASS_RULE_TEXTS.filter((rule) => rule.tier === tier).map((rule) => rule.text);
    return `| ${tier} · ${CLASS_LABELS[tier]} | ${CLASS_POINTS[tier]} | ${rules.length ? rules.join('; ') : 'Diğer bütün oyuncular'} |`;
  }),
  '',
  'Milli maç ve Süper Lig maç sayıları kariyerin bugünkü toplamıdır. "Büyük beş lig" İngiltere, İspanya, İtalya, Almanya ve Fransa\'nın birinci ligleridir.',
  '',
  '## Sezon puanı (0-10)',
  '',
  'O kadronun sezonundaki bütün resmi maçlar sayılır.',
  '',
  '- **Forma payı (0-4):** oynadığı dakika / kadroda olduğu maçların dakikası. Devre arasında gelen oyuncu, takım maçlarının en az %40\'ı üzerinden değerlendirilir. %85 ve üstü 4, %70 3, %55 2, %40 1.',
  '- **Katkı (0-4):** 90 dakikada gol + asist. Forvet (SF) için 0,85 / 0,65 / 0,45 / 0,30; kanat (SLK, SĞK) için 0,60 / 0,45 / 0,30 / 0,18; orta saha (MO) için 0,45 / 0,30 / 0,18 / 0,08. Kaleci ve defans oyuncularında gol ölçüsü olmadığı için forma payının bir eksiği yazılır.',
  '- **Takım (0-2):** oynadığı maçlarda takımın maç başına puanı 2,30 ve üstüyse 2, 2,00 ve üstüyse 1.',
  '',
];

const squadSection = (squad: (typeof mockSquads)[number]) => {
  const season = SEASONS[squad.id];
  const rows = squad.players.map((player) => {
    const line = season.players[player.id];
    const facts = CAREER[line.tm];
    const { tier, reason } = careerClass(facts);
    const score = seasonScore(line, season.teamGames, player.position);
    const link = `[${player.name}](https://www.transfermarkt.com.tr/${facts.slug}/profil/spieler/${line.tm})`;
    return `| ${link} | ${player.position} | ${tier} | ${reason} | ${percent(score.share)} | ${twoDecimals(score.goalInvolvement)} | ${twoDecimals(line.ppm)} | ${score.role}+${score.output}+${score.team} | **${player.overall_rating}** |`;
  });
  return [
    `## ${squad.teamName} ${squad.year}`,
    '',
    '| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |',
    '|---|---|---|---|---|---|---|---|---|',
    ...rows,
    '',
  ];
};

export const ratingDocument = () => [...header(), ...mockSquads.flatMap(squadSection)].join('\n');
