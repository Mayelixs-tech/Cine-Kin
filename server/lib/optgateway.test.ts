import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  OPTGATEWAY_DEFAULT_BASE_URL,
  createOptGatewayClient,
  mapOptGatewayStatus,
  parseOptGatewayMethods,
  resolveOptGatewayBaseUrl,
  verifyOptGatewayWebhookSignature,
} from "./optgateway";

function makeJsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("OPTGateway client", () => {
  it("validates base URL host and protocol strictly", () => {
    expect(resolveOptGatewayBaseUrl("sk_test_123")).toBe(
      OPTGATEWAY_DEFAULT_BASE_URL
    );
    expect(() =>
      resolveOptGatewayBaseUrl("sk_test_123", "http://pay.optgateway.com")
    ).toThrow(/HTTPS/i);
    expect(() =>
      resolveOptGatewayBaseUrl("sk_test_123", "https://evil.example.com")
    ).toThrow(/non autorisée/i);
    expect(() => resolveOptGatewayBaseUrl("")).toThrow(/manquante/i);
  });

  it("parses configured OPTGATEWAY_METHODS safely", () => {
    expect(parseOptGatewayMethods("mobile_money, card, invalid, MOBILE_MONEY")).toEqual([
      "mobile_money",
      "card",
    ]);
    expect(parseOptGatewayMethods("")).toEqual([]);
  });

  it("maps OPTGateway session and payment statuses accurately", () => {
    expect(mapOptGatewayStatus("completed")).toBe("accepted");
    expect(mapOptGatewayStatus("open", "succeeded")).toBe("accepted");
    expect(mapOptGatewayStatus("expired")).toBe("expired");
    expect(mapOptGatewayStatus("cancelled")).toBe("cancelled");
    expect(mapOptGatewayStatus("failed")).toBe("refused");
    expect(mapOptGatewayStatus("refunded")).toBe("refused");
    expect(mapOptGatewayStatus("open")).toBe("pending");
    expect(mapOptGatewayStatus("processing")).toBe("pending");
  });

  it("fetches active payment methods and creates a checkout session", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "https://pay.optgateway.com/v1/payment-methods") {
        expect(init?.headers).toMatchObject({
          Authorization: "Bearer sk_test_abc",
        });
        return makeJsonResponse({
          data: [
            { method: "mobile_money", active: true },
            { method: "card", active: true },
            { method: "pepele", active: false },
          ],
        });
      }
      if (url === "https://pay.optgateway.com/v1/checkout/sessions") {
        const sent = JSON.parse(String(init?.body));
        expect(sent).toMatchObject({
          amount: "70",
          currency: "USD",
          reference: "CKP000000000000000000001",
          methods: ["mobile_money", "card"],
          return_url: "https://cinekinpremium.live/merci?tx=CKP000000000000000000001",
          customer: { phone: "+243830240073" },
        });
        return makeJsonResponse({
          id: "cs_test_001",
          url: "https://pay.optgateway.com/pay/cs_test_001",
          status: "open",
          amount: "70.00",
          currency: "USD",
          reference: "CKP000000000000000000001",
        });
      }
      return makeJsonResponse({ error: { message: "Not Found" } }, 404);
    });

    const client = createOptGatewayClient({
      apiKey: "sk_test_abc",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(client.mode).toBe("sandbox");

    const session = await client.createCheckoutSession({
      amount: 70,
      currency: "USD",
      reference: "CKP000000000000000000001",
      description: "Cine Kin Premium - 12 mois",
      returnUrl: "https://cinekinpremium.live/merci?tx=CKP000000000000000000001",
      customerPhone: "+243830240073",
    });

    expect(session).toMatchObject({
      id: "cs_test_001",
      url: "https://pay.optgateway.com/pay/cs_test_001",
      status: "open",
      currency: "USD",
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("retries automatically with available_methods when OPTGateway returns method_not_available", async () => {
    let attempts = 0;
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      attempts += 1;
      const sent = JSON.parse(String(init?.body));
      if (attempts === 1) {
        expect(sent.methods).toEqual(["mobile_money", "card"]);
        return makeJsonResponse(
          {
            error: {
              code: "method_not_available",
              message: "Moyen non actif",
              details: { available_methods: ["mobile_money"] },
            },
          },
          400
        );
      }
      expect(sent.methods).toEqual(["mobile_money"]);
      return makeJsonResponse({
        id: "cs_live_retry",
        url: "https://pay.optgateway.com/pay/cs_live_retry",
        status: "open",
        amount: "24000.00",
        currency: "CDF",
        reference: "CKP000000000000000000002",
      });
    });

    const client = createOptGatewayClient({
      apiKey: "sk_live_prod",
      defaultMethods: ["mobile_money", "card"],
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(client.mode).toBe("production");

    const session = await client.createCheckoutSession({
      amount: 24000,
      currency: "CDF",
      reference: "CKP000000000000000000002",
      returnUrl: "https://cinekinpremium.live/merci?tx=CKP000000000000000000002",
    });

    expect(session.id).toBe("cs_live_retry");
    expect(attempts).toBe(2);
  });

  it("verifies OPTGateway-Signature HMAC-SHA256 and enforces the 5-minute window", () => {
    const secret = "whsec_test_secret_123456";
    const body = JSON.stringify({
      id: "evt_001",
      type: "checkout.session.completed",
      data: { reference: "CKP000000000000000000001", amount: "70.00", currency: "USD" },
    });
    const now = 1_790_000_000;
    const validSig = createHmac("sha256", secret)
      .update(`${now}.${body}`)
      .digest("hex");

    expect(
      verifyOptGatewayWebhookSignature(body, `t=${now},v1=${validSig}`, secret, now + 10)
    ).toBe(true);

    // Tampered body must fail
    expect(
      verifyOptGatewayWebhookSignature(
        body + " ",
        `t=${now},v1=${validSig}`,
        secret,
        now + 10
      )
    ).toBe(false);

    // Expired timestamp (> 300s) must fail
    expect(
      verifyOptGatewayWebhookSignature(body, `t=${now},v1=${validSig}`, secret, now + 301)
    ).toBe(false);

    // Wrong secret must fail
    expect(
      verifyOptGatewayWebhookSignature(body, `t=${now},v1=${validSig}`, "whsec_other", now)
    ).toBe(false);
  });
});
