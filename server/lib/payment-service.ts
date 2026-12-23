import { and, eq } from "drizzle-orm";
import { orders, payments, type Payment } from "@db/schema";
import { getDb } from "../queries/connection";
import { env, isCinetPayConfigured } from "./env";
import {
  createCinetPayClient,
  mapCinetPayStatus,
  type CinetPayClient,
  type InternalPaymentStatus,
} from "./cinetpay";
import { logEvent } from "./observability";

export function getDefaultCinetPayClient(): CinetPayClient {
  return createCinetPayClient({
    apiKey: env.cinetpayApiKey,
    apiPassword: env.cinetpayApiPassword,
    baseUrl: env.cinetpayBaseUrl || undefined,
    relayUrl: env.cinetpayRelayUrl || undefined,
    relaySecret: env.cinetpayRelaySecret || undefined,
  });
}

/**
 * Fetches canonical status from CinetPay for a stored payment and updates both
 * `payments` and `orders` idempotently. Never trusts client or webhook status
 * payloads without a direct server-to-server CinetPay verification call.
 */
export async function syncPaymentWithCinetPay(
  payment: Payment,
  clientOverride?: CinetPayClient
): Promise<{
  status: InternalPaymentStatus;
  paidAt: Date | null;
  providerStatus: string | null;
  providerTransactionId: string | null;
}> {
  // Already confirmed — idempotent no-op to prevent duplicate fulfilment or downgrade.
  if (payment.status === "accepted") {
    return {
      status: "accepted",
      paidAt: payment.paidAt,
      providerStatus: payment.providerStatus,
      providerTransactionId: payment.providerTransactionId,
    };
  }

  if (!clientOverride && !isCinetPayConfigured()) {
    return {
      status: payment.status,
      paidAt: payment.paidAt,
      providerStatus: payment.providerStatus,
      providerTransactionId: payment.providerTransactionId,
    };
  }

  const client = clientOverride ?? getDefaultCinetPayClient();
  const remote = await client.getPaymentStatus(payment.merchantTransactionId);

  // Guard against mismatched transaction identifiers.
  if (
    remote.merchantTransactionId &&
    remote.merchantTransactionId !== payment.merchantTransactionId
  ) {
    logEvent("warn", "cinetpay_transaction_mismatch", {
      expected: payment.merchantTransactionId,
      received: remote.merchantTransactionId,
    });
    return {
      status: payment.status,
      paidAt: payment.paidAt,
      providerStatus: payment.providerStatus,
      providerTransactionId: payment.providerTransactionId,
    };
  }

  const nextStatus = mapCinetPayStatus(remote.status, remote.code);
  const now = new Date();
  const paidAt = nextStatus === "accepted" ? payment.paidAt ?? now : payment.paidAt;
  const providerTransactionId =
    remote.transactionId || payment.providerTransactionId;

  const db = getDb();

  // Only transition non-accepted payments (guarded WHERE status != 'accepted' for race safety).
  await db
    .update(payments)
    .set({
      status: nextStatus,
      providerStatus: remote.status,
      providerCode: remote.code,
      providerTransactionId,
      paidAt,
      updatedAt: now,
    })
    .where(and(eq(payments.id, payment.id), eq(payments.status, payment.status)));

  if (nextStatus === "accepted") {
    await db
      .update(orders)
      .set({ status: "active", updatedAt: now })
      .where(and(eq(orders.id, payment.orderId), eq(orders.status, "pending")));

    logEvent("info", "cinetpay_payment_accepted", {
      merchantTransactionId: payment.merchantTransactionId,
      orderId: payment.orderId,
      amount: payment.amount,
      currency: payment.currency,
    });
  } else if (nextStatus === "refused" || nextStatus === "expired") {
    await db
      .update(orders)
      .set({ status: "cancelled", updatedAt: now })
      .where(and(eq(orders.id, payment.orderId), eq(orders.status, "pending")));

    logEvent("info", "cinetpay_payment_failed", {
      merchantTransactionId: payment.merchantTransactionId,
      orderId: payment.orderId,
      status: nextStatus,
      providerStatus: remote.status,
    });
  }

  return {
    status: nextStatus,
    paidAt,
    providerStatus: remote.status,
    providerTransactionId,
  };
}
