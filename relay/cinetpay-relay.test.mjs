import http from "node:http";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  computeRelaySignature,
  createRelayHandler,
} from "./cinetpay-relay.mjs";
import {
  clearCinetPayTokenCache,
  createCinetPayClient,
} from "../server/lib/cinetpay";

const RELAY_SECRET = "relay-secret-0123456789-abcdef0123456789";

describe("CinetPay HTTPS micro-relay", () => {
  let server;
  let baseUrl;
  let upstreamFetch;

  beforeAll(async () => {
    upstreamFetch = vi.fn(async (url, init) => {
      if (url === "https://api.cinetpay.net/v1/oauth/login") {
        return new Response(JSON.stringify({ access_token: "relay-jwt-1" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url === "https://api.cinetpay.net/v1/payment") {
        expect(init.headers.Authorization).toBe("Bearer relay-jwt-1");
        return new Response(
          JSON.stringify({
            code: 200,
            status: "OK",
            payment_token: "pt_relay_1",
            notify_token: "nt_relay_1",
            transaction_id: "cp_relay_tx_1",
            merchant_transaction_id: "CKP000000000000000000009",
            payment_url: "https://secure.cinetpay.net/checkout/pt_relay_1",
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (
        url ===
        "https://api.cinetpay.net/v1/payment/CKP000000000000000000009"
      ) {
        expect(init.headers.Authorization).toBe("Bearer relay-jwt-1");
        return new Response(
          JSON.stringify({
            code: 100,
            status: "SUCCESS",
            merchant_transaction_id: "CKP000000000000000000009",
            transaction_id: "cp_relay_tx_1",
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ error: "unexpected" }), {
        status: 500,
      });
    });

    const handler = createRelayHandler({
      secret: RELAY_SECRET,
      fetchImpl: upstreamFetch,
    });

    server = http.createServer((req, res) => {
      handler(req, res);
    });

    await new Promise(resolve => {
      server.listen(0, "127.0.0.1", resolve);
    });
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    clearCinetPayTokenCache();
    await new Promise(resolve => server.close(resolve));
  });

  it("responds 200 on GET /health", async () => {
    const res = await fetch(`${baseUrl}/health`);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      ok: true,
      service: "cinetpay-relay",
    });
  });

  it("rejects non-CinetPay targets (SSRF) and non-allowlisted paths with 403", async () => {
    const ts = String(Date.now());
    const ssrfRes = await fetch(`${baseUrl}/v1/oauth/login`, {
      method: "POST",
      headers: {
        "x-relay-target": "https://evil.example.com",
        "x-relay-timestamp": ts,
        "x-relay-signature": "deadbeef",
      },
      body: "{}",
    });
    expect(ssrfRes.status).toBe(403);

    const routeRes = await fetch(`${baseUrl}/v1/transfer`, {
      method: "POST",
      headers: {
        "x-relay-target": "https://api.cinetpay.net",
        "x-relay-timestamp": ts,
        "x-relay-signature": "deadbeef",
      },
      body: "{}",
    });
    expect(routeRes.status).toBe(403);
  });

  it("rejects expired timestamps and invalid HMAC signatures with 401", async () => {
    const staleTs = String(Date.now() - 120_000);
    const staleSig = computeRelaySignature({
      secret: RELAY_SECRET,
      timestamp: staleTs,
      method: "POST",
      pathname: "/v1/oauth/login",
      target: "https://api.cinetpay.net",
      body: "{}",
    });

    const staleRes = await fetch(`${baseUrl}/v1/oauth/login`, {
      method: "POST",
      headers: {
        "x-relay-target": "https://api.cinetpay.net",
        "x-relay-timestamp": staleTs,
        "x-relay-signature": staleSig,
      },
      body: "{}",
    });
    expect(staleRes.status).toBe(401);

    const freshTs = String(Date.now());
    const badSigRes = await fetch(`${baseUrl}/v1/oauth/login`, {
      method: "POST",
      headers: {
        "x-relay-target": "https://api.cinetpay.net",
        "x-relay-timestamp": freshTs,
        "x-relay-signature": "0".repeat(64),
      },
      body: "{}",
    });
    expect(badSigRes.status).toBe(401);
  });

  it("relays full Worker CinetPay client login, init and status check end-to-end", async () => {
    const client = createCinetPayClient({
      apiKey: "sk_test_relay_e2e",
      apiPassword: "secret-password",
      relayUrl: baseUrl,
      relaySecret: RELAY_SECRET,
    });

    const init = await client.initializePayment({
      currency: "USD",
      merchantTransactionId: "CKP000000000000000000009",
      amount: 70,
      lang: "fr",
      designation: "Cine Kin Premium - 12 mois",
      clientEmail: "client@example.com",
      clientFirstName: "Patrick",
      clientLastName: "Mukendi",
      clientPhoneNumber: "+243830240073",
      successUrl:
        "https://cinekinpremium.live/merci?tx=CKP000000000000000000009",
      failedUrl:
        "https://cinekinpremium.live/merci?tx=CKP000000000000000000009&f=1",
      notifyUrl: "https://cinekinpremium.live/api/payments/cinetpay/notify",
    });

    expect(init.paymentUrl).toBe("https://secure.cinetpay.net/checkout/pt_relay_1");
    expect(init.notifyToken).toBe("nt_relay_1");

    const status = await client.getPaymentStatus("CKP000000000000000000009");
    expect(status.status).toBe("SUCCESS");
    expect(status.code).toBe(100);
    expect(upstreamFetch).toHaveBeenCalledTimes(3);
  });
});
