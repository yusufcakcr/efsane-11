import { TABLE_DAYS, type RankedRow, type ScoreRow } from './standings';

/**
 * Where the daily tables live. On Vercel this is Upstash Redis (the Vercel integration sets the env vars);
 * tests and local runs can use the in-memory version.
 */
export interface ScoreStorage {
  /** Saves a player's result for the day unless they already have one; returns whether it was saved. */
  addFirst(day: string, playerId: string, row: ScoreRow, score: number): Promise<boolean>;
  /** The player's rank (1 = top) and line, or null when they have not sent a result that day. */
  standing(day: string, playerId: string): Promise<RankedRow | null>;
  top(day: string, limit: number): Promise<{ total: number; rows: RankedRow[] }>;
  /** How many players are on the day's table. */
  size(day: string): Promise<number>;
  /** Counts one request under `key` for the next day; returns the count so far. */
  count(key: string): Promise<number>;
}

const TABLE_TTL_SECONDS = TABLE_DAYS * 86_400;
const COUNTER_TTL_SECONDS = 86_400;

const boardKey = (day: string) => `lb:${day}:board`;
const rowsKey = (day: string) => `lb:${day}:rows`;

const parseRow = (value: unknown): ScoreRow | null => {
  if (typeof value !== 'string') return null;
  try {
    return JSON.parse(value) as ScoreRow;
  } catch {
    return null;
  }
};

type RedisCommand = (string | number)[];

/** Upstash's REST API; a pipeline is one HTTP request, no client library needed. */
export class RedisRestStorage implements ScoreStorage {
  constructor(private readonly url: string, private readonly token: string) {}

  private async run(commands: RedisCommand[]): Promise<unknown[]> {
    const response = await fetch(`${this.url.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' },
      // Every argument as text, the form Upstash documents.
      body: JSON.stringify(commands.map((command) => command.map(String))),
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`Redis ${response.status}`);
    const replies = (await response.json()) as { result?: unknown; error?: string }[];
    const failed = replies.find((reply) => reply.error);
    if (failed) throw new Error(`Redis: ${failed.error}`);
    return replies.map((reply) => reply.result);
  }

  async addFirst(day: string, playerId: string, row: ScoreRow, score: number) {
    const [created] = await this.run([['HSETNX', rowsKey(day), playerId, JSON.stringify(row)]]);
    if (created !== 1) return false;
    await this.run([
      ['ZADD', boardKey(day), score, playerId],
      ['EXPIRE', boardKey(day), TABLE_TTL_SECONDS],
      ['EXPIRE', rowsKey(day), TABLE_TTL_SECONDS],
    ]);
    return true;
  }

  async standing(day: string, playerId: string) {
    const [rank, raw] = await this.run([
      ['ZREVRANK', boardKey(day), playerId],
      ['HGET', rowsKey(day), playerId],
    ]);
    const row = parseRow(raw);
    return typeof rank === 'number' && row ? { ...row, rank: rank + 1 } : null;
  }

  async top(day: string, limit: number) {
    const [ids, total] = await this.run([
      ['ZREVRANGE', boardKey(day), 0, limit - 1],
      ['ZCARD', boardKey(day)],
    ]);
    const playerIds = Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [];
    if (playerIds.length === 0) return { total: Number(total) || 0, rows: [] };
    const [raws] = await this.run([['HMGET', rowsKey(day), ...playerIds]]);
    const rows = (Array.isArray(raws) ? raws : []).flatMap((raw, index) => {
      const row = parseRow(raw);
      return row ? [{ ...row, rank: index + 1 }] : [];
    });
    return { total: Number(total) || 0, rows };
  }

  async size(day: string) {
    const [total] = await this.run([['ZCARD', boardKey(day)]]);
    return Number(total) || 0;
  }

  async count(key: string) {
    // SET NX starts the counter with its expiry once; INCR keeps that expiry.
    const [, count] = await this.run([
      ['SET', key, 0, 'EX', COUNTER_TTL_SECONDS, 'NX'],
      ['INCR', key],
    ]);
    return Number(count) || 0;
  }
}

/** For tests and local runs only: lives in one server process and is gone on restart. */
export class MemoryStorage implements ScoreStorage {
  private readonly tables = new Map<string, Map<string, { row: ScoreRow; score: number }>>();
  private readonly counters = new Map<string, number>();

  private table(day: string) {
    let table = this.tables.get(day);
    if (!table) {
      table = new Map();
      this.tables.set(day, table);
    }
    return table;
  }

  /** Highest score first; equal scores by player id descending, as Redis orders them. */
  private ordered(day: string) {
    return [...this.table(day).entries()].sort(([idA, a], [idB, b]) => b.score - a.score || (idA < idB ? 1 : -1));
  }

  async addFirst(day: string, playerId: string, row: ScoreRow, score: number) {
    const table = this.table(day);
    if (table.has(playerId)) return false;
    table.set(playerId, { row, score });
    return true;
  }

  async standing(day: string, playerId: string) {
    const index = this.ordered(day).findIndex(([id]) => id === playerId);
    return index === -1 ? null : { ...this.table(day).get(playerId)!.row, rank: index + 1 };
  }

  async top(day: string, limit: number) {
    const ordered = this.ordered(day);
    return { total: ordered.length, rows: ordered.slice(0, limit).map(([, entry], index) => ({ ...entry.row, rank: index + 1 })) };
  }

  async size(day: string) {
    return this.table(day).size;
  }

  async count(key: string) {
    const next = (this.counters.get(key) ?? 0) + 1;
    this.counters.set(key, next);
    return next;
  }
}

let memory: MemoryStorage | null = null;

/**
 * The storage this deployment uses, or null when the table is not set up yet (the game then hides it).
 * The Vercel Upstash integration names its variables KV_REST_API_*; Upstash's own names work too.
 */
export const scoreStorage = (env: NodeJS.ProcessEnv = process.env): ScoreStorage | null => {
  const url = env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN ?? env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return new RedisRestStorage(url, token);
  if (env.LEADERBOARD_MEMORY === '1') return (memory ??= new MemoryStorage());
  return null;
};
