import { describe, expect, it } from "vitest";
import { isDuplicateKeyError } from "./db-errors";

describe("SQLite / Cloudflare D1 duplicate-key classification", () => {
  it("recognises direct and wrapped SQLite/D1 unique constraint errors", () => {
    expect(isDuplicateKeyError({ code: "SQLITE_CONSTRAINT_UNIQUE" })).toBe(
      true
    );
    expect(
      isDuplicateKeyError(
        new Error("D1_ERROR: UNIQUE constraint failed: app_clients.mac")
      )
    ).toBe(true);
    expect(
      isDuplicateKeyError({
        cause: new Error("UNIQUE constraint failed: resellers.username"),
      })
    ).toBe(true);
    expect(isDuplicateKeyError({ code: "ER_DUP_ENTRY" })).toBe(true);
  });

  it("does not hide unrelated database failures", () => {
    expect(isDuplicateKeyError({ code: "ECONNREFUSED" })).toBe(false);
    expect(isDuplicateKeyError(new Error("boom"))).toBe(false);
  });
});
