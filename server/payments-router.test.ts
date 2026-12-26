/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Hono } from "hono";
import { createCallerFactory } from "./middleware";
import type { TrpcContext } from "./context";
import type { OptGatewayClient } from "./lib/optgateway";

const shared = vi.hoisted(() => {
  process.env.OPTGATEWAY_API_KEY = "sk_test_payments_router";
  process.env.APP_BASE_URL = "https://cinekinpremium.live";
  return {
    orders: [] as any[],
    payments: [] as any[],
    seq: { order: 0, payment: 0 },
  };
});

vi.mock("drizzle-orm", async importOriginal => {
  const actual = await importOriginal<typeof import("drizzle-orm")>();
  return {
    ...actual,
    eq: (col: unknown, val: unknown) => ({ __c: "eq", col, val }),
    and: (...conds: unknown[]) => ({ __c: "and", conds }),
  };
});

vi.mock("./queries/connection", async () => {
  const { getTableName } = await import("drizzle-orm");

  const colProp = (col: any): string => {
    const dbName: string = col?.name ?? "";
    const map: Record<string, string> = {
      id: "id",
      order_id: "orderId",
      merchant_transaction_id: "merchantTransactionId",
      provider_transaction_id: "providerTransactionId",
      payment_token: "paymentToken",
      notify_token: "notifyToken",
      payment_url: "paymentUrl",
      provider_status: "providerStatus",
      provider_code: "providerCode",
      paid_at: "paidAt",
      status: "status",
    };
    return map[dbName] ?? dbName;
  };

  const matches = (row: any, cond: any): boolean => {
    if (!cond) return true;
    if (cond.__c === "eq") return row[colProp(cond.col)] === cond.val;
    if (cond.__c === "and") return cond.conds.every((c: any) => matches(row, c));
    return true;
  };

  const rowsFor = (table: any) => {
    const name = getTableName(table);
    if (name === "orders") return shared.orders;
    if (name === "payments") return shared.payments;
    throw new Error(`Unexpected table ${name}`);
  };

  return {
    getDb: () => ({
      insert: (table: any) => ({
        values: (vals: any) => {
          const name = getTableName(table);
          const id =
            name === "orders" ? ++shared.seq.order : ++shared.seq.payment;
          const record = { id, ...vals };
          rowsFor(table).push(record);
          return {
            returning: () => Promise.resolve([record]),
          };
        },
      }),
      select: () => ({
        from: (table: any) => ({
          where: (cond: any) => ({
            limit: (n: number) =>
              Promise.resolve(
                rowsFor(table)
                  .filter(r => matches(r, cond))
                  .slice(0, n)
              ),
          }),
        }),
      }),
      update: (table: any) => ({
        set: (patch: any) => ({
          where: (cond: any) => {
            const matched: any[] = [];
            for (const row of rowsFor(table)) {
              if (matches(row, cond)) {
                Object.assign(row, patch);
                matched.push(row);
              }
            }
            const promise = Promise.resolve(matched);
            return Object.assign(promise, {
              returning: () => Promise.resolve(matched),
            });
          },
        }),
      }),
    }),
  };
});

import { createPaymentsRouter, normalizePhoneE164 } from "./payments-router";
import { createOptGatewayWebhookHandler } from "./lib/optgateway-webhook";

function makeCtx(): TrpcContext {
  return {
    req: new Request("https://cinekinpremium.live/api/trpc"),
    resHeaders: new Headers(),
  };
}

describe("normalizePhoneE164", () => {
  it("normalizes DRC local, 00-prefixed and spaced numbers to E.164", () => {
    expect(normalizePhoneE164("0830240073")).toBe("+243830240073");
    expect(normalizePhoneE164("243 830 240 073")).toBe("+243830240073");
    expect(normalizePhoneE164("+243 830-240-073")).toBe("+243830240073");
    expect(normalizePhoneE164("0033612345678")).toBe("+33612345678");
    expect(normalizePhoneE164("1234")).toBeNull();
  });
});

describe("payments router & OPTGateway webhook flow", () => {
  let mockOptClient: OptGatewayClient;

  beforeEach(() => {
    shared.orders.length = 0;
    shared.payments.length = 0;
    shared.seq.order = 0;
    shared.seq.payment = 0;

    mockOptClient = {
      mode: "sandbox",
      baseUrl: "https://pay.optgateway.com",
      listPaymentMethods: vi.fn(async () => [
        "mobile_money",
        "card",
        "illicocash",
      ]),
      createCheckoutSession: vi.fn(async req => ({
        id: "cs_test_opt_001",
        url: "https://pay.optgateway.com/pay/cs_test_opt_001",
        status: "open",
        amount: String(req.amount),
        currency: req.currency,
        reference: req.reference,
      })),
      retrieveCheckoutSession: vi.fn(async id => ({
        id,
        url: `https://pay.optgateway.com/pay/${id}`,
        status: "completed",
        amount: "10.00",
        currency: "USD",
        reference: shared.payments[0]?.merchantTransactionId ?? "",
      })),
    };
  });

  it("initiates a $10 client plan via OPTGateway, verifies HMAC webhook and activates order idempotently", async () => {
    const router = createPaymentsRouter({
      optgatewayClientFactory: () => mockOptClient,
    });
    const caller = createCallerFactory(router)(makeCtx());

    const config = await caller.config();
    expect(config).toMatchObject({
      enabled: true,
      provider: "optgateway",
      mode: "sandbox",
      currency: "USD",
    });

    const initiated = await caller.initiate({
      planType: "client",
      planId: "1month",
      firstName: "Grace",
      lastName: "Lumumba",
      email: "grace@example.com",
      phone: "0812345678",
    });

    expect(initiated).toMatchObject({
      amount: 10,
      currency: "USD",
      provider: "optgateway",
      mode: "sandbox",
      paymentUrl: "https://pay.optgateway.com/pay/cs_test_opt_001",
    });
    expect(shared.payments[0]).toMatchObject({
      provider: "optgateway",
      providerTransactionId: "cs_test_opt_001",
      amount: 10,
      currency: "USD",
      status: "pending",
    });
    expect(shared.orders[0]).toMatchObject({
      customerPhone: "+243812345678",
    });
    expect(mockOptClient.createCheckoutSession).toHaveBeenCalledWith(
      expect.not.objectContaining({
        customerPhone: expect.anything(),
      })
    );

    const webhookSecret = "whsec_cinekin_optgateway_test";
    const app = new Hono();
    const webhookHandler = createOptGatewayWebhookHandler({
      webhookSecret: () => webhookSecret,
      clientFactory: () => mockOptClient,
    });
    app.get("/api/payments/optgateway/webhook", webhookHandler);
    app.post("/api/payments/optgateway/webhook", webhookHandler);

    const rawEvent = JSON.stringify({
      id: "evt_opt_1",
      type: "checkout.session.completed",
      data: {
        id: "cs_test_opt_001",
        reference: initiated.merchantTransactionId,
        amount: "10.00",
        currency: "USD",
      },
    });
    const ts = Math.floor(Date.now() / 1000);
    const validSignature = createHmac("sha256", webhookSecret)
      .update(`${ts}.${rawEvent}`)
      .digest("hex");

    // 1. Invalid signature must be rejected with 400
    const forged = await app.request("/api/payments/optgateway/webhook", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "OPTGateway-Signature": `t=${ts},v1=${"0".repeat(64)}`,
      },
      body: rawEvent,
    });
    expect(forged.status).toBe(400);
    expect(shared.orders[0].status).toBe("pending");

    // 2. Valid HMAC signature activates order
    const valid = await app.request("/api/payments/optgateway/webhook", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "OPTGateway-Signature": `t=${ts},v1=${validSignature}`,
      },
      body: rawEvent,
    });
    expect(valid.status).toBe(200);
    await expect(valid.json()).resolves.toEqual({
      ok: true,
      status: "accepted",
    });
    expect(shared.payments[0].status).toBe("accepted");
    expect(shared.orders[0].status).toBe("active");

    // 3. Replayed event stays idempotent
    const replay = await app.request("/api/payments/optgateway/webhook", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "OPTGateway-Signature": `t=${ts},v1=${validSignature}`,
      },
      body: rawEvent,
    });
    expect(replay.status).toBe(200);

    // 4. Status query returns sanitized receipt without secrets/PII
    const receipt = await caller.status({ tx: initiated.merchantTransactionId });
    expect(receipt).toMatchObject({
      transactionId: initiated.merchantTransactionId,
      status: "accepted",
      amount: 10,
      currency: "USD",
      provider: "optgateway",
      customerFirstName: "Grace",
    });
    expect("notifyToken" in receipt).toBe(false);
    expect("customerEmail" in receipt).toBe(false);
  });

  it("initiates reseller packs in USD and rejects free trial plans", async () => {
    const router = createPaymentsRouter({
      optgatewayClientFactory: () => mockOptClient,
    });
    const caller = createCallerFactory(router)(makeCtx());

    const resellerRes = await caller.initiate({
      planType: "reseller",
      planId: "vip",
      firstName: "Jean",
      lastName: "Kabila",
      email: "jean@example.com",
      phone: "+243810000001",
    });
    expect(resellerRes.amount).toBe(3999);
    expect(resellerRes.currency).toBe("USD");

    await expect(
      caller.initiate({
        planType: "client",
        planId: "trial",
        firstName: "Jean",
        lastName: "Kabila",
        email: "jean@example.com",
        phone: "+243810000001",
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("refreshes pending OPTGateway payment status via retrieveCheckoutSession on return page", async () => {
    const router = createPaymentsRouter({
      optgatewayClientFactory: () => mockOptClient,
    });
    const caller = createCallerFactory(router)(makeCtx());

    const initiated = await caller.initiate({
      planType: "client",
      planId: "1month",
      firstName: "David",
      lastName: "Kasa",
      email: "david@example.com",
      phone: "+243970000001",
    });

    const receipt = await caller.status({ tx: initiated.merchantTransactionId });
    expect(mockOptClient.retrieveCheckoutSession).toHaveBeenCalledWith(
      "cs_test_opt_001"
    );
    expect(receipt.status).toBe("accepted");
    expect(shared.orders[0].status).toBe("active");
  });

  it("never exposes internal OPTGateway provider messages or contacts to customers", async () => {
    const { OptGatewayError } = await import("./lib/optgateway");
    mockOptClient.createCheckoutSession = vi.fn(async () => {
      throw new OptGatewayError(
        "Le montant maximum par paiement est de 100 USD sur votre compte. Écrivez-nous à contact@enywork.com.",
        { statusCode: 400, apiCode: "payment_max_exceeded" }
      );
    });

    const router = createPaymentsRouter({
      optgatewayClientFactory: () => mockOptClient,
    });
    const caller = createCallerFactory(router)(makeCtx());

    await expect(
      caller.initiate({
        planType: "client",
        planId: "12months-2screens",
        firstName: "Augustin",
        lastName: "Kayembe",
        email: "augustin@example.com",
        phone: "+243980240000",
      })
    ).rejects.toMatchObject({
      code: "BAD_GATEWAY",
      message: expect.stringContaining("WhatsApp"),
    });

    try {
      await caller.initiate({
        planType: "client",
        planId: "12months-2screens",
        firstName: "Augustin",
        lastName: "Kayembe",
        email: "augustin@example.com",
        phone: "+243980240000",
      });
    } catch (err) {
      expect(String(err)).not.toContain("enywork");
      expect(String(err)).not.toContain("100 USD");
    }
  });
});
