import type { Context } from "hono";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { appClients, playlists, type AppClient } from "@db/schema";
import { getDb } from "../queries/connection";
import { decryptSecret, hashSecret, verifySecret } from "./crypto";
import {
  claimCodeSchema,
  macAddressSchema,
  macLookupVariants,
} from "./app-license";
import { isDuplicateKeyError } from "./db-errors";
import { env } from "./env";
import { logEvent } from "./observability";

export const APP_TRIAL_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;
const APP_TRIAL_MS = APP_TRIAL_DAYS * DAY_MS;

const pinSchema = z
  .string()
  .regex(/^\d{6}$/, "Le PIN doit contenir exactement 6 chiffres.");

const bootstrapRequestSchema = z.object({
  mac: macAddressSchema,
  pin: pinSchema,
  claimCode: claimCodeSchema.optional(),
});

const parentalVerifySchema = z.object({
  mac: macAddressSchema,
  pin: pinSchema,
  parentalPin: z
    .string()
    .regex(/^\d{4}$/, "Le code parental doit contenir exactement 4 chiffres."),
});

export type DeviceAccessStatus = "active" | "trial" | "expired";

export interface DeviceBootstrapResponse {
  mac: string;
  name: string | null;
  accessStatus: DeviceAccessStatus;
  canPlay: boolean;
  licenseType: "12_months" | "unlimited" | null;
  licenseStatus: "inactive" | "active" | "expired";
  activatedAt: string | null;
  expiresAt: string | null;
  trialEndsAt: string;
  trialDaysRemaining: number;
  verificationRequired: boolean;
  parentalControlEnabled: boolean;
  portalUrl: string;
  supportWhatsapp: string;
  playlists: Array<{
    id: number;
    name: string;
    format: "m3u" | "xtream";
    source: "cinekin" | "external";
    m3uUrl: string | null;
    xtreamServerUrl: string | null;
    xtreamUsername: string | null;
    xtreamPassword: string | null;
  }>;
}

export function computeDeviceAccess(
  client: Pick<AppClient, "licenseType" | "expiresAt" | "createdAt">,
  now = new Date()
) {
  const status: "inactive" | "active" | "expired" =
    client.licenseType == null
      ? "inactive"
      : client.licenseType === "unlimited"
        ? "active"
        : client.expiresAt && client.expiresAt.getTime() > now.getTime()
          ? "active"
          : "expired";
  const createdMs = client.createdAt.getTime();
  const trialEndsAt = new Date(createdMs + APP_TRIAL_MS);
  const trialActive =
    client.licenseType == null && now.getTime() < trialEndsAt.getTime();
  const trialDaysRemaining = trialActive
    ? Math.max(1, Math.ceil((trialEndsAt.getTime() - now.getTime()) / DAY_MS))
    : 0;

  let accessStatus: DeviceAccessStatus;
  if (status === "active") {
    accessStatus = "active";
  } else if (trialActive) {
    accessStatus = "trial";
  } else {
    accessStatus = "expired";
  }

  return {
    licenseStatus: status,
    accessStatus,
    canPlay: accessStatus === "active" || accessStatus === "trial",
    trialEndsAt,
    trialDaysRemaining,
  };
}

async function parseJsonBody(c: Context): Promise<unknown | null> {
  try {
    return await c.req.json();
  } catch {
    return null;
  }
}

export function createAppBootstrapHandler() {
  return async (c: Context) => {
    c.header("Cache-Control", "no-store");

    const rawBody = await parseJsonBody(c);
    const parsed = bootstrapRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json(
        {
          error: parsed.error.issues[0]?.message ?? "Requête invalide.",
          code: "INVALID_REQUEST",
        },
        400
      );
    }

    const { mac, pin, claimCode } = parsed.data;
    const db = getDb();
    const now = new Date();

    let client = (
      await db
        .select()
        .from(appClients)
        .where(inArray(appClients.mac, macLookupVariants(mac)))
        .limit(1)
    ).at(0);

    if (!client) {
      try {
        const inserted = await db
          .insert(appClients)
          .values({
            mac,
            pinHash: hashSecret(pin),
            claimedAt: null,
            createdAt: now,
          })
          .returning();
        client = inserted[0];
        logEvent("info", "app_device_registered", { mac });
      } catch (error) {
        if (!isDuplicateKeyError(error)) throw error;
        client = (
          await db
            .select()
            .from(appClients)
            .where(inArray(appClients.mac, macLookupVariants(mac)))
            .limit(1)
        ).at(0);
        if (!client) {
          return c.json(
            {
              error: "Enregistrement concurrent détecté. Veuillez réessayer.",
              code: "CONFLICT",
            },
            409
          );
        }
      }
    } else if (!client.pinHash) {
      const claimExpired =
        !client.claimCodeExpiresAt ||
        client.claimCodeExpiresAt.getTime() <= now.getTime();
      if (
        !claimCode ||
        !client.claimCodeHash ||
        claimExpired ||
        !verifySecret(claimCode, client.claimCodeHash)
      ) {
        return c.json(
          {
            error:
              "Cet appareil a été pré-activé. Saisissez le code d'activation (CK-XXXXX-XXXXX) fourni par votre revendeur ou l'administrateur.",
            code: "CLAIM_CODE_REQUIRED",
          },
          401
        );
      }

      const claimed = await db
        .update(appClients)
        .set({
          pinHash: hashSecret(pin),
          claimCodeHash: null,
          claimCodeExpiresAt: null,
          claimedAt: now,
        })
        .where(
          and(
            eq(appClients.id, client.id),
            isNull(appClients.pinHash),
            eq(appClients.claimCodeHash, client.claimCodeHash)
          )
        )
        .returning();

      if (claimed.length > 0) {
        client = claimed[0];
        logEvent("info", "app_device_claimed", { mac });
      } else {
        const reloaded = (
          await db
            .select()
            .from(appClients)
            .where(eq(appClients.id, client.id))
            .limit(1)
        ).at(0);
        if (!reloaded?.pinHash || !verifySecret(pin, reloaded.pinHash)) {
          return c.json(
            {
              error: "Cet appareil vient d'être enregistré avec un autre PIN.",
              code: "CONFLICT",
            },
            409
          );
        }
        client = reloaded;
      }
    } else if (!verifySecret(pin, client.pinHash)) {
      return c.json(
        {
          error: "PIN incorrect pour cette adresse MAC.",
          code: "INVALID_PIN",
        },
        401
      );
    }

    const access = computeDeviceAccess(client, now);

    let devicePlaylists: DeviceBootstrapResponse["playlists"] = [];
    if (access.canPlay) {
      const rows = await db
        .select()
        .from(playlists)
        .where(eq(playlists.appClientId, client.id))
        .orderBy(desc(playlists.createdAt));

      devicePlaylists = rows.map(row => ({
        id: row.id,
        name: row.name,
        format: row.format,
        source: row.source,
        m3uUrl: row.m3uUrl,
        xtreamServerUrl: decryptSecret(row.xtreamServerUrl),
        xtreamUsername: decryptSecret(row.xtreamUsername),
        xtreamPassword: decryptSecret(row.xtreamPassword),
      }));
    }

    const baseUrl = (
      env.appBaseUrl || "https://cinekinpremium.live"
    ).replace(/\/+$/, "");

    const payload: DeviceBootstrapResponse = {
      mac: client.mac,
      name: client.name,
      accessStatus: access.accessStatus,
      canPlay: access.canPlay,
      licenseType: client.licenseType,
      licenseStatus: access.licenseStatus,
      activatedAt: client.activatedAt ? client.activatedAt.toISOString() : null,
      expiresAt: client.expiresAt ? client.expiresAt.toISOString() : null,
      trialEndsAt: access.trialEndsAt.toISOString(),
      trialDaysRemaining: access.trialDaysRemaining,
      verificationRequired: client.claimedAt == null,
      parentalControlEnabled: client.parentalControlPinHash != null,
      portalUrl: `${baseUrl}/client`,
      supportWhatsapp: "+243830240073",
      playlists: devicePlaylists,
    };

    return c.json(payload, 200);
  };
}

export function createAppParentalVerifyHandler() {
  return async (c: Context) => {
    c.header("Cache-Control", "no-store");

    const rawBody = await parseJsonBody(c);
    const parsed = parentalVerifySchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json(
        {
          error: parsed.error.issues[0]?.message ?? "Requête invalide.",
          code: "INVALID_REQUEST",
        },
        400
      );
    }

    const { mac, pin, parentalPin } = parsed.data;
    const db = getDb();
    const client = (
      await db
        .select()
        .from(appClients)
        .where(inArray(appClients.mac, macLookupVariants(mac)))
        .limit(1)
    ).at(0);

    if (!client?.pinHash || !verifySecret(pin, client.pinHash)) {
      return c.json(
        { error: "MAC ou PIN appareil invalide.", code: "UNAUTHORIZED" },
        401
      );
    }

    if (!client.parentalControlPinHash) {
      return c.json({ ok: true, enabled: false }, 200);
    }

    const ok = verifySecret(parentalPin, client.parentalControlPinHash);
    return c.json({ ok, enabled: true }, 200);
  };
}
