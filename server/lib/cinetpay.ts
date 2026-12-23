import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

export const CINETPAY_SANDBOX_BASE_URL = "https://api.cinetpay.net";
export const CINETPAY_PRODUCTION_BASE_URL = "https://api.cinetpay.co";

const ALLOWED_CINETPAY_HOSTS = new Set([
  "api.cinetpay.net",
  "api.cinetpay.co",
]);

const TOKEN_TTL_MS = 20 * 60 * 60 * 1000; // 20h (< 24h CinetPay JWT lifetime)
const REQUEST_TIMEOUT_MS = 15_000;
const RELAY_REQUEST_TIMEOUT_MS = 25_000; // accommodates cold starts on Render Free tier

export type CinetPayCurrency = "USD" | "CDF" | "XOF" | "XAF" | "GNF";

export type InternalPaymentStatus =
  | "initiated"
  | "pending"
  | "accepted"
  | "refused"
  | "expired"
  | "cancelled";

export interface CinetPayConfig {
  apiKey: string;
  apiPassword: string;
  baseUrl?: string;
  relayUrl?: string;
  relaySecret?: string;
}

export interface CinetPayInitRequest {
  currency: CinetPayCurrency;
  merchantTransactionId: string;
  amount: number;
  lang: "fr" | "en";
  designation: string;
  clientEmail: string;
  clientFirstName: string;
  clientLastName: string;
  clientPhoneNumber?: string;
  successUrl: string;
  failedUrl: string;
  notifyUrl: string;
}

export interface CinetPayInitResponse {
  code: number;
  status: string;
  paymentToken: string;
  notifyToken: string;
  transactionId: string;
  merchantTransactionId: string;
  paymentUrl: string;
}

export interface CinetPayStatusResponse {
  code: number;
  status: string;
  merchantTransactionId: string;
  transactionId: string;
  user?: {
    name: string;
    email: string;
    phoneNumber: string;
  };
}

export interface CinetPayWebhookPayload {
  notifyToken: string;
  merchantTransactionId: string;
  transactionId: string;
}

export class CinetPayError extends Error {
  readonly apiCode?: number;
  readonly apiStatus?: string;
  readonly httpStatus?: number;

  constructor(
    message: string,
    apiCode?: number,
    apiStatus?: string,
    httpStatus?: number
  ) {
    super(message);
    this.name = "CinetPayError";
    this.apiCode = apiCode;
    this.apiStatus = apiStatus;
    this.httpStatus = httpStatus;
  }
}

// Per-isolate JWT cache (no timers/setInterval — safe on Cloudflare Workers).
const tokenCache = new Map<string, { token: string; expiresAt: number }>();

export function clearCinetPayTokenCache(): void {
  tokenCache.clear();
}

export function resolveCinetPayBaseUrl(
  apiKey: string,
  overrideBaseUrl?: string
): string {
  const candidate = overrideBaseUrl?.trim()
    ? overrideBaseUrl.trim().replace(/\/+$/, "")
    : apiKey.startsWith("sk_test_")
      ? CINETPAY_SANDBOX_BASE_URL
      : CINETPAY_PRODUCTION_BASE_URL;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new CinetPayError("Configuration CinetPay invalide (baseUrl).");
  }

  if (parsed.protocol !== "https:" || !ALLOWED_CINETPAY_HOSTS.has(parsed.hostname)) {
    throw new CinetPayError(
      "URL CinetPay non autorisée (seuls api.cinetpay.net et api.cinetpay.co sont acceptés)."
    );
  }

  // Prevent accidentally sending sandbox keys to production or vice versa.
  if (apiKey.startsWith("sk_test_") && parsed.hostname === "api.cinetpay.co") {
    throw new CinetPayError(
      "Une clé sandbox (sk_test_) ne peut pas être utilisée contre l'API de production."
    );
  }
  if (apiKey.startsWith("sk_live_") && parsed.hostname === "api.cinetpay.net") {
    throw new CinetPayError(
      "Une clé production (sk_live_) ne peut pas être utilisée contre l'API sandbox."
    );
  }

  return `${parsed.protocol}//${parsed.host}`;
}

/**
 * Generates an unguessable merchant_transaction_id (24 chars, <= 30 char limit,
 * ~84 bits of cryptographic entropy). Must only be called inside a request
 * handler, never at module top-level (Cloudflare Workers global scope rule).
 */
export function generateMerchantTransactionId(): string {
  const hex = randomBytes(11).toString("hex").slice(0, 21).toUpperCase();
  return `CKP${hex}`;
}

/**
 * Constant-time verification of CinetPay's per-transaction notify_token.
 */
export function verifyNotifyToken(
  expectedToken: string | null | undefined,
  receivedToken: string | null | undefined
): boolean {
  if (!expectedToken || !receivedToken) return false;
  const expectedBuf = Buffer.from(expectedToken, "utf8");
  const receivedBuf = Buffer.from(receivedToken, "utf8");
  if (expectedBuf.length !== receivedBuf.length) return false;
  return timingSafeEqual(expectedBuf, receivedBuf);
}

/**
 * Parses and validates the JSON body received on /api/payments/cinetpay/notify.
 */
export function parseCinetPayWebhook(
  body: unknown
): CinetPayWebhookPayload | null {
  if (!body || typeof body !== "object") return null;
  const raw = body as Record<string, unknown>;
  const notifyToken =
    typeof raw.notify_token === "string" ? raw.notify_token.trim() : "";
  const merchantTransactionId =
    typeof raw.merchant_transaction_id === "string"
      ? raw.merchant_transaction_id.trim()
      : "";
  const transactionId =
    typeof raw.transaction_id === "string" ? raw.transaction_id.trim() : "";

  if (!notifyToken || (!merchantTransactionId && !transactionId)) {
    return null;
  }

  return {
    notifyToken,
    merchantTransactionId,
    transactionId,
  };
}

/**
 * Maps CinetPay API Direct v1 statuses & codes onto our internal payment enum.
 */
export function mapCinetPayStatus(
  providerStatus: string | undefined,
  providerCode?: number
): InternalPaymentStatus {
  const normalized = (providerStatus || "").toUpperCase();
  if (normalized === "SUCCESS" || providerCode === 100) {
    return "accepted";
  }
  if (
    normalized === "EXPIRED" ||
    normalized === "OTP_EXPIRED" ||
    providerCode === 2003 ||
    providerCode === 2008
  ) {
    return "expired";
  }
  if (
    normalized === "FAILED" ||
    normalized === "INSUFFICIENT_BALANCE" ||
    normalized === "USER_IS_BLOCKED" ||
    normalized === "USER_NOT_FOUND" ||
    providerCode === 2010 ||
    providerCode === 2005 ||
    providerCode === 2006 ||
    providerCode === 2007
  ) {
    return "refused";
  }
  return "pending";
}

function isTokenInvalidError(err: unknown): boolean {
  if (!(err instanceof CinetPayError)) return false;
  return (
    err.httpStatus === 401 ||
    err.apiCode === 1002 ||
    err.apiCode === 1003 ||
    err.apiStatus === "EXPIRED_TOKEN" ||
    err.apiStatus === "INVALID_TOKEN"
  );
}

export interface CinetPayClient {
  initializePayment(req: CinetPayInitRequest): Promise<CinetPayInitResponse>;
  getPaymentStatus(identifier: string): Promise<CinetPayStatusResponse>;
}

export function resolveCinetPayRelayUrl(relayUrl: string): string {
  const trimmed = relayUrl.trim().replace(/\/+$/, "");
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new CinetPayError("CINETPAY_RELAY_URL invalide.");
  }

  const isLocalTest =
    parsed.protocol === "http:" &&
    (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost");

  if (parsed.protocol !== "https:" && !isLocalTest) {
    throw new CinetPayError("CINETPAY_RELAY_URL doit utiliser HTTPS.");
  }

  return `${parsed.protocol}//${parsed.host}${parsed.pathname.replace(/\/+$/, "")}`;
}

export function signCinetPayRelayRequest(params: {
  secret: string;
  timestamp: string;
  method: "GET" | "POST";
  path: string;
  target: string;
  body: string;
}): string {
  const bodyHash = createHash("sha256")
    .update(params.body, "utf8")
    .digest("hex");
  const canonical = `${params.timestamp}.${params.method}.${params.path}.${params.target}.${bodyHash}`;
  return createHmac("sha256", params.secret)
    .update(canonical, "utf8")
    .digest("hex");
}

export function createCinetPayClient(
  config: CinetPayConfig,
  fetchImpl: typeof globalThis.fetch = globalThis.fetch
): CinetPayClient {
  if (!config.apiKey || !config.apiPassword) {
    throw new CinetPayError(
      "Identifiants CinetPay manquants (CINETPAY_API_KEY / CINETPAY_API_PASSWORD)."
    );
  }

  const baseUrl = resolveCinetPayBaseUrl(config.apiKey, config.baseUrl);

  let relayUrl: string | undefined;
  let relaySecret: string | undefined;
  if (config.relayUrl?.trim()) {
    relayUrl = resolveCinetPayRelayUrl(config.relayUrl);
    const secret = config.relaySecret?.trim() ?? "";
    if (secret.length < 32) {
      throw new CinetPayError(
        "CINETPAY_RELAY_SECRET manquant ou trop court (32 caractères minimum) pour utiliser le relais."
      );
    }
    relaySecret = secret;
  }

  const cacheKey = createHash("sha256")
    .update(`${baseUrl}:${relayUrl ?? "direct"}:${config.apiKey}`)
    .digest("hex");

  async function requestJson(
    method: "GET" | "POST",
    path: string,
    body?: Record<string, unknown>,
    bearerToken?: string
  ): Promise<Record<string, unknown>> {
    const controller = new AbortController();
    const timeoutMs = relayUrl ? RELAY_REQUEST_TIMEOUT_MS : REQUEST_TIMEOUT_MS;
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const serializedBody = body ? JSON.stringify(body) : "";
      const headers: Record<string, string> = {
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": "CineKinPremium/1.0 (+https://cinekinpremium.live)",
      };
      if (bearerToken) {
        headers.Authorization = `Bearer ${bearerToken}`;
      }

      let requestUrl = `${baseUrl}${path}`;
      if (relayUrl && relaySecret) {
        const timestamp = String(Date.now());
        headers["X-Relay-Target"] = baseUrl;
        headers["X-Relay-Timestamp"] = timestamp;
        headers["X-Relay-Signature"] = signCinetPayRelayRequest({
          secret: relaySecret,
          timestamp,
          method,
          path,
          target: baseUrl,
          body: serializedBody,
        });
        requestUrl = `${relayUrl}${path}`;
      }

      const response = await fetchImpl(requestUrl, {
        method,
        headers,
        body: body ? serializedBody : undefined,
        signal: controller.signal,
      });

      const text = await response.text();
      let data: Record<string, unknown>;
      try {
        data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
      } catch {
        const cfMitigated = response.headers.get("cf-mitigated");
        const cfRay = response.headers.get("cf-ray");
        const titleMatch = text.match(/<title[^>]*>([^<]{1,80})<\/title>/i);
        const title = titleMatch?.[1]?.trim();
        const details = [
          `HTTP ${response.status}`,
          cfMitigated ? `cf-mitigated=${cfMitigated}` : null,
          title ? `title=${title}` : null,
          cfRay ? `cf-ray=${cfRay}` : null,
        ]
          .filter(Boolean)
          .join(", ");
        throw new CinetPayError(
          `Réponse CinetPay non-JSON (${details}).`,
          undefined,
          cfMitigated ? "WAF_BLOCKED" : "NON_JSON_RESPONSE",
          response.status
        );
      }

      const apiCode = typeof data.code === "number" ? data.code : undefined;
      const apiStatus =
        typeof data.status === "string" ? data.status : undefined;
      const description =
        typeof data.description === "string"
          ? data.description
          : typeof data.message === "string"
            ? data.message
            : undefined;

      // For status queries, terminal codes like 2010 (FAILED) or 2003 (EXPIRED)
      // can be returned with HTTP 200 — only throw on HTTP errors or auth/param errors.
      const isAuthOrServerError =
        response.status >= 400 ||
        apiCode === 1002 ||
        apiCode === 1003 ||
        apiCode === 1004 ||
        apiCode === 1005 ||
        apiCode === 2011 ||
        apiCode === -1;

      if (isAuthOrServerError) {
        throw new CinetPayError(
          description || `Erreur API CinetPay (${apiStatus ?? response.status}).`,
          apiCode,
          apiStatus,
          response.status
        );
      }

      return data;
    } catch (error) {
      if (error instanceof CinetPayError) throw error;
      if (error instanceof Error && error.name === "AbortError") {
        throw new CinetPayError("Délai dépassé lors de la communication avec CinetPay.");
      }
      throw new CinetPayError("Impossible de joindre la passerelle CinetPay.");
    } finally {
      clearTimeout(timeout);
    }
  }

  async function authenticate(forceRefresh = false): Promise<string> {
    if (!forceRefresh) {
      const cached = tokenCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.token;
      }
    } else {
      tokenCache.delete(cacheKey);
    }

    const data = await requestJson("POST", "/v1/oauth/login", {
      api_key: config.apiKey,
      api_password: config.apiPassword,
    });

    const token =
      typeof data.access_token === "string" ? data.access_token.trim() : "";
    if (!token) {
      throw new CinetPayError(
        "Authentification CinetPay refusée (access_token manquant)."
      );
    }

    tokenCache.set(cacheKey, {
      token,
      expiresAt: Date.now() + TOKEN_TTL_MS,
    });
    return token;
  }

  async function withBearer<T>(
    run: (token: string) => Promise<T>
  ): Promise<T> {
    const token = await authenticate(false);
    try {
      return await run(token);
    } catch (error) {
      if (isTokenInvalidError(error)) {
        const refreshed = await authenticate(true);
        return await run(refreshed);
      }
      throw error;
    }
  }

  return {
    async initializePayment(
      req: CinetPayInitRequest
    ): Promise<CinetPayInitResponse> {
      const payload: Record<string, unknown> = {
        currency: req.currency,
        merchant_transaction_id: req.merchantTransactionId,
        amount: req.amount,
        lang: req.lang,
        designation: req.designation,
        client_email: req.clientEmail,
        client_first_name: req.clientFirstName,
        client_last_name: req.clientLastName,
        success_url: req.successUrl,
        failed_url: req.failedUrl,
        notify_url: req.notifyUrl,
        channel: "PUSH",
      };
      if (req.clientPhoneNumber) {
        payload.client_phone_number = req.clientPhoneNumber;
      }

      const raw = await withBearer(token =>
        requestJson("POST", "/v1/payment", payload, token)
      );

      const nested =
        raw.data && typeof raw.data === "object"
          ? (raw.data as Record<string, unknown>)
          : undefined;
      const detailsObj =
        raw.details && typeof raw.details === "object"
          ? (raw.details as Record<string, unknown>)
          : undefined;

      const pickString = (...vals: unknown[]): string => {
        for (const v of vals) {
          if (typeof v === "string" && v.trim()) return v.trim();
        }
        return "";
      };

      const paymentUrl = pickString(raw.payment_url, nested?.payment_url);
      const paymentToken = pickString(raw.payment_token, nested?.payment_token);
      const notifyToken = pickString(raw.notify_token, nested?.notify_token);
      const transactionId = pickString(
        raw.transaction_id,
        nested?.transaction_id
      );
      const merchantTransactionId =
        pickString(raw.merchant_transaction_id, nested?.merchant_transaction_id) ||
        req.merchantTransactionId;

      if (!paymentUrl || !paymentUrl.startsWith("https://")) {
        const reason = pickString(
          raw.description,
          raw.message,
          detailsObj?.message,
          detailsObj?.status,
          raw.status
        );
        const codePart =
          typeof raw.code === "number" ? `code=${raw.code}` : null;
        const summary = [codePart, reason].filter(Boolean).join(" · ");
        throw new CinetPayError(
          summary
            ? `CinetPay n'a pas renvoyé d'URL de paiement (${summary}).`
            : "CinetPay n'a pas renvoyé d'URL de paiement valide.",
          typeof raw.code === "number" ? raw.code : undefined,
          typeof raw.status === "string" ? raw.status : undefined
        );
      }

      return {
        code: typeof raw.code === "number" ? raw.code : 200,
        status: typeof raw.status === "string" ? raw.status : "OK",
        paymentToken,
        notifyToken,
        transactionId,
        merchantTransactionId,
        paymentUrl,
      };
    },

    async getPaymentStatus(
      identifier: string
    ): Promise<CinetPayStatusResponse> {
      const raw = await withBearer(token =>
        requestJson(
          "GET",
          `/v1/payment/${encodeURIComponent(identifier)}`,
          undefined,
          token
        )
      );

      const userRaw =
        raw.user && typeof raw.user === "object"
          ? (raw.user as Record<string, unknown>)
          : undefined;

      return {
        code: typeof raw.code === "number" ? raw.code : 0,
        status: typeof raw.status === "string" ? raw.status : "PENDING",
        merchantTransactionId:
          typeof raw.merchant_transaction_id === "string"
            ? raw.merchant_transaction_id
            : "",
        transactionId:
          typeof raw.transaction_id === "string" ? raw.transaction_id : "",
        ...(userRaw
          ? {
              user: {
                name: typeof userRaw.name === "string" ? userRaw.name : "",
                email: typeof userRaw.email === "string" ? userRaw.email : "",
                phoneNumber:
                  typeof userRaw.phone_number === "string"
                    ? userRaw.phone_number
                    : "",
              },
            }
          : {}),
      };
    },
  };
}
