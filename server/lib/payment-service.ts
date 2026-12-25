import { and, eq } from "drizzle-orm";
import { orders, payments, type Payment } from "@db/schema";
import { getDb } from "../queries/connection";
import { env, isCinetPayConfigured, isOptGatewayConfigured } from "./env";
import {
  createCinetPayClient,
  mapCinetPayStatus,
  type CinetPayClient,
  type InternalPaymentStatus,
} from "./cinetpay";
import {
  createOptGatewayClient,
  mapOptGatewayStatus,
  parseOptGatewayMethods,
  type OptGatewayClient,
} from "./optgateway";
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

export function getDefaultOptGatewayClient(): OptGatewayClient {
  return createOptGatewayClient({
    apiKey: env.optgatewayKey,
    baseUrl: env.optgatewayBaseUrl || undefined,
    defaultMethods: parseOptGatewayMethods(env.optgatewayMethods),
    wallet: env.optgatewayWallet || undefined,
  });
}

export interface PaymentSyncResult {
  status: InternalPaymentStatus;
  paidAt: Date | null;
  providerStatus: string | null;
  providerTransactionId: string | null;
}

/**
 * Checks whether an amount/currency pair returned by OPTGateway matches our
 * server-authoritative payment record (also accounting for OPTGateway's
 * `converted_from` field when a small USD card payment is converted to CDF).
 */
export function matchesExpectedAmountAndCurrency(
  payment: Pick<Payment, "amount" | "currency">,
  observed: {
    amount?: string | number | null;
    currency?: string | null;
    convertedFrom?: {
      amount?: string | number | null;
      currency?: string | null;
    } | null;
  }
): boolean {
  const expectedAmount = Number(payment.amount);
  const expectedCurrency = payment.currency.toUpperCase();

  const matchesPair = (
    rawAmount: string | number | null | undefined,
    rawCurrency: string | null | undefined
  ) => {
    if (rawAmount === undefined || rawAmount === null || !rawCurrency) {
      return false;
    }
    const parsed = Number(rawAmount);
    if (!Number.isFinite(parsed)) return false;
    return (
      rawCurrency.toUpperCase() === expectedCurrency &&
      Math.abs(parsed - expectedAmount) < 0.01
    );
  };

  if (matchesPair(observed.amount, observed.currency)) return true;
  if (
    observed.convertedFrom &&
    matchesPair(observed.convertedFrom.amount, observed.convertedFrom.currency)
  ) {
    return true;
  }
  return false;
}

/**
 * Applies a race-safe, idempotent state transition to `payments` and `orders`.
 * Once a payment reaches `accepted`, it is never downgraded.
 */
export async function applyPaymentTransition(
  payment: Payment,
  params: {
    nextStatus: InternalPaymentStatus;
    providerStatus: string | null;
    providerCode?: number | null;
    providerTransactionId?: string | null;
    providerLabel: "optgateway" | "cinetpay";
  }
): Promise<PaymentSyncResult> {
  if (payment.status === "accepted") {
    return {
      status: "accepted",
      paidAt: payment.paidAt,
      providerStatus: payment.providerStatus,
      providerTransactionId: payment.providerTransactionId,
    };
  }

  const now = new Date();
  const paidAt =
    params.nextStatus === "accepted" ? payment.paidAt ?? now : payment.paidAt;
  const providerTransactionId =
    params.providerTransactionId || payment.providerTransactionId;

  const db = getDb();

  await db
    .update(payments)
    .set({
      status: params.nextStatus,
      providerStatus: params.providerStatus,
      providerCode:
        params.providerCode !== undefined
          ? params.providerCode
          : payment.providerCode,
      providerTransactionId,
      paidAt,
      updatedAt: now,
    })
    .where(and(eq(payments.id, payment.id), eq(payments.status, payment.status)));

  if (params.nextStatus === "accepted") {
    await db
      .update(orders)
      .set({ status: "active", updatedAt: now })
      .where(and(eq(orders.id, payment.orderId), eq(orders.status, "pending")));

    logEvent("info", `${params.providerLabel}_payment_accepted`, {
      merchantTransactionId: payment.merchantTransactionId,
      orderId: payment.orderId,
      amount: payment.amount,
      currency: payment.currency,
    });
  } else if (
    params.nextStatus === "refused" ||
    params.nextStatus === "expired" ||
    params.nextStatus === "cancelled"
  ) {
    await db
      .update(orders)
      .set({ status: "cancelled", updatedAt: now })
      .where(and(eq(orders.id, payment.orderId), eq(orders.status, "pending")));

    logEvent("info", `${params.providerLabel}_payment_failed`, {
      merchantTransactionId: payment.merchantTransactionId,
      orderId: payment.orderId,
      status: params.nextStatus,
      providerStatus: params.providerStatus,
    });
  }

  return {
    status: params.nextStatus,
    paidAt,
    providerStatus: params.providerStatus,
    providerTransactionId,
  };
}

/**
 * Fetches canonical status from OPTGateway (`GET /v1/checkout/sessions/:id`)
 * and transitions D1 records idempotently.
 */
export async function syncPaymentWithOptGateway(
  payment: Payment,
  clientOverride?: OptGatewayClient
): Promise<PaymentSyncResult> {
  if (payment.status === "accepted") {
    return {
      status: "accepted",
      paidAt: payment.paidAt,
      providerStatus: payment.providerStatus,
      providerTransactionId: payment.providerTransactionId,
    };
  }

  if (
    !payment.providerTransactionId ||
    (!clientOverride && !isOptGatewayConfigured())
  ) {
    return {
      status: payment.status,
      paidAt: payment.paidAt,
      providerStatus: payment.providerStatus,
      providerTransactionId: payment.providerTransactionId,
    };
  }

  const client = clientOverride ?? getDefaultOptGatewayClient();
  const remote = await client.retrieveCheckoutSession(
    payment.providerTransactionId
  );

  if (
    remote.reference &&
    remote.reference !== payment.merchantTransactionId
  ) {
    logEvent("warn", "optgateway_reference_mismatch", {
      expected: payment.merchantTransactionId,
      received: remote.reference,
    });
    return {
      status: payment.status,
      paidAt: payment.paidAt,
      providerStatus: payment.providerStatus,
      providerTransactionId: payment.providerTransactionId,
    };
  }

  const nextStatus = mapOptGatewayStatus(remote.status, remote.paymentStatus);

  if (
    nextStatus === "accepted" &&
    !matchesExpectedAmountAndCurrency(payment, {
      amount: remote.amount,
      currency: remote.currency,
      convertedFrom: remote.convertedFrom,
    })
  ) {
    logEvent("warn", "optgateway_amount_mismatch", {
      merchantTransactionId: payment.merchantTransactionId,
      expectedAmount: payment.amount,
      expectedCurrency: payment.currency,
      observedAmount: remote.amount,
      observedCurrency: remote.currency,
    });
    return {
      status: payment.status,
      paidAt: payment.paidAt,
      providerStatus: payment.providerStatus,
      providerTransactionId: payment.providerTransactionId,
    };
  }

  return applyPaymentTransition(payment, {
    nextStatus,
    providerStatus: remote.paymentStatus || remote.status,
    providerTransactionId: remote.id || payment.providerTransactionId,
    providerLabel: "optgateway",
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
): Promise<PaymentSyncResult> {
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

  return applyPaymentTransition(payment, {
    nextStatus,
    providerStatus: remote.status,
    providerCode: remote.code,
    providerTransactionId: remote.transactionId || payment.providerTransactionId,
    providerLabel: "cinetpay",
  });
}
