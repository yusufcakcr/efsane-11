import { clamp, rounded } from './team';
import type { FullMatchResult, LiveStats, MatchEvent, Rng, Team } from './types';

export const emptyLiveStats = (): LiveStats => ({
  possession: 50,
  shots1: 0,
  onTarget1: 0,
  shots2: 0,
  onTarget2: 0,
  xg1: 0,
  xg2: 0,
  corners1: 0,
  corners2: 0,
  yellow1: 0,
  yellow2: 0,
  red1: 0,
  red2: 0,
  momentum: 50,
});

/** How much a keeper above (or below) the shooting side's attack scales the chance that a shot goes in. */
export const KEEPER_SAVE_PER_POINT = 0.02;

/** Probability multiplier on a goal: a keeper 10 points above the attack stops a fifth more shots. */
export const keeperGoalFactor = (goalkeeper: number, attack: number) =>
  clamp(1 - (goalkeeper - attack) * KEEPER_SAVE_PER_POINT, 0.7, 1.3);

/** Extra chance quality against a side that takes risks: space behind a high press. */
const exposureBonus = (defendingRisk: number) => clamp((defendingRisk - 50) * 0.0012, 0, 0.03);

/** A deep block breaks fast into the space a risky opponent leaves. */
const counterBonus = (attacking: Team, defending: Team) =>
  attacking.mentality === 'ParkTheBus' ? clamp((defending.risk - 55) * 0.0025, 0, 0.04) : 0;

const pickScorer = (team: Team, rng: Rng) => team.scorers[Math.floor(rng() * team.scorers.length)] ?? team.name;

export const calculateFullMatch = (team1: Team, team2: Team, userFormBonus: number, rng: Rng = Math.random): FullMatchResult => {
  const events: MatchEvent[] = [
    { minute: 1, team: 1, type: 'info', text: 'Başlama vuruşu geldi. İki teknik plan da sahada.' },
    { minute: 45, team: 1, type: 'info', text: 'Devre arası. Soyunma odasında ayar çekiliyor.' },
    { minute: 60, team: 1, type: 'momentum', text: 'Tempo yeniden yükseldi, orta saha savaşı sertleşiyor.' },
    { minute: 75, team: 1, type: 'momentum', text: 'Son bölüm. Risk alan taraf maçı koparabilir.' },
  ];
  const stats = emptyLiveStats();
  const form1 = team1.isUser ? userFormBonus : 0;
  const form2 = team2.isUser ? userFormBonus : 0;
  let momentum = clamp(50 + (team1.control + form1 - team2.control - form2) * 0.6 + (rng() * 12 - 6), 35, 65);
  let score1 = 0;
  let score2 = 0;

  const possessionBase = clamp(50 + (team1.control + form1 - team2.control - form2) * 0.5, 30, 70);

  const addChance = (minute: number, side: 1 | 2) => {
    const attackingTeam = side === 1 ? team1 : team2;
    const defendingTeam = side === 1 ? team2 : team1;
    const attackForm = attackingTeam.isUser ? userFormBonus : 0;
    const defenseForm = defendingTeam.isUser ? userFormBonus : 0;
    const redPenalty = side === 1 ? stats.red1 * 9 : stats.red2 * 9;
    const opponentRedPenalty = side === 1 ? stats.red2 * 7 : stats.red1 * 7;
    const attackEdge = attackingTeam.attack + attackForm - redPenalty - (defendingTeam.defense + defenseForm - opponentRedPenalty);
    const keeperEdge = attackingTeam.attack + attackForm - defendingTeam.goalkeeper;
    const lateRisk = minute > 78 ? 0.025 : 0;
    const bigChance = rng() < 0.16 ? 0.13 + rng() * 0.08 : 0;
    const xg = rounded(clamp(0.05 + rng() * 0.18 + attackEdge * 0.0045 + lateRisk + bigChance + exposureBonus(defendingTeam.risk) + counterBonus(attackingTeam, defendingTeam), 0.03, 0.6));
    const onTargetChance = clamp(0.33 + xg * 0.85 + keeperEdge * 0.004, 0.24, 0.78);
    const isGoal = rng() < xg * keeperGoalFactor(defendingTeam.goalkeeper, attackingTeam.attack + attackForm);
    const isOnTarget = isGoal || rng() < onTargetChance;
    const scorer = isGoal ? pickScorer(attackingTeam, rng) : undefined;

    if (side === 1) {
      stats.shots1 += 1;
      stats.xg1 = rounded(stats.xg1 + xg);
      if (isOnTarget) stats.onTarget1 += 1;
      if (isGoal) score1 += 1;
    } else {
      stats.shots2 += 1;
      stats.xg2 = rounded(stats.xg2 + xg);
      if (isOnTarget) stats.onTarget2 += 1;
      if (isGoal) score2 += 1;
    }

    if (isGoal) {
      momentum = clamp(momentum + (side === 1 ? 9 : -9), 8, 92);
      events.push({ minute, team: side, type: 'goal', scorer, xg, score: `${score1} - ${score2}`, text: `GOL! ${scorer} bitirdi. xG ${xg.toFixed(2)}.` });
      return;
    }

    if (isOnTarget) {
      momentum = clamp(momentum + (side === 1 ? 2 : -2), 8, 92);
      events.push({ minute, team: side, type: 'save', xg, text: `${attackingTeam.name} kaleyi buldu, kaleci çıkardı. xG ${xg.toFixed(2)}.` });
      return;
    }

    if (rng() < 0.42) {
      if (side === 1) stats.corners1 += 1;
      else stats.corners2 += 1;
      events.push({ minute, team: side, type: 'corner', xg, text: `${attackingTeam.name} korner kazandı, baskı sürüyor.` });
      return;
    }

    events.push({ minute, team: side, type: 'shot', xg, text: `${attackingTeam.name} şut denedi, top dışarıda. xG ${xg.toFixed(2)}.` });
  };

  const addCard = (minute: number, side: 1 | 2) => {
    const team = side === 1 ? team1 : team2;
    const isRed = rng() < clamp(0.025 + team.risk * 0.0007 - team.discipline * 0.00025, 0.012, 0.09);

    if (side === 1) {
      if (isRed) stats.red1 += 1;
      else stats.yellow1 += 1;
    } else if (isRed) {
      stats.red2 += 1;
    } else {
      stats.yellow2 += 1;
    }

    momentum = clamp(momentum + (side === 1 ? -5 : 5) * (isRed ? 2 : 1), 8, 92);
    events.push({ minute, team: side, type: 'card', card: isRed ? 'red' : 'yellow', text: `${team.name} için ${isRed ? 'kırmızı' : 'sarı'} kart. Denge değişti.` });
  };

  for (let minute = 2; minute <= 90; minute += 1) {
    const tempo = (team1.tempo + team2.tempo) / 190;
    const possessionLean = (possessionBase - 50) / 100;
    const chance1 = clamp(0.046 + tempo * 0.046 + (team1.attack + form1 - team2.defense - form2) * 0.0025 + possessionLean * 0.09 + (momentum - 50) * 0.001, 0.02, 0.22);
    const chance2 = clamp(0.046 + tempo * 0.046 + (team2.attack + form2 - team1.defense - form1) * 0.0025 - possessionLean * 0.09 + (50 - momentum) * 0.001, 0.02, 0.22);
    const foulChance1 = clamp(0.005 + team1.risk * 0.00018 + team2.tempo * 0.00008 - team1.discipline * 0.00005, 0.004, 0.026);
    const foulChance2 = clamp(0.005 + team2.risk * 0.00018 + team1.tempo * 0.00008 - team2.discipline * 0.00005, 0.004, 0.026);

    if (rng() < chance1) addChance(minute, 1);
    if (rng() < chance2) addChance(minute, 2);
    if (rng() < foulChance1) addCard(minute, 1);
    if (rng() < foulChance2) addCard(minute, 2);
  }

  stats.possession = Math.round(clamp(possessionBase + (stats.red2 - stats.red1) * 5 + (rng() * 5 - 2.5), 26, 74));
  stats.momentum = Math.round(clamp(momentum, 0, 100));
  events.sort((a, b) => a.minute - b.minute || (a.type === 'goal' ? -1 : 1));

  return {
    s1: score1,
    s2: score2,
    winnerId: score1 > score2 ? team1.id : score2 > score1 ? team2.id : null,
    events,
    finalStats: stats,
  };
};
