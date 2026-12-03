import { describe, expect, it } from 'vitest';
import { mockSquads } from './mockData';
import { RATING_MAX, RATING_MIN, careerClass, computeRating, seasonScore, type CareerFacts, type SeasonLine } from './rating';
import { ratingDocument } from './ratingDoc';
import { CAREER, SEASONS } from './ratingSources';

const allPlayers = mockSquads.flatMap((squad) => squad.players);
const ratingOf = (id: string) => allPlayers.find((player) => player.id === id)!.overall_rating;

const nobody: CareerFacts = {
  slug: 'x', caps: 0, bigFiveApps: 0, championsLeagueApps: 0, superLigApps: 0, worldCups: 0, championsLeagueTitles: 0,
  superLigTitles: 0, superLigGoldenBoots: 0, bigFiveGoldenBoots: 0, nationalTitles: 0,
};
const fullSeason: SeasonLine = { tm: 'x', squad: 40, apps: 40, goals: 0, assists: 0, minutes: 3600, ppm: 2.1 };

describe('reyting ölçütü', () => {
  it('every record has its own sources and stays on the scale', () => {
    for (const squad of mockSquads) {
      expect(Object.keys(SEASONS[squad.id].players).sort(), squad.id).toEqual(squad.players.map((player) => player.id).sort());
      for (const player of squad.players) {
        expect(CAREER[SEASONS[squad.id].players[player.id].tm], player.id).toBeDefined();
        expect(player.overall_rating, player.id).toBeGreaterThanOrEqual(RATING_MIN);
        expect(player.overall_rating, player.id).toBeLessThanOrEqual(RATING_MAX);
      }
    }
  });

  it('uses the wider scale instead of bunching everyone in the low eighties', () => {
    const ratings = allPlayers.map((player) => player.overall_rating);
    expect(Math.max(...ratings) - Math.min(...ratings)).toBeGreaterThanOrEqual(18);
  });

  it('class rules: titles and golden boots outrank longevity alone', () => {
    expect(careerClass({ ...nobody, worldCups: 1 }).tier).toBe('S');
    expect(careerClass({ ...nobody, championsLeagueTitles: 1, championsLeagueApps: 20, bigFiveApps: 40 }).tier).not.toBe('S');
    expect(careerClass({ ...nobody, superLigGoldenBoots: 2 }).tier).toBe('A');
    expect(careerClass({ ...nobody, caps: 120 }).tier).toBe('B');
    expect(careerClass({ ...nobody, superLigApps: 400 }).tier).toBe('C');
    expect(careerClass(nobody).tier).toBe('D');
  });

  it('season points: regular place, goal involvement by role, team results', () => {
    const striker = seasonScore({ ...fullSeason, goals: 30, assists: 10 }, 40, 'SF');
    expect(striker).toMatchObject({ role: 4, output: 4, team: 1 });
    const defender = seasonScore(fullSeason, 40, 'STP');
    expect(defender).toMatchObject({ role: 4, output: 3, team: 1 });
    // A January signing who started every game after arriving is not punished for the first half.
    const winterSigning = seasonScore({ ...fullSeason, squad: 18, minutes: 18 * 90 }, 44, 'SF');
    expect(winterSigning.role).toBe(4);
    expect(computeRating(nobody, { ...fullSeason, minutes: 0, ppm: 1 }, 40, 'MO')).toBe(RATING_MIN);
  });

  it('matches the cases that showed the old ratings had no rule', () => {
    // 2012-13 league top scorer (Burak Yılmaz) above Bakambu's 2014-15 at Bursaspor.
    expect(ratingOf('gs11_13')).toBeGreaterThan(ratingOf('bs10_15'));
    // Ballon d'Or and World Cup winners sit at the top.
    expect(ratingOf('gs7_00')).toBeGreaterThanOrEqual(90);
    expect(ratingOf('fb5_08')).toBeGreaterThanOrEqual(90);
  });

  it('keeps docs/reytingler.md in step with the data', async () => {
    await expect(ratingDocument()).toMatchFileSnapshot('../../docs/reytingler.md');
  });
});
