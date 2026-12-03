import type { Position } from '@/types';

/**
 * Player rating = career class + that season's showing, all from Transfermarkt numbers.
 *
 *   rating = 64 + class points (4-20) + season points (0-10), kept within 70-95
 *
 * Class says how high a player's career reached; the season says how much he mattered in the
 * squad the card comes from. Every rule below is written out in docs/reytingler.md.
 */

export type ClassTier = 'S' | 'A' | 'B' | 'C' | 'D';

/** Career facts for one person (all clubs, all seasons). */
export interface CareerFacts {
  /** Transfermarkt profile slug, for the source link. */
  slug: string;
  caps: number;
  /** League matches played in England, Spain, Italy, Germany and France top flights. */
  bigFiveApps: number;
  championsLeagueApps: number;
  superLigApps: number;
  worldCups: number;
  championsLeagueTitles: number;
  superLigTitles: number;
  superLigGoldenBoots: number;
  bigFiveGoldenBoots: number;
  /** Euro, Copa América or Africa Cup of Nations won with the national team. */
  nationalTitles: number;
  /** The one hand-entered fact: a Ballon d'Or top-ten finish (Transfermarkt does not list it). */
  ballonDorTop10?: boolean;
}

/** One squad record's season, all competitions. */
export interface SeasonLine {
  /** Transfermarkt player id; career facts are keyed by it. */
  tm: string;
  /** Matchday squads the player was named in. */
  squad: number;
  apps: number;
  goals: number;
  assists: number;
  minutes: number;
  /** Team points per match in the games he played. */
  ppm: number;
}

export const RATING_BASE = 64;
export const RATING_MIN = 70;
export const RATING_MAX = 95;
export const CLASS_POINTS: Record<ClassTier, number> = { S: 20, A: 16, B: 12, C: 8, D: 4 };
export const CLASS_LABELS: Record<ClassTier, string> = {
  S: 'Dünya yıldızı',
  A: 'Efsane',
  B: 'Yıldız',
  C: 'Tecrübeli',
  D: 'Lig oyuncusu',
};

/** A mid-season signing is judged on the games after he arrived, but never on fewer than 40% of the team's games. */
const MIN_AVAILABLE_SHARE = 0.4;

type Rule = readonly [ClassTier, string, (facts: CareerFacts) => boolean];

/** First matching rule wins, top to bottom. */
const CLASS_RULES: readonly Rule[] = [
  ['S', "Ballon d'Or ilk 10", (f) => f.ballonDorTop10 === true],
  ['S', 'Dünya Kupası şampiyonu', (f) => f.worldCups > 0],
  ['S', 'Şampiyonlar Ligi şampiyonu (50+ ŞL, 100+ büyük lig maçı)', (f) => f.championsLeagueTitles > 0 && f.championsLeagueApps >= 50 && f.bigFiveApps >= 100],
  ['A', '6+ Süper Lig şampiyonluğu', (f) => f.superLigTitles >= 6],
  ['A', "Süper Lig'de 2+ gol krallığı", (f) => f.superLigGoldenBoots >= 2],
  ['A', 'Büyük beş ligde gol krallığı', (f) => f.bigFiveGoldenBoots >= 1],
  ['A', 'Büyük beş ligde 300+ maç', (f) => f.bigFiveApps >= 300],
  ['B', '50+ milli maç', (f) => f.caps >= 50],
  ['B', 'Büyük beş ligde 100+ maç', (f) => f.bigFiveApps >= 100],
  ['B', "Şampiyonlar Ligi'nde 30+ maç", (f) => f.championsLeagueApps >= 30],
  ['B', 'Süper Lig gol krallığı', (f) => f.superLigGoldenBoots >= 1],
  ['B', '4+ Süper Lig şampiyonluğu', (f) => f.superLigTitles >= 4],
  ['B', 'Milli takımla kıta şampiyonluğu', (f) => f.nationalTitles >= 1],
  ['C', '10+ milli maç', (f) => f.caps >= 10],
  ['C', 'Büyük beş ligde 40+ maç', (f) => f.bigFiveApps >= 40],
  ['C', "Süper Lig'de 150+ maç", (f) => f.superLigApps >= 150],
  ['C', "Şampiyonlar Ligi'nde 10+ maç", (f) => f.championsLeagueApps >= 10],
];

/** The rules as text, in the order they are tried (for the ratings document). */
export const CLASS_RULE_TEXTS = CLASS_RULES.map(([tier, text]) => ({ tier, text }));

export const careerClass = (facts: CareerFacts): { tier: ClassTier; reason: string } => {
  const rule = CLASS_RULES.find(([, , test]) => test(facts));
  return rule ? { tier: rule[0], reason: rule[1] } : { tier: 'D', reason: 'Üst ligde forma' };
};

/** Highest band whose threshold the value reaches; thresholds descend and score 4, 3, 2, 1. */
const band = (value: number, thresholds: readonly [number, number, number, number]) => {
  const index = thresholds.findIndex((threshold) => value >= threshold);
  return index === -1 ? 0 : 4 - index;
};

/** Goal involvement (goals + assists per 90) thresholds by role; defenders and keepers are judged on minutes instead. */
const OUTPUT_THRESHOLDS: Partial<Record<Position, readonly [number, number, number, number]>> = {
  SF: [0.85, 0.65, 0.45, 0.3],
  SLK: [0.6, 0.45, 0.3, 0.18],
  SĞK: [0.6, 0.45, 0.3, 0.18],
  MO: [0.45, 0.3, 0.18, 0.08],
};

export interface SeasonScore {
  /** Minutes over the minutes available to him (0-1+). */
  share: number;
  goalInvolvement: number;
  role: number;
  output: number;
  team: number;
  total: number;
}

export const seasonScore = (line: SeasonLine, teamGames: number, position: Position): SeasonScore => {
  const availableGames = Math.max(line.squad, MIN_AVAILABLE_SHARE * teamGames);
  const share = availableGames > 0 ? line.minutes / (availableGames * 90) : 0;
  const goalInvolvement = line.minutes > 0 ? ((line.goals + line.assists) * 90) / line.minutes : 0;
  const role = band(share, [0.85, 0.7, 0.55, 0.4]);
  const thresholds = OUTPUT_THRESHOLDS[position];
  // Defenders and keepers have no goal-based measure here, so a regular place counts for them, one band lower.
  const output = thresholds ? band(goalInvolvement, thresholds) : Math.max(0, role - 1);
  const team = line.ppm >= 2.3 ? 2 : line.ppm >= 2.0 ? 1 : 0;
  return { share, goalInvolvement, role, output, team, total: role + output + team };
};

export const computeRating = (facts: CareerFacts, line: SeasonLine, teamGames: number, position: Position): number => {
  const { tier } = careerClass(facts);
  const raw = RATING_BASE + CLASS_POINTS[tier] + seasonScore(line, teamGames, position).total;
  return Math.min(RATING_MAX, Math.max(RATING_MIN, raw));
};
