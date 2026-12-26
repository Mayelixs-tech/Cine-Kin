import { beforeEach, describe, expect, it, vi } from "vitest";
import { Hono } from "hono";
import type { AppClient, Playlist } from "@db/schema";
import { encryptSecret, hashSecret } from "./crypto";
import { claimCodeExpiry } from "./app-license";

const shared = vi.hoisted(() => ({
  clients: [] as AppClient[],
  playlists: [] as Playlist[],
  nextClientId: 1,
}));

vi.mock("../queries/connection", () => {
  return {
    getDb: () => ({
      select: () => ({
        from: (table: unknown) => ({
          where: () => ({
            limit: async () => {
              const name = (table as { [key: symbol]: string })[
                Symbol.for("drizzle:Name")
              ];
              if (name === "app_clients") {
                return shared.clients.slice(0, 1);
              }
              return [];
            },
            orderBy: async () => shared.playlists,
          }),
        }),
      }),
      insert: () => ({
        values: (vals: Partial<AppClient>) => ({
          returning: async () => {
            const row: AppClient = {
              id: shared.nextClientId++,
              mac: vals.mac ?? "aa:bb:cc:dd:ee:ff",
              pinHash: vals.pinHash ?? null,
              claimCodeHash: vals.claimCodeHash ?? null,
              claimCodeExpiresAt: vals.claimCodeExpiresAt ?? null,
              claimedAt: vals.claimedAt ?? null,
              name: vals.name ?? null,
              email: vals.email ?? null,
              licenseType: vals.licenseType ?? null,
              activatedByType: vals.activatedByType ?? null,
              activatedByResellerId: vals.activatedByResellerId ?? null,
              activatedAt: vals.activatedAt ?? null,
              expiresAt: vals.expiresAt ?? null,
              parentalControlPinHash: vals.parentalControlPinHash ?? null,
              createdAt: vals.createdAt ?? new Date(),
            };
            shared.clients.push(row);
            return [row];
          },
        }),
      }),
      update: () => ({
        set: (vals: Partial<AppClient>) => ({
          where: () => ({
            returning: async () => {
              if (!shared.clients[0]) return [];
              Object.assign(shared.clients[0], vals);
              return [shared.clients[0]];
            },
          }),
        }),
      }),
    }),
  };
});

import {
  computeDeviceAccess,
  createAppBootstrapHandler,
  createAppParentalVerifyHandler,
} from "./app-device-api";

describe("app-device REST API (/api/app/v1/*)", () => {
  beforeEach(() => {
    shared.clients.length = 0;
    shared.playlists.length = 0;
    shared.nextClientId = 1;
  });

  it("computes 7-day trial, active license, and expired states accurately", () => {
    const now = new Date("2026-12-26T12:00:00Z");

    const trial = computeDeviceAccess(
      {
        licenseType: null,
        expiresAt: null,
        createdAt: new Date("2026-12-24T12:00:00Z"),
      },
      now
    );
    expect(trial.accessStatus).toBe("trial");
    expect(trial.canPlay).toBe(true);
    expect(trial.trialDaysRemaining).toBe(5);

    const expiredTrial = computeDeviceAccess(
      {
        licenseType: null,
        expiresAt: null,
        createdAt: new Date("2026-12-10T12:00:00Z"),
      },
      now
    );
    expect(expiredTrial.accessStatus).toBe("expired");
    expect(expiredTrial.canPlay).toBe(false);
    expect(expiredTrial.trialDaysRemaining).toBe(0);

    const activePaid = computeDeviceAccess(
      {
        licenseType: "12_months",
        expiresAt: new Date("2027-12-26T12:00:00Z"),
        createdAt: new Date("2026-12-01T12:00:00Z"),
      },
      now
    );
    expect(activePaid.accessStatus).toBe("active");
    expect(activePaid.canPlay).toBe(true);
  });

  it("registers a new device with 7-day trial and rejects wrong PIN afterwards", async () => {
    const app = new Hono();
    app.post("/api/app/v1/bootstrap", createAppBootstrapHandler());

    const first = await app.request("/api/app/v1/bootstrap", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mac: "AA:BB:CC:DD:EE:01", pin: "123456" }),
    });

    expect(first.status).toBe(200);
    const body = await first.json();
    expect(body).toMatchObject({
      mac: "aa:bb:cc:dd:ee:01",
      accessStatus: "trial",
      canPlay: true,
      trialDaysRemaining: 7,
      verificationRequired: true,
      playlists: [],
    });

    const wrongPin = await app.request("/api/app/v1/bootstrap", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mac: "aa:bb:cc:dd:ee:01", pin: "000000" }),
    });
    expect(wrongPin.status).toBe(401);
  });

  it("claims a pre-activated device with valid claimCode and returns decrypted playlists", async () => {
    const now = new Date();
    shared.clients.push({
      id: 1,
      mac: "aa:bb:cc:dd:ee:02",
      pinHash: null,
      claimCodeHash: hashSecret("CKABCDE23456"),
      claimCodeExpiresAt: claimCodeExpiry(now),
      claimedAt: null,
      name: "Salon TV",
      email: null,
      licenseType: "unlimited",
      activatedByType: "admin",
      activatedByResellerId: null,
      activatedAt: now,
      expiresAt: null,
      parentalControlPinHash: hashSecret("4321"),
      createdAt: now,
    });
    shared.playlists.push({
      id: 10,
      appClientId: 1,
      name: "Ciné Kin VIP",
      format: "xtream",
      source: "cinekin",
      m3uUrl: null,
      xtreamServerUrl: encryptSecret("http://iptv.example.com:8080"),
      xtreamUsername: encryptSecret("user123"),
      xtreamPassword: encryptSecret("pass456"),
      createdAt: now,
    });

    const app = new Hono();
    app.post("/api/app/v1/bootstrap", createAppBootstrapHandler());
    app.post("/api/app/v1/parental/verify", createAppParentalVerifyHandler());

    // Without claim code -> 401 CLAIM_CODE_REQUIRED
    const missingCode = await app.request("/api/app/v1/bootstrap", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mac: "aa:bb:cc:dd:ee:02", pin: "654321" }),
    });
    expect(missingCode.status).toBe(401);

    // With valid claim code -> 200 + decrypted Xtream playlist
    const claimed = await app.request("/api/app/v1/bootstrap", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        mac: "aa:bb:cc:dd:ee:02",
        pin: "654321",
        claimCode: "CK-ABCDE-23456",
      }),
    });
    expect(claimed.status).toBe(200);
    const data = (await claimed.json()) as {
      mac: string;
      accessStatus: string;
      canPlay: boolean;
      licenseType: string | null;
      verificationRequired: boolean;
      parentalControlEnabled: boolean;
      playlists: Array<Record<string, unknown>>;
    };
    expect(data).toMatchObject({
      mac: "aa:bb:cc:dd:ee:02",
      accessStatus: "active",
      canPlay: true,
      licenseType: "unlimited",
      verificationRequired: false,
      parentalControlEnabled: true,
    });
    expect(data.playlists).toEqual([
      {
        id: 10,
        name: "Ciné Kin VIP",
        format: "xtream",
        source: "cinekin",
        m3uUrl: null,
        xtreamServerUrl: "http://iptv.example.com:8080",
        xtreamUsername: "user123",
        xtreamPassword: "pass456",
      },
    ]);

    // Verify parental PIN
    const okParental = await app.request("/api/app/v1/parental/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        mac: "aa:bb:cc:dd:ee:02",
        pin: "654321",
        parentalPin: "4321",
      }),
    });
    expect(okParental.status).toBe(200);
    await expect(okParental.json()).resolves.toEqual({ ok: true, enabled: true });

    const badParental = await app.request("/api/app/v1/parental/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        mac: "aa:bb:cc:dd:ee:02",
        pin: "654321",
        parentalPin: "9999",
      }),
    });
    expect(badParental.status).toBe(200);
    await expect(badParental.json()).resolves.toEqual({
      ok: false,
      enabled: true,
    });
  });
});
