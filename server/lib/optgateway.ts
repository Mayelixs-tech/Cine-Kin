import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type InternalPaymentStatus =
  | "initiated"
  | "pending"
  | "accepted"
  | "refused"
  | "expired"
  | "cancelled";

/**
 * Generates a unique, URL-safe merchant transaction reference (`CKP` + 21 hex
 * chars = 24 chars, globally unique and collision-free).
 */
export function generateMerchantTransactionId(): string {
  const randomHex = randomBytes(11).toString("hex").toUpperCase().slice(0, 21);
  return `CKP${randomHex}`;
}

export const OPTGATEWAY_DEFAULT_BASE_URL = "https://pay.optgateway.com";
export const OPTGATEWAY_DEFAULT_METHODS = [
  "illicocash",
  "mobile_money",
  "card",
  "pepele",
] as const;

const ALLOWED_OPTGATEWAY_HOSTS = new Set(["pay.optgateway.com"]);
const DEFAULT_TIMEOUT_MS = 15_000;
const WEBHOOK_TOLERANCE_SECONDS = 300;
const VALID_METHODS = new Set<string>(OPTGATEWAY_DEFAULT_METHODS);

export type OptGatewayMethod = (typeof OPTGATEWAY_DEFAULT_METHODS)[number];

export class OptGatewayError extends Error {
  readonly statusCode: number;
  readonly apiCode?: string;
  readonly details?: unknown;

  constructor(
    message: string,
    options: {
      statusCode: number;
      apiCode?: string;
      details?: unknown;
    }
  ) {
    super(message);
    this.name = "OptGatewayError";
    this.statusCode = options.statusCode;
    this.apiCode = options.apiCode;
    this.details = options.details;
  }
}

export interface OptGatewayClientConfig {
  apiKey: string;
  baseUrl?: string;
  defaultMethods?: readonly string[];
  wallet?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export interface OptGatewayCreateSessionParams {
  amount: number | string;
  currency: "USD" | "CDF";
  reference: string;
  description?: string;
  methods?: readonly string[];
  wallet?: string;
  returnUrl: string;
  cancelUrl?: string;
  customerPhone?: string;
  metadata?: Record<string, string | number | boolean>;
  expiresInMinutes?: number;
}

export interface OptGatewaySessionResult {
  id: string;
  url: string;
  status: string;
  amount: string;
  currency: string;
  reference: string;
  methods?: string[];
  paymentStatus?: string;
  convertedFrom?: {
    amount: string | number;
    currency: string;
    rate?: number;
  } | null;
}

export interface OptGatewayClient {
  readonly mode: "sandbox" | "production";
  readonly baseUrl: string;
  listPaymentMethods(): Promise<string[]>;
  createCheckoutSession(
    params: OptGatewayCreateSessionParams
  ): Promise<OptGatewaySessionResult>;
  retrieveCheckoutSession(sessionId: string): Promise<OptGatewaySessionResult>;
}

export function resolveOptGatewayBaseUrl(
  apiKey: string,
  explicitBaseUrl?: string
): string {
  const candidate = explicitBaseUrl?.trim() || OPTGATEWAY_DEFAULT_BASE_URL;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new OptGatewayError("URL de base OPTGateway invalide.", {
      statusCode: 500,
    });
  }

  if (parsed.protocol !== "https:") {
    throw new OptGatewayError("URL OPTGateway doit utiliser HTTPS.", {
      statusCode: 500,
    });
  }

  if (!ALLOWED_OPTGATEWAY_HOSTS.has(parsed.hostname)) {
    throw new OptGatewayError(
      "URL OPTGateway non autorisée (seul pay.optgateway.com est accepté).",
      { statusCode: 500 }
    );
  }

  if (!apiKey.trim()) {
    throw new OptGatewayError("Clé API OPTGateway manquante.", {
      statusCode: 500,
    });
  }

  return parsed.origin;
}

export function parseOptGatewayMethods(raw?: string): string[] {
  if (!raw?.trim()) return [];
  const items = raw
    .split(/[,\s]+/)
    .map(item => item.trim().toLowerCase())
    .filter(item => VALID_METHODS.has(item));
  return Array.from(new Set(items));
}

export function mapOptGatewayStatus(
  status: string | undefined,
  paymentStatus?: string
): InternalPaymentStatus {
  const normalized = (paymentStatus || status || "").trim().toLowerCase();
  if (
    normalized === "completed" ||
    normalized === "succeeded" ||
    normalized === "paid"
  ) {
    return "accepted";
  }
  if (normalized === "failed" || normalized === "refunded") {
    return "refused";
  }
  if (normalized === "expired") {
    return "expired";
  }
  if (normalized === "cancelled" || normalized === "canceled") {
    return "cancelled";
  }
  return "pending";
}

function parseJsonSafe(raw: string): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function extractAvailableMethods(details: unknown): string[] {
  if (!details || typeof details !== "object") return [];
  const record = details as Record<string, unknown>;
  const list = record.available_methods;
  if (!Array.isArray(list)) return [];
  return list
    .map(item => {
      if (typeof item === "string") return item.trim().toLowerCase();
      if (item && typeof item === "object") {
        const entry = item as Record<string, unknown>;
        const code = entry.method ?? entry.code ?? entry.id;
        return typeof code === "string" ? code.trim().toLowerCase() : "";
      }
      return "";
    })
    .filter(Boolean);
}

function extractPaymentMethodsList(payload: unknown): string[] {
  const rawList = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object"
      ? ((payload as Record<string, unknown>).data ??
        (payload as Record<string, unknown>).methods ??
        (payload as Record<string, unknown>).payment_methods)
      : null;

  if (!Array.isArray(rawList)) return [];

  const result: string[] = [];
  for (const item of rawList) {
    if (typeof item === "string") {
      const normalized = item.trim().toLowerCase();
      if (normalized) result.push(normalized);
      continue;
    }
    if (item && typeof item === "object") {
      const entry = item as Record<string, unknown>;
      const active =
        entry.active !== false &&
        entry.enabled !== false &&
        entry.available !== false;
      if (!active) continue;
      const code = entry.method ?? entry.code ?? entry.id;
      if (typeof code === "string" && code.trim()) {
        result.push(code.trim().toLowerCase());
      }
    }
  }
  return Array.from(new Set(result));
}

function parseSessionPayload(
  payload: Record<string, unknown>,
  fallbackReference = ""
): OptGatewaySessionResult {
  const source =
    payload.data && typeof payload.data === "object"
      ? (payload.data as Record<string, unknown>)
      : payload;

  const id = typeof source.id === "string" ? source.id : "";
  const url = typeof source.url === "string" ? source.url : "";
  const status = typeof source.status === "string" ? source.status : "open";
  const amount =
    typeof source.amount === "string" || typeof source.amount === "number"
      ? String(source.amount)
      : "0";
  const currency =
    typeof source.currency === "string" ? source.currency.toUpperCase() : "USD";
  const reference =
    typeof source.reference === "string" ? source.reference : fallbackReference;

  const nestedPayment =
    source.payment && typeof source.payment === "object"
      ? (source.payment as Record<string, unknown>)
      : null;
  const paymentStatus =
    typeof source.payment_status === "string"
      ? source.payment_status
      : typeof nestedPayment?.status === "string"
        ? nestedPayment.status
        : undefined;

  const convertedRaw =
    source.converted_from && typeof source.converted_from === "object"
      ? (source.converted_from as Record<string, unknown>)
      : nestedPayment?.converted_from &&
          typeof nestedPayment.converted_from === "object"
        ? (nestedPayment.converted_from as Record<string, unknown>)
        : null;

  const convertedFrom =
    convertedRaw &&
    (typeof convertedRaw.amount === "string" ||
      typeof convertedRaw.amount === "number") &&
    typeof convertedRaw.currency === "string"
      ? {
          amount: convertedRaw.amount,
          currency: convertedRaw.currency.toUpperCase(),
          rate:
            typeof convertedRaw.rate === "number"
              ? convertedRaw.rate
              : undefined,
        }
      : null;

  const methods = Array.isArray(source.methods)
    ? source.methods.filter((m): m is string => typeof m === "string")
    : undefined;

  return {
    id,
    url,
    status,
    amount,
    currency,
    reference,
    methods,
    paymentStatus,
    convertedFrom,
  };
}

export function createOptGatewayClient(
  config: OptGatewayClientConfig
): OptGatewayClient {
  const apiKey = config.apiKey.trim();
  const baseUrl = resolveOptGatewayBaseUrl(apiKey, config.baseUrl);
  const fetchImpl = config.fetchImpl ?? fetch;
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const mode: "sandbox" | "production" = apiKey.startsWith("sk_test_")
    ? "sandbox"
    : "production";

  async function requestJson(
    path: string,
    init: { method: "GET" | "POST"; body?: Record<string, unknown> }
  ): Promise<Record<string, unknown>> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
        "User-Agent": "CineKinPremium/1.0 (+https://cinekinpremium.live)",
      };
      if (init.body) {
        headers["Content-Type"] = "application/json";
      }

      const response = await fetchImpl(`${baseUrl}${path}`, {
        method: init.method,
        headers,
        body: init.body ? JSON.stringify(init.body) : undefined,
        signal: controller.signal,
      });

      const text = await response.text();
      const parsed = parseJsonSafe(text);

      if (!response.ok) {
        const errObj =
          parsed.error && typeof parsed.error === "object"
            ? (parsed.error as Record<string, unknown>)
            : null;
        const apiCode =
          typeof errObj?.code === "string"
            ? errObj.code
            : typeof parsed.code === "string"
              ? parsed.code
              : undefined;
        const apiMessage =
          typeof errObj?.message === "string"
            ? errObj.message
            : typeof parsed.message === "string"
              ? parsed.message
              : `Erreur OPTGateway (HTTP ${response.status}).`;
        const details = errObj?.details ?? parsed.details;

        throw new OptGatewayError(apiMessage, {
          statusCode: response.status,
          apiCode,
          details,
        });
      }

      return parsed;
    } catch (error) {
      if (error instanceof OptGatewayError) throw error;
      if (error instanceof Error && error.name === "AbortError") {
        throw new OptGatewayError(
          "Délai d'attente dépassé lors de la communication avec OPTGateway.",
          { statusCode: 504 }
        );
      }
      throw new OptGatewayError(
        "Impossible de joindre la passerelle de paiement OPTGateway.",
        { statusCode: 502 }
      );
    } finally {
      clearTimeout(timer);
    }
  }

  async function listPaymentMethods(): Promise<string[]> {
    const data = await requestJson("/v1/payment-methods", { method: "GET" });
    return extractPaymentMethodsList(data);
  }

  async function submitCheckoutSession(
    params: OptGatewayCreateSessionParams,
    methods: readonly string[]
  ): Promise<OptGatewaySessionResult> {
    const body: Record<string, unknown> = {
      amount: String(params.amount),
      currency: params.currency,
      reference: params.reference,
      methods: Array.from(methods),
      return_url: params.returnUrl,
    };

    if (params.description) body.description = params.description;
    if (params.cancelUrl) body.cancel_url = params.cancelUrl;
    if (params.wallet || config.wallet) {
      body.wallet = params.wallet || config.wallet;
    }
    if (params.customerPhone) {
      body.customer = { phone: params.customerPhone };
    }
    if (params.metadata) body.metadata = params.metadata;
    if (params.expiresInMinutes) {
      body.expires_in_minutes = params.expiresInMinutes;
    }

    const data = await requestJson("/v1/checkout/sessions", {
      method: "POST",
      body,
    });
    const session = parseSessionPayload(data, params.reference);

    if (!session.id || !session.url || !session.url.startsWith("https://")) {
      throw new OptGatewayError(
        "OPTGateway n'a pas renvoyé d'URL de paiement sécurisée.",
        { statusCode: 502 }
      );
    }

    return session;
  }

  return {
    mode,
    baseUrl,
    listPaymentMethods,

    async createCheckoutSession(
      params: OptGatewayCreateSessionParams
    ): Promise<OptGatewaySessionResult> {
      let methods: string[] =
        params.methods && params.methods.length > 0
          ? Array.from(params.methods)
          : config.defaultMethods && config.defaultMethods.length > 0
            ? Array.from(config.defaultMethods)
            : [];

      if (methods.length === 0) {
        try {
          const activeMethods = await listPaymentMethods();
          methods =
            activeMethods.length > 0
              ? activeMethods
              : Array.from(OPTGATEWAY_DEFAULT_METHODS);
        } catch {
          methods = Array.from(OPTGATEWAY_DEFAULT_METHODS);
        }
      }

      try {
        return await submitCheckoutSession(params, methods);
      } catch (error) {
        if (
          error instanceof OptGatewayError &&
          (error.apiCode === "method_not_available" ||
            error.apiCode === "method_paused")
        ) {
          const fallbackMethods = extractAvailableMethods(error.details);
          if (fallbackMethods.length > 0) {
            return await submitCheckoutSession(params, fallbackMethods);
          }
        }
        throw error;
      }
    },

    async retrieveCheckoutSession(
      sessionId: string
    ): Promise<OptGatewaySessionResult> {
      const data = await requestJson(
        `/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
        { method: "GET" }
      );
      return parseSessionPayload(data);
    },
  };
}

/**
 * Verifies the `OPTGateway-Signature` webhook header (`t=<unix>,v1=<hex>`)
 * using HMAC-SHA256 over `${timestamp}.${rawBody}` with constant-time compare
 * and a 5-minute replay window, matching OPTGateway's official specification.
 */
export function verifyOptGatewayWebhookSignature(
  rawBody: string,
  signatureHeader: string | undefined | null,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000)
): boolean {
  if (!signatureHeader || !secret) return false;

  let timestampRaw = "";
  const signatures: string[] = [];

  for (const segment of signatureHeader.split(",")) {
    const trimmed = segment.trim();
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (key === "t" && !timestampRaw) {
      timestampRaw = value;
    } else if (key === "v1" && value) {
      signatures.push(value);
    }
  }

  if (!timestampRaw || signatures.length === 0) return false;
  if (!/^\d+$/.test(timestampRaw)) return false;

  const timestamp = Number(timestampRaw);
  if (!Number.isFinite(timestamp)) return false;
  if (Math.abs(nowSeconds - timestamp) > WEBHOOK_TOLERANCE_SECONDS) {
    return false;
  }

  const expectedHex = createHmac("sha256", secret)
    .update(`${timestampRaw}.${rawBody}`)
    .digest("hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");

  for (const candidate of signatures) {
    if (!/^[a-fA-F0-9]{64}$/.test(candidate)) continue;
    const candidateBuf = Buffer.from(candidate, "hex");
    if (
      candidateBuf.length === expectedBuf.length &&
      timingSafeEqual(candidateBuf, expectedBuf)
    ) {
      return true;
    }
  }

  return false;
}
