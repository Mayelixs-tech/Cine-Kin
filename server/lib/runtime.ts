import { AsyncLocalStorage } from "node:async_hooks";
import type { D1Database, Fetcher } from "@cloudflare/workers-types";

export type CloudflareBindings = {
  DB?: D1Database;
  ASSETS?: Fetcher;
  NODE_ENV?: string;
  APP_ID?: string;
  APP_SECRET?: string;
  APP_BASE_URL?: string;
  SESSION_SECRET?: string;
  ENCRYPTION_KEY?: string;
  ADMIN_PASSWORD?: string;
  KIMI_AUTH_URL?: string;
  KIMI_OPEN_URL?: string;
  KIMI_TOKEN_ISSUER?: string;
  KIMI_OAUTH_PKCE?: string;
  OWNER_UNION_ID?: string;
  TRUST_PROXY?: string;
  TRUST_PROXY_HOPS?: string;
  RATE_LIMIT_STORE?: string;
  CINETPAY_API_KEY?: string;
  CINETPAY_API_PASSWORD?: string;
  CINETPAY_BASE_URL?: string;
  CINETPAY_CURRENCY?: string;
  CINETPAY_USD_TO_CDF_RATE?: string;
  CINETPAY_RELAY_URL?: string;
  CINETPAY_RELAY_SECRET?: string;
  OPTGATEWAY_API_KEY?: string;
  OPTGATEWAY_KEY?: string;
  OPTGATEWAY_WEBHOOK_SECRET?: string;
  OPTGATEWAY_BASE_URL?: string;
  OPTGATEWAY_CURRENCY?: string;
  OPTGATEWAY_METHODS?: string;
  OPTGATEWAY_WALLET?: string;
  USD_TO_CDF_RATE?: string;
};

const bindingsStorage = new AsyncLocalStorage<CloudflareBindings>();

export function runWithBindings<T>(
  bindings: CloudflareBindings | undefined,
  fn: () => T
): T {
  return bindingsStorage.run(bindings ?? {}, fn);
}

export function getBindings(): CloudflareBindings | undefined {
  return bindingsStorage.getStore();
}

export function getRuntimeVar(name: keyof CloudflareBindings): string | undefined {
  const fromBindings = bindingsStorage.getStore()?.[name];
  if (typeof fromBindings === "string") return fromBindings;
  if (typeof process !== "undefined" && process.env) {
    return process.env[name];
  }
  return undefined;
}
