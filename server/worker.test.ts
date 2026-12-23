import { describe, expect, it, vi } from "vitest";
import worker, { pingCinetPayRelay } from "./worker";
import type {
  ExecutionContext,
  ScheduledController,
} from "@cloudflare/workers-types";

describe("Cloudflare Worker scheduled keep-alive", () => {
  it("skips cleanly when CINETPAY_RELAY_URL is not configured", async () => {
    const fetchMock = vi.fn<typeof globalThis.fetch>();
    const result = await pingCinetPayRelay({}, fetchMock);
    expect(result).toEqual({ skipped: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("pings GET /health on the configured HTTPS relay", async () => {
    const fetchMock = vi.fn<typeof globalThis.fetch>(async () => {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    const result = await pingCinetPayRelay(
      { CINETPAY_RELAY_URL: "https://cine-kin-cinetpay-relay.onrender.com/" },
      fetchMock
    );

    expect(result).toEqual({ skipped: false, ok: true, status: 200 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://cine-kin-cinetpay-relay.onrender.com/health"
    );
  });

  it("handles transient relay network failures without throwing", async () => {
    const fetchMock = vi.fn<typeof globalThis.fetch>(async () => {
      throw new Error("network down");
    });

    const result = await pingCinetPayRelay(
      { CINETPAY_RELAY_URL: "https://cine-kin-cinetpay-relay.onrender.com" },
      fetchMock
    );

    expect(result).toEqual({ skipped: false, ok: false });
  });

  it("registers the keep-alive promise with ctx.waitUntil in scheduled()", async () => {
    const waitUntil = vi.fn();
    const ctx = { waitUntil } as unknown as ExecutionContext;
    const controller = {} as ScheduledController;

    worker.scheduled(controller, {}, ctx);
    expect(waitUntil).toHaveBeenCalledTimes(1);
    await expect(waitUntil.mock.calls[0][0]).resolves.toEqual({ skipped: true });
  });
});
