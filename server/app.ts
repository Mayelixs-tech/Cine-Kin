import { Hono } from "hono";
import type { Context } from "hono";
import { randomUUID } from "node:crypto";
import { bodyLimit } from "hono/body-limit";
import { secureHeaders } from "hono/secure-headers";
import { rateLimiter } from "hono-rate-limiter";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "./router";
import { createContext } from "./context";
import {
  createOAuthCallbackHandler,
  createOAuthStartHandler,
} from "./kimi/auth";
import { Paths } from "@contracts/constants";
import {
  hasAllowedOrigin,
  isSensitiveTrpcBatch,
  isSensitiveTrpcRequest,
  sensitiveProcedureKey,
} from "./lib/trpc-security";
import { env } from "./lib/env";
import { getTrustedClientIp } from "./lib/client-ip";
import { createRateLimitStore } from "./lib/database-rate-limit-store";
import { createReadinessHandler } from "./lib/health";
import { createOptGatewayWebhookHandler } from "./lib/optgateway-webhook";
import {
  createAppBootstrapHandler,
  createAppParentalVerifyHandler,
} from "./lib/app-device-api";
import { errorSummary, logEvent } from "./lib/observability";
import { runWithBindings, type CloudflareBindings } from "./lib/runtime";

type AppEnv = {
  Bindings: CloudflareBindings;
  Variables: { requestId: string };
};

// The Hono application, exported for Cloudflare Workers (`server/worker.ts`)
// and imported directly by Vitest security/API tests.
const app = new Hono<AppEnv>();

// Bind Cloudflare Workers env (including D1 `DB` and secrets) to the async
// request context so downstream modules (env, getDb, crypto, rate-limit) stay
// isolated per request without global mutable state.
app.use("*", (c, next) => runWithBindings(c.env, () => next()));

// Extract the client IP used as the rate-limiter key. On Cloudflare Workers,
// `cf-connecting-ip` is populated by the edge and cannot be spoofed by clients.
function getClientIp(c: Context<AppEnv>): string {
  return getTrustedClientIp({
    cfConnectingIp: c.req.header("cf-connecting-ip"),
    forwardedFor: c.req.header("x-forwarded-for"),
    trustProxy: env.trustProxy,
    trustedHops: env.trustProxyHops,
  });
}

// One correlation id per request, emitted both in the response and as JSON
// logs. Raw request bodies, cookies and authorization data are never logged.
app.use("*", async (c, next) => {
  const requestId = randomUUID();
  const startedAt = performance.now();
  c.set("requestId", requestId);
  c.header("X-Request-ID", requestId);
  await next();
  logEvent("info", "http_request", {
    requestId,
    method: c.req.method,
    path: new URL(c.req.url).pathname,
    status: c.res.status,
    durationMs: Math.round(performance.now() - startedAt),
  });
});

app.onError((error, c) => {
  const requestId = c.get("requestId") || randomUUID();
  logEvent("error", "unhandled_request_error", {
    requestId,
    method: c.req.method,
    path: new URL(c.req.url).pathname,
    ...errorSummary(error),
  });
  c.header("X-Request-ID", requestId);
  return c.json({ error: "Erreur interne.", requestId }, 500);
});

// Security headers on every response (X-Frame-Options, nosniff, HSTS,
// Referrer-Policy, …) plus a tailored Content-Security-Policy.
app.use(
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
    },
  })
);

// tRPC carries JSON only; there is no upload endpoint. Keeping this small
// limits memory pressure before input validation.
app.use(bodyLimit({ maxSize: 1024 * 1024 }));

app.use("/api/trpc/*", async (c, next) => {
  if (c.req.method !== "GET" && c.req.method !== "POST") return next();
  if (!hasAllowedOrigin(c.req.raw.headers, c.req.url, env.trustProxy)) {
    return c.json({ error: "Origine de requête non autorisée." }, 403);
  }
  return next();
});

// Sensitive public procedures must use the non-batched transport so one HTTP
// request cannot carry multiple credential guesses.
app.use("/api/trpc/*", async (c, next) => {
  if (isSensitiveTrpcBatch(c.req.url)) {
    return c.json(
      {
        error:
          "Le batching tRPC est interdit pour les opérations d'authentification.",
      },
      400
    );
  }
  return next();
});

// Dedicated protection for public authentication/device/newsletter procedures.
// Production uses the shared Cloudflare D1 store across all edge isolates.
app.use(
  "/api/trpc/*",
  rateLimiter<AppEnv>({
    windowMs: 15 * 60_000,
    limit: 10,
    standardHeaders: "draft-6",
    requestPropertyName: "authRateLimit",
    requestStorePropertyName: "authRateLimitStore",
    store: createRateLimitStore<AppEnv>("auth"),
    skip: c => !isSensitiveTrpcRequest(c.req.url),
    keyGenerator: c => `${getClientIp(c)}:${sensitiveProcedureKey(c.req.url)}`,
    message: { error: "Trop de tentatives. Réessayez dans 15 minutes." },
  })
);

// General tRPC rate limiting.
app.use(
  "/api/trpc/*",
  rateLimiter<AppEnv>({
    windowMs: 60_000, // 1 minute
    limit: 100, // max requests per IP per window
    standardHeaders: "draft-6",
    keyGenerator: getClientIp,
    store: createRateLimitStore<AppEnv>("api"),
  })
);

app.get("/api/health/live", c => {
  c.header("Cache-Control", "no-store");
  return c.json({ ok: true });
});
app.get("/api/health/ready", createReadinessHandler());

// Payment gateway server-to-server webhooks (outside /api/trpc/* — no browser Origin check).
app.use(
  "/api/payments/*",
  rateLimiter<AppEnv>({
    windowMs: 60_000,
    limit: 120,
    standardHeaders: "draft-6",
    keyGenerator: getClientIp,
    store: createRateLimitStore<AppEnv>("webhook"),
  })
);
const optGatewayWebhookHandler = createOptGatewayWebhookHandler();
app.get("/api/payments/optgateway/webhook", optGatewayWebhookHandler);
app.post("/api/payments/optgateway/webhook", optGatewayWebhookHandler);

// Native Android TV / Mobile IPTV player REST endpoints (outside /api/trpc/* —
// native HTTP clients do not send browser Origin headers).
app.use(
  "/api/app/v1/*",
  rateLimiter<AppEnv>({
    windowMs: 15 * 60_000,
    limit: 30,
    standardHeaders: "draft-6",
    keyGenerator: getClientIp,
    store: createRateLimitStore<AppEnv>("app_device"),
    message: {
      error: "Trop de requêtes appareil. Réessayez dans quelques minutes.",
    },
  })
);
app.post("/api/app/v1/bootstrap", createAppBootstrapHandler());
app.post("/api/app/v1/parental/verify", createAppParentalVerifyHandler());

app.get(Paths.oauthStart, createOAuthStartHandler());
app.get(Paths.oauthCallback, createOAuthCallbackHandler());
app.use("/api/trpc/*", async c => {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req: c.req.raw,
    router: appRouter,
    createContext,
  });
});
app.all("/api/*", c => c.json({ error: "Not Found" }, 404));

export default app;
