import type { Context } from "hono";
import { eq } from "drizzle-orm";
import { payments } from "@db/schema";
import { getDb } from "../queries/connection";
import {
  parseCinetPayWebhook,
  verifyNotifyToken,
  type CinetPayClient,
} from "./cinetpay";
import { syncPaymentWithCinetPay } from "./payment-service";
import { errorSummary, logEvent } from "./observability";

/**
 * Creates the Hono handler for CinetPay API Direct v1 webhooks
 * (`GET` & `POST /api/payments/cinetpay/notify`).
 *
 * Security invariants (per official CinetPay v1 spec):
 * 1. Always verify `notify_token` against the per-transaction token stored at
 *    initialization using constant-time comparison.
 * 2. Never trust any status field sent inside the webhook body.
 * 3. Always query CinetPay (`GET /v1/payment/{merchant_transaction_id}`) to
 *    retrieve canonical status before transitioning D1 records.
 * 4. Idempotent against duplicate/replayed notifications.
 */
export function createCinetPayWebhookHandler(
  clientFactory?: () => CinetPayClient
) {
  return async (c: Context) => {
    c.header("Cache-Control", "no-store");

    // CinetPay pings notify_url with GET to check availability.
    if (c.req.method === "GET") {
      return c.json({ ok: true });
    }

    let rawBody: unknown;
    try {
      rawBody = await c.req.json();
    } catch {
      logEvent("warn", "cinetpay_webhook_invalid_json", {});
      return c.json({ ok: false, error: "Payload JSON invalide." }, 400);
    }

    const payload = parseCinetPayWebhook(rawBody);
    if (!payload) {
      logEvent("warn", "cinetpay_webhook_missing_fields", {});
      return c.json({ ok: false, error: "Champs webhook manquants." }, 400);
    }

    const db = getDb();
    let payment = payload.merchantTransactionId
      ? (
          await db
            .select()
            .from(payments)
            .where(
              eq(payments.merchantTransactionId, payload.merchantTransactionId)
            )
            .limit(1)
        )[0]
      : undefined;

    if (!payment && payload.transactionId) {
      payment = (
        await db
          .select()
          .from(payments)
          .where(eq(payments.providerTransactionId, payload.transactionId))
          .limit(1)
      )[0];
    }

    if (!payment || !verifyNotifyToken(payment.notifyToken, payload.notifyToken)) {
      logEvent("warn", "cinetpay_webhook_unauthorized", {
        merchantTransactionId: payload.merchantTransactionId || undefined,
      });
      return c.json({ ok: false, error: "Signature de notification invalide." }, 401);
    }

    try {
      const result = await syncPaymentWithCinetPay(
        payment,
        clientFactory ? clientFactory() : undefined
      );
      return c.json({ ok: true, status: result.status });
    } catch (error) {
      logEvent("error", "cinetpay_webhook_sync_failed", {
        merchantTransactionId: payment.merchantTransactionId,
        ...errorSummary(error),
      });
      return c.json({ ok: false, error: "Vérification CinetPay temporairement impossible." }, 502);
    }
  };
}
