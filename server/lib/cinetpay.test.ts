import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CINETPAY_PRODUCTION_BASE_URL,
  CINETPAY_SANDBOX_BASE_URL,
  CinetPayError,
  clearCinetPayTokenCache,
  createCinetPayClient,
  generateMerchantTransactionId,
  mapCinetPayStatus,
  parseCinetPayWebhook,
  resolveCinetPayBaseUrl,
  verifyNotifyToken,
} from "./cinetpay";
import { PAYABLE_PLANS } from "@contracts/plans";
import { CLIENT_PLANS, RESELLER_PLANS } from "../../src/data/siteData";

afterEach(() => {
  clearCinetPayTokenCache();
});

describe("CinetPay API v1 helpers", () => {
  it("resolves sandbox vs production base URLs and blocks mismatches / SSRF", () => {
    expect(resolveCinetPayBaseUrl("sk_test_abc")).toBe(
      CINETPAY_SANDBOX_BASE_URL
    );
    expect(resolveCinetPayBaseUrl("sk_live_abc")).toBe(
      CINETPAY_PRODUCTION_BASE_URL
    );
    expect(() =>
      resolveCinetPayBaseUrl("sk_test_abc", "https://api.cinetpay.co")
    ).toThrow(CinetPayError);
    expect(() =>
      resolveCinetPayBaseUrl("sk_live_abc", "https://api.cinetpay.net")
    ).toThrow(CinetPayError);
    expect(() =>
      resolveCinetPayBaseUrl("sk_test_abc", "https://evil.example.com")
    ).toThrow(CinetPayError);
  });

  it("generates unique 24-char merchant transaction IDs within CinetPay 30-char limit", () => {
    const a = generateMerchantTransactionId();
    const b = generateMerchantTransactionId();
    expect(a).toMatch(/^CKP[A-F0-9]{21}$/);
    expect(a.length).toBe(24);
    expect(a).not.toBe(b);
  });

  it("verifies notify_token in constant time", () => {
    expect(verifyNotifyToken("nt_abc123", "nt_abc123")).toBe(true);
    expect(verifyNotifyToken("nt_abc123", "nt_abc124")).toBe(false);
    expect(verifyNotifyToken("nt_abc123", "short")).toBe(false);
    expect(verifyNotifyToken(null, "nt_abc123")).toBe(false);
    expect(verifyNotifyToken("nt_abc123", "")).toBe(false);
  });

  it("parses valid webhooks and rejects incomplete payloads", () => {
    expect(
      parseCinetPayWebhook({
        notify_token: "tok_1",
        merchant_transaction_id: "CKP123",
        transaction_id: "cp_999",
      })
    ).toEqual({
      notifyToken: "tok_1",
      merchantTransactionId: "CKP123",
      transactionId: "cp_999",
    });

    expect(parseCinetPayWebhook({ merchant_transaction_id: "CKP123" })).toBeNull();
    expect(parseCinetPayWebhook(null)).toBeNull();
  });

  it("maps CinetPay v1 statuses to internal statuses", () => {
    expect(mapCinetPayStatus("SUCCESS", 100)).toBe("accepted");
    expect(mapCinetPayStatus("FAILED", 2010)).toBe("refused");
    expect(mapCinetPayStatus("EXPIRED", 2003)).toBe("expired");
    expect(mapCinetPayStatus("PENDING", 2002)).toBe("pending");
    expect(mapCinetPayStatus("INITIATED", 2001)).toBe("pending");
  });

  it("keeps shared payable plan prices strictly synchronized with siteData", () => {
    for (const plan of PAYABLE_PLANS) {
      if (plan.type === "client") {
        const uiPlan = CLIENT_PLANS.find(p => p.id === plan.id);
        expect(uiPlan).toBeDefined();
        expect(uiPlan?.price).toBe(plan.priceUsd);
      } else {
        const uiPlan = RESELLER_PLANS.find(p => p.id === plan.id);
        expect(uiPlan).toBeDefined();
        expect(uiPlan?.price).toBe(plan.priceUsd);
      }
    }
  });
});

describe("createCinetPayClient", () => {
  it("authenticates, caches JWT, initializes payment and checks status", async () => {
    const fetchMock = vi.fn<typeof globalThis.fetch>();

    // 1. POST /v1/oauth/login
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ access_token: "jwt-token-1" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );
    // 2. POST /v1/payment
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          code: 200,
          status: "OK",
          payment_token: "pt_123",
          notify_token: "nt_secret_456",
          transaction_id: "cp_tx_789",
          merchant_transaction_id: "CKP000000000000000000001",
          payment_url: "https://secure.cinetpay.net/checkout/pt_123",
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );
    // 3. GET /v1/payment/{id} (should reuse cached JWT without re-logging in)
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          code: 100,
          status: "SUCCESS",
          merchant_transaction_id: "CKP000000000000000000001",
          transaction_id: "cp_tx_789",
          user: {
            name: "Patrick Mukendi",
            email: "patrick@example.com",
            phone_number: "+243830240073",
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );

    const client = createCinetPayClient(
      { apiKey: "sk_test_demo123", apiPassword: "secret-password" },
      fetchMock
    );

    const init = await client.initializePayment({
      currency: "USD",
      merchantTransactionId: "CKP000000000000000000001",
      amount: 70,
      lang: "fr",
      designation: "Cine Kin Premium - 12 mois",
      clientEmail: "patrick@example.com",
      clientFirstName: "Patrick",
      clientLastName: "Mukendi",
      clientPhoneNumber: "+243830240073",
      successUrl: "https://cinekinpremium.live/merci?tx=CKP000000000000000000001",
      failedUrl: "https://cinekinpremium.live/merci?tx=CKP000000000000000000001&f=1",
      notifyUrl: "https://cinekinpremium.live/api/payments/cinetpay/notify",
    });

    expect(init.paymentUrl).toBe("https://secure.cinetpay.net/checkout/pt_123");
    expect(init.notifyToken).toBe("nt_secret_456");
    expect(init.transactionId).toBe("cp_tx_789");

    const status = await client.getPaymentStatus("CKP000000000000000000001");
    expect(status.status).toBe("SUCCESS");
    expect(status.code).toBe(100);

    // Only 3 HTTP calls total (login cached across initialize + getStatus).
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://api.cinetpay.net/v1/oauth/login"
    );
    expect(fetchMock.mock.calls[1][0]).toBe(
      "https://api.cinetpay.net/v1/payment"
    );
    expect(fetchMock.mock.calls[2][0]).toBe(
      "https://api.cinetpay.net/v1/payment/CKP000000000000000000001"
    );
  });

  it("refreshes the JWT automatically once when CinetPay returns EXPIRED_TOKEN", async () => {
    const fetchMock = vi.fn<typeof globalThis.fetch>();

    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ access_token: "stale-jwt" }), {
          status: 200,
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            code: 1003,
            status: "EXPIRED_TOKEN",
            description: "Token expired",
          }),
          { status: 401 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ access_token: "fresh-jwt" }), {
          status: 200,
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            code: 100,
            status: "SUCCESS",
            merchant_transaction_id: "CKP000000000000000000002",
            transaction_id: "cp_tx_refreshed",
          }),
          { status: 200 }
        )
      );

    const client = createCinetPayClient(
      { apiKey: "sk_test_refresh", apiPassword: "secret-password" },
      fetchMock
    );

    const status = await client.getPaymentStatus("CKP000000000000000000002");
    expect(status.status).toBe("SUCCESS");
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});
