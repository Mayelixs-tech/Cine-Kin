import type { Context } from "hono";
import { eq } from "drizzle-orm";
import { payments } from "@db/schema";
import { getDb } from "../queries/connection";
import { env } from "./env";
import {
  verifyOptGatewayWebhookSignature,
  type OptGatewayClient,
} from "./optgateway";
import {
  applyPaymentTransition,
  matchesExpectedAmountAndCurrency,
  syncPaymentWithOptGateway,
} from "./payment-service";
import { errorSummary, logEvent } from "./observability";

interface OptGatewayWebhookEvent {
  id?: string;
  type?: string;
  data?: Record<string, unknown>;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Creates the Hono handler for OPTGateway webhooks
 * (`POST /api/payments/optgateway/webhook`).
 *
 * Security invariants (per official OPTGateway documentation):
 * 1. Read raw body before JSON parsing and verify `OPTGateway-Signature`
 *    (`t=...,v1=...`) via HMAC-SHA256 + constant-time compare + 5-min window.
 * 2. Verify reference + amount/currency (including `converted_from`) before
 *    activating any order.
 * 3. Idempotent against duplicate/retried events (up to 8 deliveries / 22h).
 */
export function createOptGatewayWebhookHandler(options?: {
  webhookSecret?: () => string;
  clientFactory?: () => OptGatewayClient;
}) {
  return async (c: Context) => {
    c.header("Cache-Control", "no-store");

    if (c.req.method === "GET") {
      return c.json({ ok: true });
    }

    const secret = options?.webhookSecret
      ? options.webhookSecret()
      : env.optgatewayWebhookSecret;

    if (!secret) {
      logEvent("error", "optgateway_webhook_secret_missing", {});
      return c.json(
        { ok: false, error: "Secret webhook OPTGateway non configuré." },
        503
      );
    }

    const rawBody = await c.req.text();
    const signatureHeader = c.req.header("OPTGateway-Signature");

    if (
      !verifyOptGatewayWebhookSignature(rawBody, signatureHeader, secret)
    ) {
      logEvent("warn", "optgateway_webhook_invalid_signature", {});
      return c.json({ ok: false, error: "Signature webhook invalide." }, 400);
    }

    let event: OptGatewayWebhookEvent;
    try {
      const parsed = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== "object") {
        throw new Error("Non-object payload");
      }
      event = parsed as OptGatewayWebhookEvent;
    } catch {
      logEvent("warn", "optgateway_webhook_invalid_json", {});
      return c.json({ ok: false, error: "Payload JSON invalide." }, 400);
    }

    const eventType = asString(event.type);
    const data =
      event.data && typeof event.data === "object" ? event.data : undefined;

    if (!eventType || !data) {
      return c.json({ ok: true, ignored: true });
    }

    const reference = asString(data.reference);
    const sessionId =
      asString(data.checkout_session_id) ||
      (eventType.startsWith("checkout.session.") ? asString(data.id) : "");

    if (!reference && !sessionId) {
      // e.g. dashboard "Envoyer un test" ping or payout events without order reference.
      logEvent("info", "optgateway_webhook_ignored", {
        eventId: event.id,
        eventType,
      });
      return c.json({ ok: true, ignored: true });
    }

    const db = getDb();
    let payment = reference
      ? (
          await db
            .select()
            .from(payments)
            .where(eq(payments.merchantTransactionId, reference))
            .limit(1)
        )[0]
      : undefined;

    if (!payment && sessionId) {
      payment = (
        await db
          .select()
          .from(payments)
          .where(eq(payments.providerTransactionId, sessionId))
          .limit(1)
      )[0];
    }

    if (!payment) {
      logEvent("info", "optgateway_webhook_unknown_payment", {
        eventId: event.id,
        eventType,
        reference: reference || undefined,
      });
      return c.json({ ok: true, ignored: true });
    }

    try {
      if (
        eventType === "checkout.session.completed" ||
        eventType === "payment.succeeded"
      ) {
        const convertedRaw =
          data.converted_from && typeof data.converted_from === "object"
            ? (data.converted_from as Record<string, unknown>)
            : null;
        const hasAmountInPayload =
          data.amount !== undefined &&
          data.amount !== null &&
          typeof data.currency === "string";

        if (
          hasAmountInPayload &&
          !matchesExpectedAmountAndCurrency(payment, {
            amount: data.amount as string | number,
            currency: data.currency as string,
            convertedFrom: convertedRaw
              ? {
                  amount: convertedRaw.amount as string | number | undefined,
                  currency: convertedRaw.currency as string | undefined,
                }
              : null,
          })
        ) {
          logEvent("warn", "optgateway_webhook_amount_mismatch", {
            eventId: event.id,
            merchantTransactionId: payment.merchantTransactionId,
            expectedAmount: payment.amount,
            expectedCurrency: payment.currency,
            observedAmount: data.amount,
            observedCurrency: data.currency,
          });
          return c.json({ ok: true, ignored: true });
        }

        const result = await applyPaymentTransition(payment, {
          nextStatus: "accepted",
          providerStatus: eventType,
          providerTransactionId: sessionId || payment.providerTransactionId,
          providerLabel: "optgateway",
        });

        return c.json({ ok: true, status: result.status });
      }

      if (
        eventType === "checkout.session.expired" ||
        eventType === "payment.expired"
      ) {
        const result = await applyPaymentTransition(payment, {
          nextStatus: "expired",
          providerStatus: eventType,
          providerLabel: "optgateway",
        });
        return c.json({ ok: true, status: result.status });
      }

      if (
        eventType === "checkout.session.cancelled" ||
        eventType === "payment.cancelled"
      ) {
        const result = await applyPaymentTransition(payment, {
          nextStatus: "cancelled",
          providerStatus: eventType,
          providerLabel: "optgateway",
        });
        return c.json({ ok: true, status: result.status });
      }

      if (eventType === "payment.failed" || eventType === "payment.refunded") {
        const result = await applyPaymentTransition(payment, {
          nextStatus: "refused",
          providerStatus: eventType,
          providerLabel: "optgateway",
        });
        return c.json({ ok: true, status: result.status });
      }

      if (eventType === "payment.review_required") {
        logEvent("info", "optgateway_payment_under_review", {
          eventId: event.id,
          merchantTransactionId: payment.merchantTransactionId,
        });
        return c.json({ ok: true, status: payment.status });
      }

      // Unknown or informational event: sync session if possible, always ACK 200.
      if (options?.clientFactory && payment.providerTransactionId) {
        await syncPaymentWithOptGateway(payment, options.clientFactory());
      }
      return c.json({ ok: true, ignored: true });
    } catch (error) {
      logEvent("error", "optgateway_webhook_processing_failed", {
        eventId: event.id,
        eventType,
        merchantTransactionId: payment.merchantTransactionId,
        ...errorSummary(error),
      });
      return c.json({ ok: false, error: "Erreur de traitement webhook." }, 500);
    }
  };
}
