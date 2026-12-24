import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { findPayablePlan, resolveCheckoutCharge } from "@contracts/plans";
import { orders, payments } from "@db/schema";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { env, getCinetPayMode, isCinetPayConfigured } from "./lib/env";
import {
  CinetPayError,
  generateMerchantTransactionId,
  type CinetPayClient,
} from "./lib/cinetpay";
import {
  getDefaultCinetPayClient,
  syncPaymentWithCinetPay,
} from "./lib/payment-service";
import { errorSummary, logEvent } from "./lib/observability";

export function normalizePhoneE164(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s().-]+/g, "");
  if (!cleaned) return null;

  let candidate = cleaned;
  if (candidate.startsWith("00")) {
    candidate = `+${candidate.slice(2)}`;
  } else if (/^0\d{9}$/.test(candidate)) {
    // Format local RDC (ex: 0830240073 -> +243830240073)
    candidate = `+243${candidate.slice(1)}`;
  } else if (/^243\d{9}$/.test(candidate)) {
    candidate = `+${candidate}`;
  }

  return /^\+[1-9]\d{7,14}$/.test(candidate) ? candidate : null;
}

const initiatePaymentSchema = z.object({
  planType: z.enum(["client", "reseller"]),
  planId: z.string().trim().min(1).max(64),
  firstName: z
    .string()
    .trim()
    .min(2, "Le prénom doit contenir au moins 2 caractères.")
    .max(80, "Le prénom est trop long."),
  lastName: z
    .string()
    .trim()
    .min(2, "Le nom doit contenir au moins 2 caractères.")
    .max(80, "Le nom est trop long."),
  email: z
    .string()
    .trim()
    .email("Adresse e-mail invalide.")
    .max(254, "Adresse e-mail trop longue.")
    .transform(value => value.toLowerCase()),
  phone: z
    .string()
    .trim()
    .min(8, "Numéro de téléphone invalide (ex : +243830240073).")
    .max(32, "Numéro de téléphone trop long."),
  device: z.string().trim().max(80).optional(),
});

const paymentStatusSchema = z.object({
  tx: z
    .string()
    .trim()
    .regex(/^CKP[A-F0-9]{21}$/, "Référence de transaction invalide."),
});

export function createPaymentsRouter(clientFactory?: () => CinetPayClient) {
  return createRouter({
    config: publicQuery.query(() => {
      const enabled = isCinetPayConfigured();
      return {
        enabled,
        mode: getCinetPayMode(),
        currency: env.cinetpayCurrency,
        usdToCdfRate: env.cinetpayUsdToCdfRate,
        viaRelay: Boolean(env.cinetpayRelayUrl && env.cinetpayRelaySecret),
      };
    }),

    initiate: publicQuery
      .input(initiatePaymentSchema)
      .mutation(async ({ input }) => {
        const plan = findPayablePlan(input.planType, input.planId);
        if (!plan) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message:
              "Cette formule n'est pas éligible au paiement en ligne. Utilisez WhatsApp pour l'essai gratuit.",
          });
        }

        const normalizedPhone = normalizePhoneE164(input.phone);
        if (!normalizedPhone) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message:
              "Numéro de téléphone invalide. Indiquez l'indicatif pays (ex : +243830240073).",
          });
        }

        if (!clientFactory && !isCinetPayConfigured()) {
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message:
              "Le paiement en ligne est en cours d'activation. Vous pouvez finaliser votre commande sur WhatsApp.",
          });
        }

        const db = getDb();
        const now = new Date();
        const customerFullName = `${input.firstName} ${input.lastName}`.trim();
        const charge = resolveCheckoutCharge(plan, {
          currency: env.cinetpayCurrency === "CDF" ? "CDF" : "USD",
          usdToCdfRate: env.cinetpayUsdToCdfRate,
        });
        if (charge.exceedsCinetPayMax) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message:
              "Ce pack dépasse le plafond unitaire du paiement en ligne. Finalisez votre commande directement sur WhatsApp.",
          });
        }
        const currency = charge.currency;
        const amount = charge.amount;
        const merchantTransactionId = generateMerchantTransactionId();

        // 1. Create pending order + initiated payment in D1 before calling gateway.
        const [createdOrder] = await db
          .insert(orders)
          .values({
            customerName: customerFullName,
            customerEmail: input.email,
            customerPhone: normalizedPhone,
            planId: plan.id,
            planName: plan.name,
            planType: plan.type,
            price: plan.priceLabel,
            device: input.device || null,
            status: "pending",
            createdAt: now,
            updatedAt: now,
          })
          .returning({ id: orders.id });

        if (!createdOrder) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Impossible d'enregistrer la commande.",
          });
        }

        const [createdPayment] = await db
          .insert(payments)
          .values({
            orderId: createdOrder.id,
            provider: "cinetpay",
            merchantTransactionId,
            amount,
            currency,
            status: "initiated",
            createdAt: now,
            updatedAt: now,
          })
          .returning({ id: payments.id });

        if (!createdPayment) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Impossible d'initialiser la transaction.",
          });
        }

        const baseUrl = (
          env.appBaseUrl || "https://cinekinpremium.live"
        ).replace(/\/+$/, "");
        const successUrl = `${baseUrl}/merci?tx=${merchantTransactionId}`;
        const failedUrl = `${baseUrl}/merci?tx=${merchantTransactionId}&f=1`;
        const notifyUrl = `${baseUrl}/api/payments/cinetpay/notify`;

        // 2. Call CinetPay API Direct v1 (POST /v1/payment).
        try {
          const client = clientFactory
            ? clientFactory()
            : getDefaultCinetPayClient();

          const initialized = await client.initializePayment({
            currency,
            merchantTransactionId,
            amount,
            lang: "fr",
            designation: plan.designation,
            clientEmail: input.email,
            clientFirstName: input.firstName,
            clientLastName: input.lastName,
            clientPhoneNumber: normalizedPhone,
            successUrl,
            failedUrl,
            notifyUrl,
          });

          await db
            .update(payments)
            .set({
              providerTransactionId: initialized.transactionId || null,
              paymentToken: initialized.paymentToken || null,
              notifyToken: initialized.notifyToken || null,
              paymentUrl: initialized.paymentUrl,
              status: "pending",
              providerStatus: initialized.status,
              providerCode: initialized.code,
              updatedAt: new Date(),
            })
            .where(eq(payments.id, createdPayment.id));

          logEvent("info", "cinetpay_payment_initiated", {
            merchantTransactionId,
            orderId: createdOrder.id,
            planId: plan.id,
            planType: plan.type,
            amount,
            currency,
            mode: getCinetPayMode(),
          });

          return {
            merchantTransactionId,
            paymentUrl: initialized.paymentUrl,
            amount,
            currency,
            mode: getCinetPayMode(),
          };
        } catch (error) {
          const failedAt = new Date();
          await db
            .update(payments)
            .set({
              status: "cancelled",
              providerStatus:
                error instanceof CinetPayError
                  ? error.apiStatus ?? "INIT_ERROR"
                  : "INIT_ERROR",
              providerCode:
                error instanceof CinetPayError ? error.apiCode ?? null : null,
              updatedAt: failedAt,
            })
            .where(eq(payments.id, createdPayment.id));

          await db
            .update(orders)
            .set({ status: "cancelled", updatedAt: failedAt })
            .where(eq(orders.id, createdOrder.id));

          logEvent("error", "cinetpay_init_failed", {
            merchantTransactionId,
            orderId: createdOrder.id,
            apiCode: error instanceof CinetPayError ? error.apiCode : undefined,
            apiStatus:
              error instanceof CinetPayError ? error.apiStatus : undefined,
            ...errorSummary(error),
          });

          throw new TRPCError({
            code: "BAD_GATEWAY",
            message:
              error instanceof CinetPayError
                ? `Passerelle de paiement indisponible : ${error.message}`
                : "Impossible de démarrer le paiement en ligne. Réessayez ou passez par WhatsApp.",
          });
        }
      }),

    status: publicQuery.input(paymentStatusSchema).query(async ({ input }) => {
      const db = getDb();
      const [payment] = await db
        .select()
        .from(payments)
        .where(eq(payments.merchantTransactionId, input.tx))
        .limit(1);

      if (!payment) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Transaction introuvable.",
        });
      }

      const [order] = await db
        .select({
          planId: orders.planId,
          planName: orders.planName,
          planType: orders.planType,
          price: orders.price,
          customerName: orders.customerName,
          status: orders.status,
        })
        .from(orders)
        .where(eq(orders.id, payment.orderId))
        .limit(1);

      let currentStatus = payment.status;
      let paidAt = payment.paidAt;

      // Refresh live status from CinetPay while still non-final so the return
      // page updates immediately even if the webhook hasn't arrived yet.
      if (
        (currentStatus === "initiated" || currentStatus === "pending") &&
        (clientFactory || isCinetPayConfigured())
      ) {
        try {
          const synced = await syncPaymentWithCinetPay(
            payment,
            clientFactory ? clientFactory() : undefined
          );
          currentStatus = synced.status;
          paidAt = synced.paidAt;
        } catch (error) {
          logEvent("warn", "cinetpay_status_poll_failed", {
            merchantTransactionId: payment.merchantTransactionId,
            ...errorSummary(error),
          });
        }
      }

      // Return sanitized receipt only — never leak notifyToken, email, or phone.
      const customerFirstName =
        order?.customerName.trim().split(/\s+/)[0] || "";

      return {
        transactionId: payment.merchantTransactionId,
        status: currentStatus,
        amount: payment.amount,
        currency: payment.currency,
        planId: order?.planId ?? "",
        planName: order?.planName ?? "",
        planType: order?.planType ?? "client",
        priceLabel: order?.price ?? `${payment.amount} $`,
        customerFirstName,
        paidAt: paidAt ? paidAt.toISOString() : null,
        mode: getCinetPayMode(),
      };
    }),
  });
}

export const paymentsRouter = createPaymentsRouter();
