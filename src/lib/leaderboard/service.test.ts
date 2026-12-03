import { describe, expect, it } from 'vitest';
import { draftDaily, runFromStore } from '@/test/dailyDraft';
import { previousDayKey } from '@/lib/daily';
import { replayDailyRun } from '@/lib/dailyRun';
import { checkNickname } from './nickname';
import { readStandings, submitDailyRun, SUBMISSIONS_PER_ADDRESS, type SubmitInput } from './service';
import { rankScore } from './standings';
import { MemoryStorage, scoreStorage } from './storage';

const TOKEN_A = 'aaaaaaaa-1111-2222-3333-444444444444';
const TOKEN_B = 'bbbbbbbb-1111-2222-3333-444444444444';

/** A real daily run and the result the game showed for it. */
const finishedRun = () => {
  draftDaily('4-4-2');
  const run = runFromStore([null, 35, null, 70, null]);
  const record = replayDailyRun(run)!.record;
  return { run, claimed: { points: record.points, form: record.form.join('') } };
};

const input = (overrides: Partial<SubmitInput> = {}): SubmitInput => ({
  token: TOKEN_A,
  name: 'Kaptan Tsubasa',
  address: '203.0.113.7',
  salt: 'test',
  ...finishedRun(),
  ...overrides,
});

describe('shared daily table', () => {
  it('keeps the first result per player and ranks it', async () => {
    const storage = new MemoryStorage();
    const now = new Date();
    const first = await submitDailyRun(storage, input(), now);
    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({ created: true, total: 1, me: { rank: 1, name: 'Kaptan Tsubasa' } });

    const again = await submitDailyRun(storage, input({ name: 'Başka Ad' }), new Date(now.getTime() + 60_000));
    expect(again.status).toBe(200);
    expect(again.body).toMatchObject({ created: false, total: 1, me: { name: 'Kaptan Tsubasa' } });

    // Same result sent a minute later by someone else: the earlier one stays on top.
    await submitDailyRun(storage, input({ token: TOKEN_B, name: 'Geç Kalan' }), new Date(now.getTime() + 60_000));
    const table = await readStandings(storage, { token: TOKEN_B }, now);
    expect(table.body.total).toBe(2);
    expect((table.body.rows as { name: string }[]).map((row) => row.name)).toEqual(['Kaptan Tsubasa', 'Geç Kalan']);
    expect(table.body.me).toMatchObject({ rank: 2, name: 'Geç Kalan' });
    // Stored lines carry only what the table shows.
    expect(Object.keys((table.body.rows as object[])[0]).sort()).toEqual(
      ['at', 'captain', 'champion', 'form', 'formation', 'goalsAgainst', 'goalsFor', 'name', 'points', 'rank', 'rating'].sort(),
    );
  });

  it('refuses points the replay does not give', async () => {
    const storage = new MemoryStorage();
    const base = input();
    const claimed = base.claimed as { points: number; form: string };
    const inflated = await submitDailyRun(storage, { ...base, claimed: { ...claimed, points: claimed.points + 3 } });
    expect(inflated.status).toBe(422);
    expect(await storage.size((base.run as { key: string }).key)).toBe(0);
  });

  it('only takes today and, for runs started before midnight, yesterday', async () => {
    const storage = new MemoryStorage();
    const base = input();
    const run = base.run as { key: string };
    const yesterday = await submitDailyRun(storage, { ...base, run: { ...run, key: previousDayKey(run.key) } });
    // Yesterday's dice give a different draft, so the day is accepted but the steps are not.
    expect(yesterday.status).toBe(422);
    const old = await submitDailyRun(storage, { ...base, run: { ...run, key: previousDayKey(previousDayKey(run.key)) } });
    expect(old.status).toBe(400);
    expect((await readStandings(storage, { day: '2020-01-01' })).status).toBe(400);
  });

  it('limits how many results one address sends a day', async () => {
    const storage = new MemoryStorage();
    const base = input();
    for (let i = 0; i < SUBMISSIONS_PER_ADDRESS; i += 1) {
      expect((await submitDailyRun(storage, { ...base, token: `player-${String(i).padStart(12, '0')}` })).status).toBeLessThan(300);
    }
    expect((await submitDailyRun(storage, { ...base, token: TOKEN_B })).status).toBe(429);
    expect((await submitDailyRun(storage, { ...base, token: TOKEN_B, address: '198.51.100.1' })).status).toBe(201);
  });

  it('checks the token and the nickname', async () => {
    const storage = new MemoryStorage();
    expect((await submitDailyRun(storage, input({ token: 'short' }))).status).toBe(400);
    expect((await submitDailyRun(storage, input({ name: 'S1KT1R' }))).status).toBe(400);
  });

  it('orders by points, then goal difference, goals scored, and who was first', () => {
    const day = '2026-12-03';
    const at = new Date('2026-12-03T12:00:00+03:00');
    const later = new Date('2026-12-03T23:00:00+03:00');
    const score = (points: number, goalsFor: number, goalsAgainst: number, when = at) => rankScore({ points, goalsFor, goalsAgainst }, day, when);
    expect(score(10, 5, 4)).toBeGreaterThan(score(9, 20, 0));
    expect(score(9, 8, 2)).toBeGreaterThan(score(9, 12, 7));
    expect(score(9, 8, 2)).toBeGreaterThan(score(9, 7, 1));
    expect(score(9, 8, 2)).toBeGreaterThan(score(9, 8, 2, later));
  });

  it('stays closed until storage is set up', () => {
    expect(scoreStorage({} as NodeJS.ProcessEnv)).toBeNull();
    expect(scoreStorage({ KV_REST_API_URL: 'https://x.upstash.io', KV_REST_API_TOKEN: 't' } as unknown as NodeJS.ProcessEnv)).not.toBeNull();
  });
});

describe('nicknames', () => {
  it.each(['Kaptan Tsubasa', 'Nigar', 'Kaminari', 'Sıkı Defans', 'efe_10', 'Çağrı-1905'])('allows %s', (name) => {
    expect(checkNickname(name).ok).toBe(true);
  });

  it.each(['ab', 'a'.repeat(17), 'amk 10', 'S1KT1R', 'oruspu', 'Ali<script>', '  _x'])('refuses %s', (name) => {
    expect(checkNickname(name).ok).toBe(false);
  });
});
