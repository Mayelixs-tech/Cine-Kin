import type {
  ExecutionContext,
  ScheduledController,
} from "@cloudflare/workers-types";
import app from "./app";
import { resolveCinetPayRelayUrl } from "./lib/cinetpay";
import { errorSummary, logEvent } from "./lib/observability";
import type { CloudflareBindings } from "./lib/runtime";

const KEEP_ALIVE_TIMEOUT_MS = 10_000;

/**
 * Sends a lightweight GET /health ping to the external CinetPay HTTPS relay
 * (e.g. Render Free tier) every 10 minutes so it never spins down while
 * CINETPAY_RELAY_URL is configured. Automatically becomes a no-op when unset.
 */
export async function pingCinetPayRelay(
  bindings: CloudflareBindings,
  fetchImpl: typeof globalThis.fetch = globalThis.fetch
): Promise<{ skipped: boolean; ok?: boolean; status?: number }> {
  const rawRelayUrl = bindings.CINETPAY_RELAY_URL?.trim();
  if (!rawRelayUrl) {
    return { skipped: true };
  }

  let healthUrl: string;
  try {
    healthUrl = `${resolveCinetPayRelayUrl(rawRelayUrl)}/health`;
  } catch (error) {
    logEvent(
      "warn",
      "cinetpay_relay_keepalive_invalid_url",
      errorSummary(error)
    );
    return { skipped: true };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), KEEP_ALIVE_TIMEOUT_MS);

  try {
    const response = await fetchImpl(healthUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent":
          "CineKinPremium-KeepAlive/1.0 (+https://cinekinpremium.live)",
      },
      signal: controller.signal,
    });

    logEvent(response.ok ? "info" : "warn", "cinetpay_relay_keepalive", {
      status: response.status,
      ok: response.ok,
    });
    return { skipped: false, ok: response.ok, status: response.status };
  } catch (error) {
    logEvent("warn", "cinetpay_relay_keepalive_failed", errorSummary(error));
    return { skipped: false, ok: false };
  } finally {
    clearTimeout(timeout);
  }
}

// Cloudflare Workers entry point.
// Static SPA assets (`dist/public`) are served directly by Cloudflare Assets
// (`wrangler.jsonc`), `/api/*` requests are routed to the Hono app, and the
// 10-minute Cron Trigger keeps the optional CinetPay relay warm.
export default {
  fetch(
    request: Parameters<typeof app.fetch>[0],
    env: CloudflareBindings,
    ctx: ExecutionContext
  ) {
    return app.fetch(request, env, ctx);
  },
  scheduled(
    _controller: ScheduledController,
    env: CloudflareBindings,
    ctx: ExecutionContext
  ) {
    ctx.waitUntil(pingCinetPayRelay(env));
  },
};
