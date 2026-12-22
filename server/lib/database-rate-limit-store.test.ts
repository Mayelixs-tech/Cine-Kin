import { beforeEach, describe, expect, it, vi } from "vitest";

const shared = vi.hoisted(() => ({ all: vi.fn(), run: vi.fn() }));

vi.hoisted(() => {
  process.env.NODE_ENV = "test";
  process.env.RATE_LIMIT_STORE = "memory";
});

vi.mock("../queries/connection", () => ({
  getDb: () => ({ all: shared.all, run: shared.run }),
}));

import {
  createRateLimitStore,
  DatabaseRateLimitStore,
} from "./database-rate-limit-store";

describe("database rate-limit store (Cloudflare D1 / SQLite)", () => {
  beforeEach(() => {
    shared.all.mockReset();
    shared.run.mockReset();
  });

  it("increments atomically via D1 UPSERT RETURNING and returns the shared counter window", async () => {
    const resetTime = new Date(Date.now() + 60_000);
    shared.all.mockResolvedValueOnce([
      { totalHits: 3, resetTime: resetTime.getTime() },
    ]);
    const store = new DatabaseRateLimitStore("auth");
    store.init({ windowMs: 60_000 });

    await expect(
      store.increment("203.0.113.10:reseller.login")
    ).resolves.toEqual({
      totalHits: 3,
      resetTime,
    });
    expect(store.localKeys).toBe(false);
    expect(shared.all).toHaveBeenCalledTimes(1);
  });

  it("supports decrement and reset without keeping local state", async () => {
    shared.run.mockResolvedValue({ meta: { changes: 1 } });
    const store = new DatabaseRateLimitStore("api");

    await store.decrement("198.51.100.1");
    await store.resetKey("198.51.100.1");

    expect(shared.run).toHaveBeenCalledTimes(2);
  });

  it("initialises without scheduling global timers (Cloudflare Workers compatible)", async () => {
    const setIntervalSpy = vi.spyOn(globalThis, "setInterval");
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
    try {
      const store = createRateLimitStore("workers-safe");
      store.init?.({ windowMs: 60_000 } as never);

      expect(setIntervalSpy).not.toHaveBeenCalled();
      expect(setTimeoutSpy).not.toHaveBeenCalled();

      const first = await store.increment("client-1");
      const second = await store.increment("client-1");
      expect(first.totalHits).toBe(1);
      expect(second.totalHits).toBe(2);

      await store.decrement("client-1");
      expect((await store.get?.("client-1"))?.totalHits).toBe(1);

      await store.resetKey("client-1");
      expect(await store.get?.("client-1")).toBeUndefined();
    } finally {
      setIntervalSpy.mockRestore();
      setTimeoutSpy.mockRestore();
    }
  });
});
