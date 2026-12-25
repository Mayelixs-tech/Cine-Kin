import { getRuntimeVar, type CloudflareBindings } from "./runtime";

type EnvKey = Exclude<keyof CloudflareBindings, "DB" | "ASSETS">;

function readVar(
  name: EnvKey,
  override?: Record<string, string | undefined>
): string | undefined {
  if (override && name in override) return override[name];
  return getRuntimeVar(name);
}

function booleanValue(
  value: string | undefined,
  defaultValue: boolean
): boolean {
  if (value === undefined || value === "") return defaultValue;
  return !["0", "false", "no", "off"].includes(value.toLowerCase());
}

function positiveInteger(
  name: EnvKey,
  raw: string | undefined,
  defaultValue: number
): number {
  if (!raw) return defaultValue;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${name} must be a positive integer`);
  }
  return value;
}

export type ResolvedEnv = {
  isProduction: boolean;
  appId: string;
  appSecret: string;
  kimiAuthUrl: string;
  kimiOpenUrl: string;
  kimiTokenIssuer: string;
  kimiOauthPkce: boolean;
  appBaseUrl: string;
  trustProxy: boolean;
  trustProxyHops: number;
  rateLimitStore: "memory" | "database";
  ownerUnionId: string;
  sessionSecret: string;
  encryptionKey: string;
  adminPassword: string;
  cinetpayApiKey: string;
  cinetpayApiPassword: string;
  cinetpayBaseUrl: string;
  cinetpayCurrency: "USD" | "CDF" | "XOF" | "XAF" | "GNF";
  cinetpayUsdToCdfRate: number;
  cinetpayRelayUrl: string;
  cinetpayRelaySecret: string;
  optgatewayKey: string;
  optgatewayWebhookSecret: string;
  optgatewayBaseUrl: string;
  optgatewayCurrency: "USD" | "CDF";
  optgatewayMethods: string;
  optgatewayWallet: string;
  usdToCdfRate: number;
};

export function resolveEnv(
  override?: Record<string, string | undefined>
): ResolvedEnv {
  const isProduction = readVar("NODE_ENV", override) === "production";

  function dedicatedSecret(name: EnvKey, developmentFallback = ""): string {
    const value = readVar(name, override)?.trim();
    if (value) {
      if (isProduction && value.length < 32) {
        throw new Error(`${name} must contain at least 32 characters`);
      }
      return value;
    }
    if (!isProduction && developmentFallback) return developmentFallback;
    if (isProduction) {
      throw new Error(`Missing required environment variable: ${name}`);
    }
    return "";
  }

  function resolveRateLimitStore(): "memory" | "database" {
    const value = readVar("RATE_LIMIT_STORE", override)?.trim().toLowerCase();
    if (!value) return isProduction ? "database" : "memory";
    if (value === "memory" || value === "database") return value;
    throw new Error("RATE_LIMIT_STORE must be either memory or database");
  }

  const oauthClientSecret = readVar("APP_SECRET", override)?.trim() ?? "";
  const sessionSigningSecret = dedicatedSecret(
    "SESSION_SECRET",
    oauthClientSecret
  );
  const dataEncryptionKey = dedicatedSecret(
    "ENCRYPTION_KEY",
    oauthClientSecret
  );

  if (isProduction) {
    const configuredSecrets = [
      oauthClientSecret,
      sessionSigningSecret,
      dataEncryptionKey,
    ].filter(Boolean);
    if (new Set(configuredSecrets).size !== configuredSecrets.length) {
      throw new Error(
        "APP_SECRET, SESSION_SECRET and ENCRYPTION_KEY must use distinct values"
      );
    }
  }

  return {
    isProduction,
    appId: readVar("APP_ID", override) ?? "",
    appSecret: oauthClientSecret,
    kimiAuthUrl: readVar("KIMI_AUTH_URL", override) ?? "",
    kimiOpenUrl: readVar("KIMI_OPEN_URL", override) ?? "",
    kimiTokenIssuer: readVar("KIMI_TOKEN_ISSUER", override) ?? "",
    kimiOauthPkce: booleanValue(readVar("KIMI_OAUTH_PKCE", override), true),
    appBaseUrl: readVar("APP_BASE_URL", override) ?? "",
    // On Cloudflare Workers every request enters through Cloudflare's edge proxy.
    trustProxy: booleanValue(readVar("TRUST_PROXY", override), isProduction),
    trustProxyHops: positiveInteger(
      "TRUST_PROXY_HOPS",
      readVar("TRUST_PROXY_HOPS", override),
      1
    ),
    rateLimitStore: resolveRateLimitStore(),
    ownerUnionId: readVar("OWNER_UNION_ID", override) ?? "",
    sessionSecret: sessionSigningSecret,
    encryptionKey: dataEncryptionKey,
    adminPassword: readVar("ADMIN_PASSWORD", override) ?? "",
    cinetpayApiKey: readVar("CINETPAY_API_KEY", override)?.trim() ?? "",
    cinetpayApiPassword:
      readVar("CINETPAY_API_PASSWORD", override)?.trim() ?? "",
    cinetpayBaseUrl: readVar("CINETPAY_BASE_URL", override)?.trim() ?? "",
    cinetpayCurrency: (() => {
      const raw = (
        readVar("CINETPAY_CURRENCY", override)?.trim() || "USD"
      ).toUpperCase();
      if (
        raw === "USD" ||
        raw === "CDF" ||
        raw === "XOF" ||
        raw === "XAF" ||
        raw === "GNF"
      ) {
        return raw;
      }
      throw new Error("CINETPAY_CURRENCY must be one of USD, CDF, XOF, XAF, GNF");
    })(),
    cinetpayUsdToCdfRate: positiveInteger(
      "CINETPAY_USD_TO_CDF_RATE",
      readVar("CINETPAY_USD_TO_CDF_RATE", override),
      2400
    ),
    cinetpayRelayUrl: readVar("CINETPAY_RELAY_URL", override)?.trim() ?? "",
    cinetpayRelaySecret:
      readVar("CINETPAY_RELAY_SECRET", override)?.trim() ?? "",
    optgatewayKey:
      readVar("OPTGATEWAY_API_KEY", override)?.trim() ||
      readVar("OPTGATEWAY_KEY", override)?.trim() ||
      "",
    optgatewayWebhookSecret:
      readVar("OPTGATEWAY_WEBHOOK_SECRET", override)?.trim() ?? "",
    optgatewayBaseUrl: readVar("OPTGATEWAY_BASE_URL", override)?.trim() ?? "",
    optgatewayCurrency: (() => {
      const raw = (
        readVar("OPTGATEWAY_CURRENCY", override)?.trim() || "USD"
      ).toUpperCase();
      if (raw === "USD" || raw === "CDF") {
        return raw;
      }
      throw new Error("OPTGATEWAY_CURRENCY must be either USD or CDF");
    })(),
    optgatewayMethods: readVar("OPTGATEWAY_METHODS", override)?.trim() ?? "",
    optgatewayWallet: readVar("OPTGATEWAY_WALLET", override)?.trim() ?? "",
    usdToCdfRate: positiveInteger(
      "USD_TO_CDF_RATE",
      readVar("USD_TO_CDF_RATE", override) ||
        readVar("CINETPAY_USD_TO_CDF_RATE", override),
      2400
    ),
  };
}

// Validate immediately when running directly under Node with NODE_ENV=production
// (e.g. unit tests or CLI). On Cloudflare Workers, bindings are passed per request
// via c.env and validated through `env` / `resolveEnv`.
if (
  typeof process !== "undefined" &&
  process.env?.NODE_ENV === "production"
) {
  resolveEnv();
}

export const env: ResolvedEnv = new Proxy({} as ResolvedEnv, {
  get(_target, prop: keyof ResolvedEnv) {
    return resolveEnv()[prop];
  },
});

export function isKimiOAuthConfigured(): boolean {
  const current = resolveEnv();
  return Boolean(
    current.appId &&
      current.appSecret &&
      current.kimiAuthUrl &&
      current.kimiOpenUrl &&
      (!current.isProduction || current.appBaseUrl)
  );
}

export function isOptGatewayConfigured(
  override?: Record<string, string | undefined>
): boolean {
  const current = resolveEnv(override);
  return Boolean(current.optgatewayKey);
}

export function getOptGatewayMode(
  override?: Record<string, string | undefined>
): "sandbox" | "production" | "disabled" {
  const current = resolveEnv(override);
  if (!current.optgatewayKey) return "disabled";
  if (current.optgatewayKey.startsWith("sk_test_")) return "sandbox";
  return "production";
}

export function isCinetPayConfigured(
  override?: Record<string, string | undefined>
): boolean {
  const current = resolveEnv(override);
  return Boolean(current.cinetpayApiKey && current.cinetpayApiPassword);
}

export function getCinetPayMode(
  override?: Record<string, string | undefined>
): "sandbox" | "production" | "disabled" {
  const current = resolveEnv(override);
  if (!current.cinetpayApiKey || !current.cinetpayApiPassword) {
    return "disabled";
  }
  if (
    current.cinetpayApiKey.startsWith("sk_test_") ||
    current.cinetpayBaseUrl.includes("api.cinetpay.net")
  ) {
    return "sandbox";
  }
  return "production";
}

export function getActivePaymentProvider(
  override?: Record<string, string | undefined>
): "optgateway" | "cinetpay" | "none" {
  if (isOptGatewayConfigured(override)) return "optgateway";
  if (isCinetPayConfigured(override)) return "cinetpay";
  return "none";
}

export function getActivePaymentMode(
  override?: Record<string, string | undefined>
): "sandbox" | "production" | "disabled" {
  const provider = getActivePaymentProvider(override);
  if (provider === "optgateway") return getOptGatewayMode(override);
  if (provider === "cinetpay") return getCinetPayMode(override);
  return "disabled";
}

export function getActivePaymentCurrency(
  override?: Record<string, string | undefined>
): "USD" | "CDF" {
  const current = resolveEnv(override);
  const provider = getActivePaymentProvider(override);
  if (provider === "optgateway") {
    return current.optgatewayCurrency;
  }
  return current.cinetpayCurrency === "CDF" ? "CDF" : "USD";
}
