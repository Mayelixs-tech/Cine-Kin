import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./router";
import { createCallerFactory } from "./middleware";
import type { TrpcContext } from "./context";

const state = vi.hoisted(() => ({
  emails: new Set<string>(),
}));

vi.mock("./queries/connection", () => ({
  getDb: () => ({
    insert: () => ({
      values: (row: { email: string }) => {
        if (state.emails.has(row.email)) {
          const err = Object.assign(new Error("Duplicate entry"), {
            code: "ER_DUP_ENTRY",
            errno: 1062,
          });
          return Promise.reject(err);
        }
        state.emails.add(row.email);
        return Promise.resolve([{ affectedRows: 1 }]);
      },
    }),
  }),
}));

const createCaller = createCallerFactory(appRouter);

function makeCtx(): TrpcContext {
  return {
    req: new Request("http://localhost/api/trpc"),
    resHeaders: new Headers(),
  };
}

describe("newsletter.subscribe", () => {
  beforeEach(() => {
    state.emails.clear();
  });

  it("normalizes and persists a valid email address", async () => {
    const caller = createCaller(makeCtx());
    await expect(
      caller.newsletter.subscribe({ email: "  User@Example.COM  " })
    ).resolves.toEqual({ subscribed: true, alreadySubscribed: false });
    expect(state.emails.has("user@example.com")).toBe(true);
  });

  it("handles duplicate subscriptions gracefully without error", async () => {
    const caller = createCaller(makeCtx());
    await caller.newsletter.subscribe({ email: "dup@example.com" });
    await expect(
      caller.newsletter.subscribe({ email: "DUP@example.com" })
    ).resolves.toEqual({ subscribed: true, alreadySubscribed: true });
    expect(state.emails.size).toBe(1);
  });

  it("rejects invalid email addresses", async () => {
    const caller = createCaller(makeCtx());
    await expect(
      caller.newsletter.subscribe({ email: "not-an-email" })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
