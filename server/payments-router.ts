import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { findPayablePlan, resolveCheckoutCharge } from "@contracts/plans";
import { orders, payments } from "@db/schema";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import {
  env,
  getActivePaymentMode,
  getActivePaymentProvider,
  isOptGatewayConfigured,
} from "./lib/env";
import {
  OptGatewayError,
  generateMerchantTransactionId,
  type OptGatewayClient,
} from "./lib/optgateway";
import {
  getDefaultOptGatewayClient,
  syncPaymentWithOptGateway,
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

export function toPublicPaymentErrorMessage(error: unknown): string {
  if (error instanceof OptGatewayError) {
    switch (error.apiCode) {
      case "payment_max_exceeded":
      case "amount_above_maximum":
        return "Ce montant dépasse le plafond actuel du paiement en ligne. Cliquez sur « Ou commander sur WhatsApp » ci-dessous pour finaliser votre commande immédiatement.";
      case "monthly_volume_exceeded":
        return "Le paiement en ligne est momentanément indisponible pour ce montant. Finalisez votre commande directement sur WhatsApp.";
      case "amount_below_minimum":
        return "Ce montant est inférieur au minimum du paiement en ligne. Finalisez votre commande sur WhatsApp.";
      case "method_not_available":
      case "method_paused":
      case "operator_paused":
        return "Le moyen de paiement est momentanément indisponible. Réessayez dans quelques instants ou commandez sur WhatsApp.";
      default:
        return "Le paiement en ligne est momentanément indisponible. Réessayez dans quelques instants ou commandez directement sur WhatsApp.";
    }
  }
  return "Impossible de démarrer le paiement en ligne. Réessayez ou passez par WhatsApp.";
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

export interface PaymentsRouterFactories {
  optgatewayClientFactory?: () => OptGatewayClient;
}

export function createPaymentsRouter(factories: PaymentsRouterFactories = {}) {
  function isEnabled(): boolean {
    return Boolean(factories.optgatewayClientFactory || isOptGatewayConfigured());
  }

  return createRouter({
    config: publicQuery.query(() => {
      const enabled = isEnabled();
      const provider = enabled ? "optgateway" : getActivePaymentProvider();
      const mode = factories.optgatewayClientFactory
        ? factories.optgatewayClientFactory().mode
        : getActivePaymentMode();

      return {
        enabled,
        provider,
        mode,
        currency: env.optgatewayCurrency,
        usdToCdfRate: env.usdToCdfRate,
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

        if (!isEnabled()) {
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
          currency: env.optgatewayCurrency,
          usdToCdfRate: env.usdToCdfRate,
        });
        if (charge.exceedsMaxAmount) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message:
              "Ce pack dépasse le plafond unitaire du paiement en ligne. Finalisez votre commande directement sur WhatsApp.",
          });
        }
        const currency = charge.currency;
        const amount = charge.amount;
        const merchantTransactionId = generateMerchantTransactionId();

        // 1. Create pending order + initiated payment in D1 before calling OPTGateway.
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
            provider: "optgateway",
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

        // 2. Create OPTGateway hosted checkout session (`POST /v1/checkout/sessions`).
        try {
          const optClient = factories.optgatewayClientFactory
            ? factories.optgatewayClientFactory()
            : getDefaultOptGatewayClient();

          const session = await optClient.createCheckoutSession({
            amount,
            currency,
            reference: merchantTransactionId,
            description: plan.designation,
            returnUrl: successUrl,
            cancelUrl: failedUrl,
            metadata: {
              orderId: createdOrder.id,
              planId: plan.id,
              planType: plan.type,
              customerName: customerFullName,
              customerEmail: input.email,
            },
          });

          await db
            .update(payments)
            .set({
              providerTransactionId: session.id,
              paymentUrl: session.url,
              status: "pending",
              providerStatus: session.status,
              updatedAt: new Date(),
            })
            .where(eq(payments.id, createdPayment.id));

          logEvent("info", "optgateway_payment_initiated", {
            merchantTransactionId,
            sessionId: session.id,
            orderId: createdOrder.id,
            planId: plan.id,
            planType: plan.type,
            amount,
            currency,
            mode: optClient.mode,
            sessionMethods: session.methods,
          });

          return {
            merchantTransactionId,
            paymentUrl: session.url,
            amount,
            currency,
            mode: optClient.mode,
            provider: "optgateway" as const,
          };
        } catch (error) {
          const failedAt = new Date();
          await db
            .update(payments)
            .set({
              status: "cancelled",
              providerStatus:
                error instanceof OptGatewayError
                  ? error.apiCode ?? "INIT_ERROR"
                  : "INIT_ERROR",
              updatedAt: failedAt,
            })
            .where(eq(payments.id, createdPayment.id));

          await db
            .update(orders)
            .set({ status: "cancelled", updatedAt: failedAt })
            .where(eq(orders.id, createdOrder.id));

          logEvent("error", "optgateway_init_failed", {
            merchantTransactionId,
            orderId: createdOrder.id,
            apiCode:
              error instanceof OptGatewayError ? error.apiCode : undefined,
            ...errorSummary(error),
          });

          throw new TRPCError({
            code: "BAD_GATEWAY",
            message: toPublicPaymentErrorMessage(error),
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

      // Refresh live status from OPTGateway while still non-final so the return
      // page updates immediately even before webhook arrival.
      if (
        (currentStatus === "initiated" || currentStatus === "pending") &&
        payment.provider === "optgateway" &&
        isEnabled()
      ) {
        try {
          const synced = await syncPaymentWithOptGateway(
            payment,
            factories.optgatewayClientFactory
              ? factories.optgatewayClientFactory()
              : undefined
          );
          currentStatus = synced.status;
          paidAt = synced.paidAt;
        } catch (error) {
          logEvent("warn", "optgateway_status_poll_failed", {
            merchantTransactionId: payment.merchantTransactionId,
            ...errorSummary(error),
          });
        }
      }

      // Return sanitized receipt only — never leak secrets, email, or phone.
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
        mode: getActivePaymentMode(),
        provider: payment.provider,
      };
    }),
  });
}

export const paymentsRouter = createPaymentsRouter();
