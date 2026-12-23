import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { pathToFileURL } from "node:url";

// Prefer IPv4 DNS results globally (matches CinetPay SDK's forceIPv4 guidance).
dns.setDefaultResultOrder("ipv4first");

export const ALLOWED_TARGETS = new Set([
  "https://api.cinetpay.net",
  "https://api.cinetpay.co",
]);

const MAX_BODY_BYTES = 64 * 1024; // 64 KiB
const MAX_CLOCK_SKEW_MS = 60_000; // ±60s replay protection
const UPSTREAM_TIMEOUT_MS = 15_000;

/**
 * Performs an HTTPS request strictly over IPv4 (`family: 4`) so CinetPay's
 * IPv4 IP whitelist always matches the host's documented static IPv4 egress.
 */
export function ipv4HttpsFetch(urlString, options = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlString);
    const method = (options.method || "GET").toUpperCase();
    const headers = { ...(options.headers || {}) };
    const body = options.body;

    if (body !== undefined && body !== null) {
      headers["Content-Length"] = String(Buffer.byteLength(body, "utf8"));
    }

    const req = https.request(
      {
        protocol: parsed.protocol,
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: `${parsed.pathname}${parsed.search}`,
        method,
        headers,
        family: 4,
      },
      res => {
        const chunks = [];
        res.on("data", chunk => chunks.push(chunk));
        res.on("end", () => {
          const textBody = Buffer.concat(chunks).toString("utf8");
          const responseHeaders = new Headers();
          for (const [k, v] of Object.entries(res.headers)) {
            if (Array.isArray(v)) {
              for (const item of v) responseHeaders.append(k, item);
            } else if (typeof v === "string") {
              responseHeaders.set(k, v);
            }
          }
          resolve({
            status: res.statusCode || 502,
            headers: responseHeaders,
            text: async () => textBody,
          });
        });
      }
    );

    const onAbort = () => {
      const err = new Error("Aborted");
      err.name = "AbortError";
      req.destroy(err);
    };

    if (options.signal) {
      if (options.signal.aborted) {
        onAbort();
        return;
      }
      options.signal.addEventListener("abort", onAbort, { once: true });
    }

    req.on("error", err => {
      if (options.signal) options.signal.removeEventListener("abort", onAbort);
      reject(err);
    });

    req.on("close", () => {
      if (options.signal) options.signal.removeEventListener("abort", onAbort);
    });

    if (body !== undefined && body !== null) {
      req.write(body, "utf8");
    }
    req.end();
  });
}

export function isAllowedCinetPayRoute(method, pathname) {
  const upper = String(method || "").toUpperCase();
  if (upper === "POST" && (pathname === "/v1/oauth/login" || pathname === "/v1/payment")) {
    return true;
  }
  if (upper === "GET" && /^\/v1\/payment\/[A-Za-z0-9._-]{1,128}$/.test(pathname)) {
    return true;
  }
  return false;
}

export function computeRelaySignature({
  secret,
  timestamp,
  method,
  pathname,
  target,
  body,
}) {
  const bodyHash = createHash("sha256")
    .update(body || "", "utf8")
    .digest("hex");
  const canonical = `${timestamp}.${String(method).toUpperCase()}.${pathname}.${target}.${bodyHash}`;
  return createHmac("sha256", secret).update(canonical, "utf8").digest("hex");
}

function safeEqualHex(expected, received) {
  if (typeof expected !== "string" || typeof received !== "string") return false;
  if (expected.length !== received.length || expected.length === 0) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(received, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  res.end(body);
}

async function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", chunk => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Payload too large"), { code: "TOO_LARGE" }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

/**
 * Creates a zero-dependency Node HTTP request handler that relays signed
 * requests exclusively to CinetPay API Direct v1 (`api.cinetpay.net` or
 * `api.cinetpay.co`) from a non-Cloudflare egress IP.
 */
export function createRelayHandler({
  secret,
  fetchImpl = ipv4HttpsFetch,
  now = () => Date.now(),
} = {}) {
  if (!secret || secret.length < 32) {
    throw new Error(
      "CINETPAY_RELAY_SECRET must be set and contain at least 32 characters."
    );
  }

  return async (req, res) => {
    const method = (req.method || "GET").toUpperCase();
    const parsedUrl = new URL(req.url || "/", "http://relay.local");
    const pathname = parsedUrl.pathname;

    if (method === "GET" && pathname === "/health") {
      return sendJson(res, 200, { ok: true, service: "cinetpay-relay" });
    }

    const target = String(req.headers["x-relay-target"] || "").trim();
    const timestamp = String(req.headers["x-relay-timestamp"] || "").trim();
    const signature = String(req.headers["x-relay-signature"] || "").trim();

    if (!ALLOWED_TARGETS.has(target)) {
      return sendJson(res, 403, { error: "Upstream target not allowed." });
    }

    if (!isAllowedCinetPayRoute(method, pathname)) {
      return sendJson(res, 403, { error: "Upstream route not allowed." });
    }

    const tsNum = Number(timestamp);
    if (!Number.isFinite(tsNum) || Math.abs(now() - tsNum) > MAX_CLOCK_SKEW_MS) {
      return sendJson(res, 401, { error: "Invalid or expired relay timestamp." });
    }

    let body = "";
    if (method !== "GET" && method !== "HEAD") {
      try {
        body = await readBody(req);
      } catch (error) {
        if (error && error.code === "TOO_LARGE") {
          return sendJson(res, 413, { error: "Payload too large." });
        }
        return sendJson(res, 400, { error: "Unable to read request body." });
      }
    }

    const expectedSig = computeRelaySignature({
      secret,
      timestamp,
      method,
      pathname,
      target,
      body,
    });

    if (!safeEqualHex(expectedSig, signature)) {
      return sendJson(res, 401, { error: "Invalid relay signature." });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

    try {
      const upstreamHeaders = {
        Accept: "application/json",
        "User-Agent": "CineKinPremium-Relay/1.0 (+https://cinekinpremium.live)",
      };
      if (method !== "GET" && method !== "HEAD") {
        upstreamHeaders["Content-Type"] = "application/json";
      }
      const authHeader = req.headers.authorization;
      if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
        upstreamHeaders.Authorization = authHeader;
      }

      const upstreamRes = await fetchImpl(`${target}${pathname}`, {
        method,
        headers: upstreamHeaders,
        body: method !== "GET" && method !== "HEAD" ? body : undefined,
        signal: controller.signal,
      });

      const responseText = await upstreamRes.text();
      const contentType =
        upstreamRes.headers.get("content-type") ||
        "application/json; charset=utf-8";

      res.writeHead(upstreamRes.status, {
        "content-type": contentType,
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      });
      res.end(responseText);
    } catch (error) {
      const isTimeout = error && error.name === "AbortError";
      return sendJson(res, isTimeout ? 504 : 502, {
        error: isTimeout
          ? "Upstream CinetPay request timed out."
          : "Upstream CinetPay request failed.",
      });
    } finally {
      clearTimeout(timer);
    }
  };
}

export function startRelayServer() {
  const secret = (process.env.CINETPAY_RELAY_SECRET || "").trim();
  const port = Number(process.env.PORT || 8788);
  const host = process.env.HOST || "0.0.0.0";

  const handler = createRelayHandler({ secret });
  const server = http.createServer((req, res) => {
    handler(req, res).catch(() => {
      if (!res.headersSent) {
        sendJson(res, 500, { error: "Internal relay error." });
      }
    });
  });

  server.listen(port, host, () => {
    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "info",
        event: "cinetpay_relay_started",
        host,
        port,
        ipv4Only: true,
      })
    );
    ipv4HttpsFetch("https://api4.ipify.org?format=json", { method: "GET" })
      .then(async res => {
        if (res.status === 200) {
          const info = JSON.parse(await res.text());
          console.log(
            JSON.stringify({
              timestamp: new Date().toISOString(),
              level: "info",
              event: "cinetpay_relay_egress_ipv4",
              egressIpv4: info.ip,
            })
          );
        }
      })
      .catch(() => {});
  });

  return server;
}

const isEntrypoint =
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isEntrypoint) {
  startRelayServer();
}
