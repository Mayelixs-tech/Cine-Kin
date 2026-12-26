import { randomBytes } from "node:crypto";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createRouter, adminQuery } from "./middleware";
import { getDb } from "./queries/connection";
import {
  orders,
  customers,
  appClients,
  resellers,
  activations,
  resellerCreditLedger,
  payments,
  newsletterSubscribers,
} from "@db/schema";
import type { Reseller } from "@db/schema";
import { eq, desc, count, inArray, sql } from "drizzle-orm";
import { hashSecret } from "./lib/crypto";
import {
  licenseTypeSchema,
  computeExpiry,
  computeRenewalExpiry,
  macAddressSchema,
  macLookupVariants,
  autoEmail,
  licenseStatus,
} from "./lib/app-license";
import { createClaimCredential } from "./lib/claim-code";
import { isDuplicateKeyError } from "./lib/db-errors";

const paginationSchema = z
  .object({
    limit: z.number().int().min(1).max(500).default(200),
    offset: z.number().int().min(0).default(0),
  })
  .optional();

function ledgerActorUserId(userId: number): number | null {
  // Synthetic password-admin identity carries id = 0 (no row in `users`).
  return userId > 0 ? userId : null;
}

// Public reseller shape for admin responses — never leaks passwordHash.
function resellerAdminView(r: Reseller) {
  return {
    id: r.id,
    name: r.name,
    contact: r.contact,
    username: r.username,
    credits: r.credits,
    createdAt: r.createdAt,
  };
}

// Generate a cryptographically random activation code: CINE + 6 alphanumeric chars
const ACTIVATION_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function generateActivationCode(): string {
  const bytes = randomBytes(6);
  let code = "CINE";
  for (let i = 0; i < 6; i++) {
    code += ACTIVATION_CODE_CHARS[bytes[i] & 31];
  }
  return code;
}

export const adminRouter = createRouter({
  // Orders
  orderList: adminQuery.input(paginationSchema).query(async ({ input }) => {
    return getDb().query.orders.findMany({
      orderBy: [desc(orders.createdAt)],
      limit: input?.limit ?? 200,
      offset: input?.offset ?? 0,
    });
  }),

  orderCreate: adminQuery
    .input(
      z.object({
        customerName: z.string().min(1),
        customerEmail: z.string().email(),
        customerPhone: z.string().min(1),
        planId: z.string(),
        planName: z.string(),
        planType: z.enum(["client", "reseller"]),
        price: z.string(),
        device: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const activationCode = generateActivationCode();
      const result = await getDb()
        .insert(orders)
        .values({
          ...input,
          device: input.device || null,
          status: "pending",
          activationCode,
        })
        .returning({ id: orders.id });
      return { id: result[0].id, activationCode };
    }),

  orderUpdateStatus: adminQuery
    .input(
      z.object({
        id: z.number().int().positive(),
        status: z.enum(["pending", "active", "expired", "cancelled"]),
      })
    )
    .mutation(async ({ input }) => {
      const updated = await getDb()
        .update(orders)
        .set({ status: input.status })
        .where(eq(orders.id, input.id))
        .returning({ id: orders.id });
      if (updated.length < 1) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Commande introuvable.",
        });
      }
      return { success: true };
    }),

  orderDelete: adminQuery
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input }) => {
      const deleted = await getDb()
        .delete(orders)
        .where(eq(orders.id, input.id))
        .returning({ id: orders.id });
      if (deleted.length < 1) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Commande introuvable.",
        });
      }
      return { success: true };
    }),

  orderStats: adminQuery.query(async () => {
    const db = getDb();
    const allOrders = await db.select({ count: count() }).from(orders);
    const pendingOrders = await db
      .select({ count: count() })
      .from(orders)
      .where(eq(orders.status, "pending"));
    const activeOrders = await db
      .select({ count: count() })
      .from(orders)
      .where(eq(orders.status, "active"));
    return {
      total: allOrders[0].count,
      pending: pendingOrders[0].count,
      active: activeOrders[0].count,
    };
  }),

  // Customers
  customerList: adminQuery.input(paginationSchema).query(async ({ input }) => {
    return getDb().query.customers.findMany({
      orderBy: [desc(customers.createdAt)],
      limit: input?.limit ?? 200,
      offset: input?.offset ?? 0,
    });
  }),

  customerCreate: adminQuery
    .input(
      z.object({
        name: z.string().min(1),
        email: z.string().email(),
        phone: z.string().min(1),
        device: z.string().optional(),
        planId: z.string(),
        planName: z.string(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const result = await getDb()
        .insert(customers)
        .values({
          ...input,
          device: input.device || null,
          notes: input.notes || null,
          status: "active",
        })
        .returning({ id: customers.id });
      return result[0];
    }),

  customerUpdateStatus: adminQuery
    .input(
      z.object({
        id: z.number().int().positive(),
        status: z.enum(["active", "expired", "suspended"]),
      })
    )
    .mutation(async ({ input }) => {
      const updated = await getDb()
        .update(customers)
        .set({ status: input.status })
        .where(eq(customers.id, input.id))
        .returning({ id: customers.id });
      if (updated.length < 1) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Client introuvable.",
        });
      }
      return { success: true };
    }),

  customerDelete: adminQuery
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input }) => {
      const deleted = await getDb()
        .delete(customers)
        .where(eq(customers.id, input.id))
        .returning({ id: customers.id });
      if (deleted.length < 1) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Client introuvable.",
        });
      }
      return { success: true };
    }),

  customerStats: adminQuery.query(async () => {
    const db = getDb();
    const allCustomers = await db.select({ count: count() }).from(customers);
    const activeCustomers = await db
      .select({ count: count() })
      .from(customers)
      .where(eq(customers.status, "active"));
    return {
      total: allCustomers[0].count,
      active: activeCustomers[0].count,
    };
  }),

  // -------------------------------------------------------------------------
  // Application licence — admin procedures (free, no credit deduction).
  // -------------------------------------------------------------------------

  appClientList: adminQuery
    .input(paginationSchema)
    .query(async ({ input }) => {
      // Explicit public projection: hashes and future secret columns must never
      // leave the server simply because they were added to the DB row type.
      const rows = await getDb()
        .select({
          id: appClients.id,
          mac: appClients.mac,
          name: appClients.name,
          email: appClients.email,
          licenseType: appClients.licenseType,
          activatedByType: appClients.activatedByType,
          activatedByResellerId: appClients.activatedByResellerId,
          activatedAt: appClients.activatedAt,
          expiresAt: appClients.expiresAt,
          createdAt: appClients.createdAt,
          pinHash: appClients.pinHash,
          claimedAt: appClients.claimedAt,
          claimCodeExpiresAt: appClients.claimCodeExpiresAt,
        })
        .from(appClients)
        .orderBy(desc(appClients.createdAt))
        .limit(input?.limit ?? 200)
        .offset(input?.offset ?? 0);
      return rows.map(({ pinHash, ...row }) => ({
        ...row,
        isRegistered: pinHash != null && row.claimedAt != null,
        claimCodePending:
          row.claimedAt == null &&
          row.claimCodeExpiresAt != null &&
          row.claimCodeExpiresAt.getTime() > Date.now(),
      }));
    }),

  appClientActivate: adminQuery
    .input(
      z.object({
        mac: macAddressSchema,
        name: z.string().trim().min(1).max(255).optional(),
        email: z.string().email().optional(),
        licenseType: licenseTypeSchema,
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const mac = input.mac;
      const now = new Date();
      const expiresAt = computeExpiry(input.licenseType, now);
      const email = input.email?.trim() || autoEmail(input.name, mac);

      const existing = (
        await db
          .select()
          .from(appClients)
          .where(inArray(appClients.mac, macLookupVariants(mac)))
          .limit(1)
      ).at(0);

      if (existing && licenseStatus(existing) === "active") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            "Cette MAC a déjà une licence active. Utilisez appClientRenew pour la renouveler.",
        });
      }

      const claim = existing?.claimedAt ? null : createClaimCredential(now);
      let appClientId: number;
      try {
        if (!existing) {
          const ins = await db
            .insert(appClients)
            .values({
              mac,
              name: input.name ?? null,
              email,
              licenseType: input.licenseType,
              activatedByType: "admin",
              activatedAt: now,
              expiresAt,
              claimCodeHash: claim?.claimCodeHash ?? null,
              claimCodeExpiresAt: claim?.claimCodeExpiresAt ?? null,
            })
            .returning({ id: appClients.id });
          appClientId = ins[0].id;
        } else {
          appClientId = existing.id;
          await db
            .update(appClients)
            .set({
              name: input.name ?? existing.name,
              email: existing.email ?? email,
              licenseType: input.licenseType,
              activatedByType: "admin",
              activatedByResellerId: null,
              activatedAt: now,
              expiresAt,
              ...(claim
                ? {
                    pinHash: null,
                    claimedAt: null,
                    claimCodeHash: claim.claimCodeHash,
                    claimCodeExpiresAt: claim.claimCodeExpiresAt,
                  }
                : {}),
            })
            .where(eq(appClients.id, existing.id));
        }

        await db.insert(activations).values({
          appClientId,
          mac,
          licenseType: input.licenseType,
          creditsCharged: 0,
          activatedByType: "admin",
        });
      } catch (error: unknown) {
        if (isDuplicateKeyError(error)) {
          throw new TRPCError({
            code: "CONFLICT",
            message:
              "Une fiche existe déjà avec cette MAC ou cette adresse e-mail.",
          });
        }
        throw error;
      }

      return {
        success: true,
        appClientId,
        licenseType: input.licenseType,
        claimCode: claim?.claimCode ?? null,
        claimCodeExpiresAt: claim?.claimCodeExpiresAt ?? null,
      };
    }),

  appClientRenew: adminQuery
    .input(
      z.object({
        appClientId: z.number().int().positive(),
        licenseType: licenseTypeSchema,
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const now = new Date();
      const client = (
        await db
          .select()
          .from(appClients)
          .where(eq(appClients.id, input.appClientId))
          .limit(1)
      ).at(0);
      if (!client) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Client introuvable.",
        });
      }
      if (
        client.licenseType === "unlimited" &&
        licenseStatus(client) === "active"
      ) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            "Cette licence est déjà illimitée et ne doit pas être renouvelée.",
        });
      }

      const expiresAt = computeRenewalExpiry(
        input.licenseType,
        now,
        client.expiresAt
      );
      const claim = client.claimedAt ? null : createClaimCredential(now);
      await db
        .update(appClients)
        .set({
          licenseType: input.licenseType,
          activatedByType: "admin",
          activatedByResellerId: null,
          activatedAt: now,
          expiresAt,
          ...(claim
            ? {
                pinHash: null,
                claimedAt: null,
                claimCodeHash: claim.claimCodeHash,
                claimCodeExpiresAt: claim.claimCodeExpiresAt,
              }
            : {}),
        })
        .where(eq(appClients.id, client.id));

      await db.insert(activations).values({
        appClientId: client.id,
        mac: client.mac,
        licenseType: input.licenseType,
        creditsCharged: 0,
        activatedByType: "admin",
      });

      return {
        success: true,
        appClientId: client.id,
        licenseType: input.licenseType,
        expiresAt,
        claimCode: claim?.claimCode ?? null,
        claimCodeExpiresAt: claim?.claimCodeExpiresAt ?? null,
      };
    }),

  appClientIssueClaimCode: adminQuery
    .input(z.object({ appClientId: z.number().int().positive() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const now = new Date();
      const claim = createClaimCredential(now);
      const client = (
        await db
          .select()
          .from(appClients)
          .where(eq(appClients.id, input.appClientId))
          .limit(1)
      ).at(0);
      if (!client) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Client introuvable.",
        });
      }
      if (client.pinHash && client.claimedAt) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Cet appareil est déjà enregistré avec son PIN.",
        });
      }
      await db
        .update(appClients)
        .set({
          pinHash: null,
          claimedAt: null,
          claimCodeHash: claim.claimCodeHash,
          claimCodeExpiresAt: claim.claimCodeExpiresAt,
        })
        .where(eq(appClients.id, client.id));

      return {
        appClientId: input.appClientId,
        claimCode: claim.claimCode,
        claimCodeExpiresAt: claim.claimCodeExpiresAt,
      };
    }),

  // Resellers ---------------------------------------------------------------

  resellerList: adminQuery
    .input(paginationSchema)
    .query(async ({ input }) => {
      const rows = await getDb()
        .select()
        .from(resellers)
        .orderBy(desc(resellers.createdAt))
        .limit(input?.limit ?? 200)
        .offset(input?.offset ?? 0);
      return rows.map(resellerAdminView);
    }),

  resellerCreate: adminQuery
    .input(
      z.object({
        name: z.string().trim().min(1).max(255),
        contact: z.string().trim().max(255).optional(),
        username: z.string().trim().min(3).max(100),
        password: z.string().min(8).max(255),
        initialCredits: z.number().int().min(0).default(0),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      let resellerId: number;
      try {
        const result = await db
          .insert(resellers)
          .values({
            name: input.name,
            contact: input.contact ?? null,
            username: input.username,
            passwordHash: hashSecret(input.password),
            credits: input.initialCredits,
          })
          .returning({ id: resellers.id });
        resellerId = result[0].id;
      } catch (error: unknown) {
        if (isDuplicateKeyError(error)) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Cet identifiant revendeur est déjà utilisé.",
          });
        }
        throw error;
      }

      await db.insert(resellerCreditLedger).values({
        resellerId,
        delta: input.initialCredits,
        balanceAfter: input.initialCredits,
        entryType: "initial_grant",
        actorType: "admin",
        actorUserId: ledgerActorUserId(ctx.user.id),
        reason: "Solde initial à la création du revendeur",
      });

      return { id: resellerId, username: input.username };
    }),

  resellerAddCredits: adminQuery
    .input(
      z.object({
        resellerId: z.number().int().positive(),
        amount: z.number().int().positive(),
        reason: z.string().trim().min(3).max(255),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const updated = (
        await db
          .update(resellers)
          .set({ credits: sql`${resellers.credits} + ${input.amount}` })
          .where(eq(resellers.id, input.resellerId))
          .returning({ credits: resellers.credits })
      ).at(0);

      if (!updated) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Revendeur introuvable.",
        });
      }

      await db.insert(resellerCreditLedger).values({
        resellerId: input.resellerId,
        delta: input.amount,
        balanceAfter: updated.credits,
        entryType: "admin_grant",
        actorType: "admin",
        actorUserId: ledgerActorUserId(ctx.user.id),
        reason: input.reason,
      });

      return { success: true, credits: updated.credits };
    }),

  resellerCreditHistory: adminQuery
    .input(
      z.object({
        resellerId: z.number().int().positive(),
        limit: z.number().int().min(1).max(500).default(200),
      })
    )
    .query(async ({ input }) => {
      return getDb()
        .select()
        .from(resellerCreditLedger)
        .where(eq(resellerCreditLedger.resellerId, input.resellerId))
        .orderBy(desc(resellerCreditLedger.createdAt))
        .limit(input.limit);
    }),

  resellerActivationHistory: adminQuery
    .input(z.object({ resellerId: z.number().int().positive() }))
    .query(async ({ input }) => {
      return getDb()
        .select()
        .from(activations)
        .where(eq(activations.activatedByResellerId, input.resellerId))
        .orderBy(desc(activations.createdAt));
    }),

  // Global feed of recent activations (admin + reseller), most recent first.
  activationList: adminQuery
    .input(
      z
        .object({ limit: z.number().int().min(1).max(500).default(100) })
        .optional()
    )
    .query(async ({ input }) => {
      return getDb()
        .select()
        .from(activations)
        .orderBy(desc(activations.createdAt))
        .limit(input?.limit ?? 100);
    }),

  // OPTGateway online payments enriched with order details.
  paymentList: adminQuery.input(paginationSchema).query(async ({ input }) => {
    const db = getDb();
    const rows = await db
      .select({
        id: payments.id,
        orderId: payments.orderId,
        provider: payments.provider,
        merchantTransactionId: payments.merchantTransactionId,
        providerTransactionId: payments.providerTransactionId,
        amount: payments.amount,
        currency: payments.currency,
        status: payments.status,
        providerStatus: payments.providerStatus,
        paidAt: payments.paidAt,
        createdAt: payments.createdAt,
        customerName: orders.customerName,
        customerEmail: orders.customerEmail,
        customerPhone: orders.customerPhone,
        planName: orders.planName,
        planType: orders.planType,
      })
      .from(payments)
      .leftJoin(orders, eq(payments.orderId, orders.id))
      .orderBy(desc(payments.createdAt))
      .limit(input?.limit ?? 200)
      .offset(input?.offset ?? 0);
    return rows;
  }),

  // Newsletter subscribers stored in D1.
  newsletterList: adminQuery.input(paginationSchema).query(async ({ input }) => {
    return getDb()
      .select({
        id: newsletterSubscribers.id,
        email: newsletterSubscribers.email,
        createdAt: newsletterSubscribers.createdAt,
      })
      .from(newsletterSubscribers)
      .orderBy(desc(newsletterSubscribers.createdAt))
      .limit(input?.limit ?? 500)
      .offset(input?.offset ?? 0);
  }),

  newsletterDelete: adminQuery
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input }) => {
      const deleted = await getDb()
        .delete(newsletterSubscribers)
        .where(eq(newsletterSubscribers.id, input.id))
        .returning({ id: newsletterSubscribers.id });
      if (deleted.length < 1) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Abonné introuvable.",
        });
      }
      return { success: true };
    }),
});
