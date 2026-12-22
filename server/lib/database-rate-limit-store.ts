import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import type { Env, Input } from "hono";
import type { Store } from "hono-rate-limiter";
import { env } from "./env";
import { getDb } from "../queries/connection";

type CounterRow = {
  totalHits: number | string;
  resetTime: number | string | Date;
};

function parseResetTime(value: number | string | Date): Date {
  if (value instanceof Date) return value;
  const asNum = Number(value);
  return Number.isFinite(asNum) ? new Date(asNum) : new Date(value);
}

export class DatabaseRateLimitStore<
  E extends Env = Env,
  P extends string = string,
  I extends Input = Input,
> implements Store<E, P, I> {
  localKeys = false;
  prefix: string;
  private windowMs = 60_000;
  private operations = 0;

  constructor(prefix: string) {
    this.prefix = `${prefix}:`;
  }

  init(options: { windowMs: number }): void {
    this.windowMs = options.windowMs;
  }

  private key(value: string): string {
    return createHash("sha256").update(`${this.prefix}${value}`).digest("hex");
  }

  async get(value: string) {
    const nowMs = Date.now();
    const rows = await getDb().all<CounterRow>(sql`
      SELECT hits AS totalHits, reset_at AS resetTime
      FROM rate_limit_counters
      WHERE counter_key = ${this.key(value)}
        AND reset_at > ${nowMs}
      LIMIT 1
    `);
    const row = rows[0];
    if (!row) return undefined;
    return {
      totalHits: Number(row.totalHits),
      resetTime: parseResetTime(row.resetTime),
    };
  }

  async increment(value: string) {
    const key = this.key(value);
    const nowMs = Date.now();
    const nextResetMs = nowMs + this.windowMs;

    const rows = await getDb().all<CounterRow>(sql`
      INSERT INTO rate_limit_counters (counter_key, hits, reset_at)
      VALUES (${key}, 1, ${nextResetMs})
      ON CONFLICT(counter_key) DO UPDATE SET
        hits = CASE WHEN reset_at <= ${nowMs} THEN 1 ELSE hits + 1 END,
        reset_at = CASE WHEN reset_at <= ${nowMs} THEN excluded.reset_at ELSE reset_at END
      RETURNING hits AS totalHits, reset_at AS resetTime
    `);
    const row = rows[0];
    if (!row) throw new Error("Rate-limit counter could not be read back");

    this.operations += 1;
    if (this.operations % 100 === 0) {
      const cutoffMs = nowMs - 24 * 60 * 60 * 1000;
      await getDb().run(sql`
        DELETE FROM rate_limit_counters
        WHERE reset_at < ${cutoffMs}
      `);
    }

    return {
      totalHits: Number(row.totalHits),
      resetTime: parseResetTime(row.resetTime),
    };
  }

  async decrement(value: string): Promise<void> {
    const nowMs = Date.now();
    await getDb().run(sql`
      UPDATE rate_limit_counters
      SET hits = MAX(hits - 1, 0)
      WHERE counter_key = ${this.key(value)}
        AND reset_at > ${nowMs}
    `);
  }

  async resetKey(value: string): Promise<void> {
    await getDb().run(sql`
      DELETE FROM rate_limit_counters
      WHERE counter_key = ${this.key(value)}
    `);
  }
}

// Timer-free in-memory fallback used in local dev/tests. Unlike hono-rate-limiter's
// built-in MemoryStore, this never calls setInterval() during init(), which is
// disallowed in Cloudflare Workers global scope (error 10021).
class InMemoryRateLimitStore<
  E extends Env = Env,
  P extends string = string,
  I extends Input = Input,
> implements Store<E, P, I> {
  localKeys = true;
  prefix: string;
  private windowMs = 60_000;
  private operations = 0;
  private counters = new Map<string, { totalHits: number; resetAtMs: number }>();

  constructor(prefix: string) {
    this.prefix = `${prefix}:`;
  }

  init(options: { windowMs: number }): void {
    this.windowMs = options.windowMs;
  }

  private fullKey(value: string): string {
    return `${this.prefix}${value}`;
  }

  get(value: string) {
    const key = this.fullKey(value);
    const entry = this.counters.get(key);
    if (!entry) return undefined;
    if (entry.resetAtMs <= Date.now()) {
      this.counters.delete(key);
      return undefined;
    }
    return {
      totalHits: entry.totalHits,
      resetTime: new Date(entry.resetAtMs),
    };
  }

  increment(value: string) {
    const key = this.fullKey(value);
    const nowMs = Date.now();
    const existing = this.counters.get(key);
    const next =
      !existing || existing.resetAtMs <= nowMs
        ? { totalHits: 1, resetAtMs: nowMs + this.windowMs }
        : { totalHits: existing.totalHits + 1, resetAtMs: existing.resetAtMs };

    this.counters.set(key, next);
    this.operations += 1;
    if (this.operations % 100 === 0) {
      for (const [k, v] of this.counters) {
        if (v.resetAtMs <= nowMs) this.counters.delete(k);
      }
    }

    return {
      totalHits: next.totalHits,
      resetTime: new Date(next.resetAtMs),
    };
  }

  decrement(value: string): void {
    const key = this.fullKey(value);
    const entry = this.counters.get(key);
    if (!entry) return;
    if (entry.resetAtMs <= Date.now()) {
      this.counters.delete(key);
      return;
    }
    entry.totalHits = Math.max(entry.totalHits - 1, 0);
  }

  resetKey(value: string): void {
    this.counters.delete(this.fullKey(value));
  }
}

// Lazily delegates to either D1 or in-memory store depending on the active
// request's RATE_LIMIT_STORE binding (important on Workers where bindings are
// only available inside a request context).
class AdaptiveRateLimitStore<
  E extends Env = Env,
  P extends string = string,
  I extends Input = Input,
> implements Store<E, P, I> {
  localKeys = false;
  prefix: string;
  private dbStore: DatabaseRateLimitStore<E, P, I>;
  private memStore: InMemoryRateLimitStore<E, P, I>;

  constructor(prefix: string) {
    this.prefix = `${prefix}:`;
    this.dbStore = new DatabaseRateLimitStore<E, P, I>(prefix);
    this.memStore = new InMemoryRateLimitStore<E, P, I>(prefix);
  }

  init(options: Parameters<NonNullable<Store<E, P, I>["init"]>>[0]): void {
    const initOpts = options as { windowMs: number };
    this.dbStore.init(initOpts);
    this.memStore.init(initOpts);
  }

  private active(): Store<E, P, I> {
    return env.rateLimitStore === "database" ? this.dbStore : this.memStore;
  }

  get(key: string) {
    return this.active().get?.(key);
  }

  increment(key: string) {
    return this.active().increment(key);
  }

  decrement(key: string) {
    return this.active().decrement(key);
  }

  resetKey(key: string) {
    return this.active().resetKey(key);
  }
}

export function createRateLimitStore<
  E extends Env = Env,
  P extends string = string,
  I extends Input = Input,
>(prefix: string): Store<E, P, I> {
  return new AdaptiveRateLimitStore<E, P, I>(prefix);
}
