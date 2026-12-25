import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SendEmail } from "@cloudflare/workers-types";
import {
  sendNewsletterSubscriberAlert,
  sendPaymentConfirmedAlert,
} from "./notifications";

describe("Cloudflare Email Service alerts", () => {
  const prevTo = process.env.ALERT_EMAIL_TO;
  const prevFrom = process.env.ALERT_EMAIL_FROM;

  beforeEach(() => {
    process.env.ALERT_EMAIL_TO = "augustin.kayembe@outlook.fr";
    process.env.ALERT_EMAIL_FROM = "notifications@cinekinpremium.live";
  });

  afterEach(() => {
    if (prevTo === undefined) delete process.env.ALERT_EMAIL_TO;
    else process.env.ALERT_EMAIL_TO = prevTo;
    if (prevFrom === undefined) delete process.env.ALERT_EMAIL_FROM;
    else process.env.ALERT_EMAIL_FROM = prevFrom;
  });

  it("sends an escaped HTML + text payment alert with a direct WhatsApp link", async () => {
    const send = vi.fn<
      (msg: Record<string, unknown>) => Promise<{ messageId: string }>
    >(async () => ({
      messageId: "<msg-001@cinekinpremium.live>",
    }));
    const binding = { send } as unknown as SendEmail;

    const result = await sendPaymentConfirmedAlert(
      {
        merchantTransactionId: "CKP1234567890ABCDEF12345",
        orderId: 42,
        amount: 70,
        currency: "USD",
        planName: "12 mois (1 écran)",
        planType: "client",
        customerName: "Patrick <script>alert(1)</script>",
        customerEmail: "patrick@example.com",
        customerPhone: "+243830240073",
        mode: "production",
      },
      binding
    );

    expect(result).toEqual({ sent: true, messageId: "<msg-001@cinekinpremium.live>" });
    expect(send).toHaveBeenCalledTimes(1);
    const payload = send.mock.calls[0][0] as {
      to: string;
      from: { name: string; email: string };
      replyTo: string;
      subject: string;
      html: string;
      text: string;
    };
    expect(payload.to).toBe("augustin.kayembe@outlook.fr");
    expect(payload.from).toEqual({
      name: "Ciné Kin Premium",
      email: "notifications@cinekinpremium.live",
    });
    expect(payload.replyTo).toBe("patrick@example.com");
    expect(payload.subject).toContain("70 USD");
    expect(payload.subject).not.toContain("[TEST]");
    expect(payload.html).not.toContain("<script>");
    expect(payload.html).toContain("&lt;script&gt;");
    expect(payload.html).toContain("https://wa.me/243830240073");
    expect(payload.text).toContain("CKP1234567890ABCDEF12345");
  });

  it("prefixes sandbox payment alerts with [TEST] and fails safely on transport error", async () => {
    const send = vi.fn<
      (msg: Record<string, unknown>) => Promise<{ messageId: string }>
    >(async () => {
      throw new Error("temporary mail error");
    });
    const binding = { send } as unknown as SendEmail;

    const result = await sendPaymentConfirmedAlert(
      {
        merchantTransactionId: "CKP000000000000000000001",
        orderId: 1,
        amount: 10,
        currency: "USD",
        planName: "1 mois",
        planType: "client",
        customerName: "Test User",
        customerEmail: "test@example.com",
        customerPhone: "+243970000001",
        mode: "sandbox",
      },
      binding
    );

    expect(result).toEqual({ sent: false });
    const payload = send.mock.calls[0][0] as { subject: string };
    expect(payload.subject.startsWith("[TEST] ")).toBe(true);
  });

  it("sends newsletter subscriber alert and skips cleanly when binding is absent", async () => {
    const noBinding = await sendNewsletterSubscriberAlert("fan@example.com");
    expect(noBinding).toEqual({ sent: false });

    const send = vi.fn(async () => ({ messageId: "<msg-002@cinekinpremium.live>" }));
    const binding = { send } as unknown as SendEmail;
    const res = await sendNewsletterSubscriberAlert("fan@example.com", binding);

    expect(res).toEqual({ sent: true, messageId: "<msg-002@cinekinpremium.live>" });
    expect(send).toHaveBeenCalledTimes(1);
  });
});
