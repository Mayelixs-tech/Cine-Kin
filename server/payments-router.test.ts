/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Hono } from "hono";
import { createCallerFactory } from "./middleware";
import type { TrpcContext } from "./context";
import type { CinetPayClient } from "./lib/cinetpay";

const shared = vi.hoisted(() => {
  process.env.CINETPAY_API_KEY = "sk_test_payments_router";
  process.env.CINETPAY_API_PASSWORD = "test-cinetpay-password";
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
            for (const row of rowsFor(table)) {
              if (matches(row, cond)) {
                Object.assign(row, patch);
              }
            }
            return Promise.resolve();
          },
        }),
      }),
    }),
  };
});

import { createHmac } from "node:crypto";
import { createPaymentsRouter, normalizePhoneE164 } from "./payments-router";
import { createCinetPayWebhookHandler } from "./lib/cinetpay-webhook";
import { createOptGatewayWebhookHandler } from "./lib/optgateway-webhook";
import type { OptGatewayClient } from "./lib/optgateway";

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

describe("payments router & CinetPay webhook flow", () => {
  let mockClient: CinetPayClient;

  beforeEach(() => {
    shared.orders.length = 0;
    shared.payments.length = 0;
    shared.seq.order = 0;
    shared.seq.payment = 0;

    mockClient = {
      initializePayment: vi.fn(async req => ({
        code: 200,
        status: "OK",
        paymentToken: "pt_mock_token",
        notifyToken: "nt_super_secret_token",
        transactionId: "cp_tx_001",
        merchantTransactionId: req.merchantTransactionId,
        paymentUrl: "https://secure.cinetpay.net/checkout/pt_mock_token",
      })),
      getPaymentStatus: vi.fn(async id => ({
        code: 100,
        status: "SUCCESS",
        merchantTransactionId: id,
        transactionId: "cp_tx_001",
      })),
    };
  });

  it("initiates a client plan in direct USD using authoritative server pricing", async () => {
    const router = createPaymentsRouter(() => mockClient);
    const caller = createCallerFactory(router)(makeCtx());

    const result = await caller.initiate({
      planType: "client",
      planId: "12months-1screen",
      firstName: "Patrick",
      lastName: "Mukendi",
      email: "Patrick@Example.com",
      phone: "0830240073",
    });

    expect(result.amount).toBe(70);
    expect(result.currency).toBe("USD");
    expect(result.paymentUrl).toBe(
      "https://secure.cinetpay.net/checkout/pt_mock_token"
    );
    expect(result.merchantTransactionId).toMatch(/^CKP[A-F0-9]{21}$/);

    expect(shared.orders).toHaveLength(1);
    expect(shared.orders[0]).toMatchObject({
      planId: "12months-1screen",
      price: "70 $",
      customerPhone: "+243830240073",
      customerEmail: "patrick@example.com",
      status: "pending",
    });

    expect(shared.payments).toHaveLength(1);
    expect(shared.payments[0]).toMatchObject({
      amount: 70,
      currency: "USD",
      notifyToken: "nt_super_secret_token",
      status: "pending",
    });
  });

  it("initiates a reseller pack (>= $100) in USD and rejects the free trial plan", async () => {
    const router = createPaymentsRouter(() => mockClient);
    const caller = createCallerFactory(router)(makeCtx());

    const resellerRes = await caller.initiate({
      planType: "reseller",
      planId: "business",
      firstName: "Jean",
      lastName: "Kabila",
      email: "jean@example.com",
      phone: "+243810000001",
    });
    expect(resellerRes.amount).toBe(449);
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

  it("verifies webhook notify_token, activates order idempotently and sanitizes status", async () => {
    const router = createPaymentsRouter(() => mockClient);
    const caller = createCallerFactory(router)(makeCtx());

    const initiated = await caller.initiate({
      planType: "client",
      planId: "3months",
      firstName: "Aline",
      lastName: "Mbala",
      email: "aline@example.com",
      phone: "+243830240073",
    });

    const app = new Hono();
    const webhookHandler = createCinetPayWebhookHandler(() => mockClient);
    app.get("/api/payments/cinetpay/notify", webhookHandler);
    app.post("/api/payments/cinetpay/notify", webhookHandler);

    // 1. GET availability probe
    const probe = await app.request("/api/payments/cinetpay/notify");
    expect(probe.status).toBe(200);

    // 2. Forged notify_token must be rejected with 401
    const forged = await app.request("/api/payments/cinetpay/notify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        notify_token: "forged-token",
        merchant_transaction_id: initiated.merchantTransactionId,
        transaction_id: "cp_tx_001",
      }),
    });
    expect(forged.status).toBe(401);
    expect(shared.orders[0].status).toBe("pending");

    // 3. Valid webhook confirms via CinetPay API and activates order
    const valid = await app.request("/api/payments/cinetpay/notify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        notify_token: "nt_super_secret_token",
        merchant_transaction_id: initiated.merchantTransactionId,
        transaction_id: "cp_tx_001",
      }),
    });
    expect(valid.status).toBe(200);
    await expect(valid.json()).resolves.toEqual({
      ok: true,
      status: "accepted",
    });
    expect(shared.payments[0].status).toBe("accepted");
    expect(shared.orders[0].status).toBe("active");
    expect(mockClient.getPaymentStatus).toHaveBeenCalledTimes(1);

    // 4. Replayed webhook is idempotent and does not re-query CinetPay
    const replay = await app.request("/api/payments/cinetpay/notify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        notify_token: "nt_super_secret_token",
        merchant_transaction_id: initiated.merchantTransactionId,
        transaction_id: "cp_tx_001",
      }),
    });
    expect(replay.status).toBe(200);
    expect(mockClient.getPaymentStatus).toHaveBeenCalledTimes(1);

    // 5. Public status query returns sanitized receipt without secrets/PII
    const receipt = await caller.status({ tx: initiated.merchantTransactionId });
    expect(receipt).toMatchObject({
      transactionId: initiated.merchantTransactionId,
      status: "accepted",
      amount: 25,
      currency: "USD",
      planName: "3 mois",
      customerFirstName: "Aline",
    });
    expect("notifyToken" in receipt).toBe(false);
    expect("customerEmail" in receipt).toBe(false);
  });

  it("converts to CDF at 2400 CDF/$ when CINETPAY_CURRENCY=CDF and blocks packs above CinetPay ceiling", async () => {
    const prevCurrency = process.env.CINETPAY_CURRENCY;
    process.env.CINETPAY_CURRENCY = "CDF";
    try {
      const router = createPaymentsRouter(() => mockClient);
      const caller = createCallerFactory(router)(makeCtx());

      const cdfRes = await caller.initiate({
        planType: "client",
        planId: "12months-1screen",
        firstName: "Patrick",
        lastName: "Mukendi",
        email: "patrick@example.com",
        phone: "+243830240073",
      });
      expect(cdfRes.amount).toBe(168_000);
      expect(cdfRes.currency).toBe("CDF");

      await expect(
        caller.initiate({
          planType: "reseller",
          planId: "vip",
          firstName: "Patrick",
          lastName: "Mukendi",
          email: "patrick@example.com",
          phone: "+243830240073",
        })
      ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    } finally {
      if (prevCurrency === undefined) {
        delete process.env.CINETPAY_CURRENCY;
      } else {
        process.env.CINETPAY_CURRENCY = prevCurrency;
      }
    }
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
      viaRelay: false,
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

    // 4. Status query returns sanitized receipt
    const receipt = await caller.status({ tx: initiated.merchantTransactionId });
    expect(receipt).toMatchObject({
      transactionId: initiated.merchantTransactionId,
      status: "accepted",
      amount: 10,
      currency: "USD",
      provider: "optgateway",
      customerFirstName: "Grace",
    });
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
});
