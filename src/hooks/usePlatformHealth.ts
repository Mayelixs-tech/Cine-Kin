import { useCallback, useEffect, useState } from "react";

export type HealthState = "loading" | "operational" | "degraded" | "offline";

export interface PlatformHealth {
  state: HealthState;
  apiOk: boolean;
  databaseStatus: "up" | "down" | "unknown";
  latencyMs: number | null;
  checkedAt: Date | null;
}

const INITIAL_HEALTH: PlatformHealth = {
  state: "loading",
  apiOk: false,
  databaseStatus: "unknown",
  latencyMs: null,
  checkedAt: null,
};

export function usePlatformHealth() {
  const [health, setHealth] = useState<PlatformHealth>(INITIAL_HEALTH);
  const [refreshing, setRefreshing] = useState(false);

  const check = useCallback(async () => {
    setRefreshing(true);
    const startedAt = performance.now();
    try {
      const response = await fetch("/api/health/ready", {
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const elapsed = Math.max(1, Math.round(performance.now() - startedAt));
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        checks?: { database?: "up" | "down" };
      } | null;

      const dbStatus =
        payload?.checks?.database === "up"
          ? "up"
          : payload?.checks?.database === "down"
            ? "down"
            : "unknown";

      if (response.ok && payload?.ok) {
        setHealth({
          state: "operational",
          apiOk: true,
          databaseStatus: "up",
          latencyMs: elapsed,
          checkedAt: new Date(),
        });
      } else {
        setHealth({
          state: "degraded",
          apiOk: response.status < 500 || payload !== null,
          databaseStatus: dbStatus,
          latencyMs: elapsed,
          checkedAt: new Date(),
        });
      }
    } catch {
      setHealth({
        state: "offline",
        apiOk: false,
        databaseStatus: "unknown",
        latencyMs: null,
        checkedAt: new Date(),
      });
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void check();
  }, [check]);

  return { health, refreshing, refresh: check };
}
