import type { SendEmail } from "@cloudflare/workers-types";
import { env } from "./env";
import { getBindings } from "./runtime";
import { errorSummary, logEvent } from "./observability";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resolveEmailBinding(override?: SendEmail): SendEmail | undefined {
  return override ?? getBindings()?.EMAIL;
}

export interface PaymentConfirmedAlertInput {
  merchantTransactionId: string;
  orderId: number;
  amount: number;
  currency: string;
  planName: string;
  planType: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  mode?: "sandbox" | "production" | "disabled";
}

/**
 * Sends a transactional alert to the merchant's verified inbox via Cloudflare
 * Email Service (`env.EMAIL.send`) whenever an OPTGateway payment is confirmed.
 * Always fail-safe: never throws so payment webhooks always return 200 OK.
 */
export async function sendPaymentConfirmedAlert(
  input: PaymentConfirmedAlertInput,
  emailBindingOverride?: SendEmail
): Promise<{ sent: boolean; messageId?: string }> {
  const binding = resolveEmailBinding(emailBindingOverride);
  const to = env.alertEmailTo;
  const from = env.alertEmailFrom;

  if (!binding || !to || !from) {
    return { sent: false };
  }

  const isSandbox = input.mode === "sandbox";
  const prefix = isSandbox ? "[TEST] " : "";
  const formattedAmount = `${input.amount.toLocaleString("fr-FR")} ${input.currency}`;
  const subject = `${prefix}Paiement confirmé — ${formattedAmount} · ${input.planName} (${input.merchantTransactionId})`;

  const phoneDigits = input.customerPhone.replace(/\D/g, "");
  const whatsappDraft = encodeURIComponent(
    `Bonjour ${input.customerName}, nous avons bien reçu votre paiement de ${formattedAmount} (${input.planName}, réf. ${input.merchantTransactionId}). Voici vos accès Ciné Kin Premium :`
  );
  const whatsappUrl =
    phoneDigits.length >= 8
      ? `https://wa.me/${phoneDigits}?text=${whatsappDraft}`
      : null;

  const html = `<div style="font-family:Inter,Arial,sans-serif;background:#0A0B0D;color:#F6F4EF;padding:28px;border-radius:14px;max-width:600px;margin:0 auto;border:1px solid #262930;">
  <p style="color:#C8AA6E;font-size:11px;letter-spacing:2px;text-transform:uppercase;margin:0 0 8px;">Ciné Kin Premium · Alerte Paiement${isSandbox ? " (Sandbox)" : ""}</p>
  <h1 style="font-size:22px;margin:0 0 18px;color:#FFFFFF;">Nouveau paiement confirmé : ${escapeHtml(formattedAmount)}</h1>
  <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:20px;">
    <tr><td style="padding:8px 0;color:#9CA3AF;border-bottom:1px solid #1E2128;">Référence</td><td style="padding:8px 0;color:#FFFFFF;font-family:monospace;text-align:right;border-bottom:1px solid #1E2128;">${escapeHtml(input.merchantTransactionId)}</td></tr>
    <tr><td style="padding:8px 0;color:#9CA3AF;border-bottom:1px solid #1E2128;">Commande</td><td style="padding:8px 0;color:#FFFFFF;text-align:right;border-bottom:1px solid #1E2128;">#${input.orderId} · ${escapeHtml(input.planType === "reseller" ? "Revendeur" : "Client")}</td></tr>
    <tr><td style="padding:8px 0;color:#9CA3AF;border-bottom:1px solid #1E2128;">Formule</td><td style="padding:8px 0;color:#FFFFFF;font-weight:600;text-align:right;border-bottom:1px solid #1E2128;">${escapeHtml(input.planName)}</td></tr>
    <tr><td style="padding:8px 0;color:#9CA3AF;border-bottom:1px solid #1E2128;">Montant reçu</td><td style="padding:8px 0;color:#8A9E79;font-weight:700;text-align:right;border-bottom:1px solid #1E2128;">${escapeHtml(formattedAmount)}</td></tr>
    <tr><td style="padding:8px 0;color:#9CA3AF;border-bottom:1px solid #1E2128;">Client</td><td style="padding:8px 0;color:#FFFFFF;text-align:right;border-bottom:1px solid #1E2128;">${escapeHtml(input.customerName)}</td></tr>
    <tr><td style="padding:8px 0;color:#9CA3AF;border-bottom:1px solid #1E2128;">E-mail</td><td style="padding:8px 0;color:#FFFFFF;text-align:right;border-bottom:1px solid #1E2128;">${escapeHtml(input.customerEmail)}</td></tr>
    <tr><td style="padding:8px 0;color:#9CA3AF;">Téléphone / WhatsApp</td><td style="padding:8px 0;color:#FFFFFF;text-align:right;">${escapeHtml(input.customerPhone)}</td></tr>
  </table>
  ${
    whatsappUrl
      ? `<a href="${whatsappUrl}" style="display:inline-block;background:#FFFFFF;color:#0A0B0D;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:10px;">Envoyer les accès sur WhatsApp →</a>`
      : ""
  }
  <p style="color:#6B7280;font-size:12px;margin-top:24px;">Notification automatique envoyée par cinekinpremium.live après confirmation OPTGateway.</p>
</div>`;

  const text = [
    `${prefix}Nouveau paiement confirmé sur Ciné Kin Premium`,
    `Référence : ${input.merchantTransactionId}`,
    `Commande : #${input.orderId} (${input.planType === "reseller" ? "Revendeur" : "Client"})`,
    `Formule : ${input.planName}`,
    `Montant : ${formattedAmount}`,
    `Client : ${input.customerName}`,
    `E-mail : ${input.customerEmail}`,
    `Téléphone / WhatsApp : ${input.customerPhone}`,
    whatsappUrl ? `WhatsApp direct : ${whatsappUrl}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const result = await binding.send({
      to,
      from: { name: "Ciné Kin Premium", email: from },
      replyTo: input.customerEmail || "support@cinekinpremium.live",
      subject,
      html,
      text,
    });

    logEvent("info", "email_alert_sent", {
      kind: "payment_confirmed",
      merchantTransactionId: input.merchantTransactionId,
      messageId: result.messageId,
    });
    return { sent: true, messageId: result.messageId };
  } catch (error) {
    logEvent("warn", "email_alert_failed", {
      kind: "payment_confirmed",
      merchantTransactionId: input.merchantTransactionId,
      ...errorSummary(error),
    });
    return { sent: false };
  }
}

/**
 * Sends a lightweight alert when a new visitor subscribes to the newsletter.
 * Always fail-safe.
 */
export async function sendNewsletterSubscriberAlert(
  subscriberEmail: string,
  emailBindingOverride?: SendEmail
): Promise<{ sent: boolean; messageId?: string }> {
  const binding = resolveEmailBinding(emailBindingOverride);
  const to = env.alertEmailTo;
  const from = env.alertEmailFrom;

  if (!binding || !to || !from) {
    return { sent: false };
  }

  const subject = `Nouvel abonné Newsletter — ${subscriberEmail}`;
  const html = `<div style="font-family:Inter,Arial,sans-serif;background:#0A0B0D;color:#F6F4EF;padding:24px;border-radius:12px;max-width:520px;margin:0 auto;border:1px solid #262930;">
  <p style="color:#C8AA6E;font-size:11px;letter-spacing:2px;text-transform:uppercase;margin:0 0 8px;">Ciné Kin Premium · Newsletter</p>
  <h2 style="font-size:18px;margin:0 0 12px;color:#FFFFFF;">Nouvelle inscription Newsletter</h2>
  <p style="font-size:14px;color:#E5E7EB;margin:0;">Adresse enregistrée : <strong>${escapeHtml(subscriberEmail)}</strong></p>
</div>`;
  const text = `Nouvelle inscription à la newsletter Ciné Kin Premium : ${subscriberEmail}`;

  try {
    const result = await binding.send({
      to,
      from: { name: "Ciné Kin Premium", email: from },
      replyTo: subscriberEmail,
      subject,
      html,
      text,
    });
    logEvent("info", "email_alert_sent", {
      kind: "newsletter_subscribed",
      messageId: result.messageId,
    });
    return { sent: true, messageId: result.messageId };
  } catch (error) {
    logEvent("warn", "email_alert_failed", {
      kind: "newsletter_subscribed",
      ...errorSummary(error),
    });
    return { sent: false };
  }
}
