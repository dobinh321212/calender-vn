"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { computeNextMidnightRetryDelayMs } from "@/lib/seo";

export interface HomeMidnightSyncProps {
  readonly initialTodayIso: string;
  readonly nextVnMidnightUtcMs: number;
}

export const MAX_MIDNIGHT_AUTO_RETRIES = 3;
export const MIDNIGHT_RETRY_DELAYS_MS = [15_000, 30_000, 60_000] as const;

export interface MidnightSyncControllerOptions {
  readonly initialTodayIso: string;
  readonly nextVnMidnightUtcMs: number;
  readonly nowMs?: () => number;
  readonly fetchImpl?: typeof fetch;
  readonly onRefresh: () => void;
  readonly scheduleRetry?: (delayMs: number, retryFn: () => void) => void;
}

export type MidnightSyncOutcome =
  "not-crossed" | "already-refreshed" | "in-flight" | "refreshed" | "same-day" | "failed";

function formatSolarDtoToIso(solar: {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}): string {
  const yyyy = String(solar.year).padStart(4, "0");
  const mm = String(solar.month).padStart(2, "0");
  const dd = String(solar.day).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Coordinates Vietnam midnight rollover checks (`S13` §4.1):
 * - Never marks refreshed before midnight (`nowMs() < nextVnMidnightUtcMs`).
 * - Verifies via `/api/v1/calendar/today` (`cache: "no-store"`) so temporary
 *   offline failures do NOT lock out future focus/visibility/online retries.
 */
export function createMidnightSyncCoordinator(options: MidnightSyncControllerOptions) {
  const nowMs = options.nowMs ?? (() => Date.now());
  const fetchImpl = options.fetchImpl ?? (typeof fetch === "function" ? fetch : undefined);

  let refreshed = false;
  let inFlight = false;
  let retryAttempts = 0;

  function scheduleBoundedRetry(): void {
    if (refreshed || !options.scheduleRetry) {
      return;
    }
    if (retryAttempts >= MAX_MIDNIGHT_AUTO_RETRIES) {
      return;
    }
    const delayMs = MIDNIGHT_RETRY_DELAYS_MS[retryAttempts] ?? 60_000;
    retryAttempts += 1;
    options.scheduleRetry(delayMs, () => {
      void checkAndSync();
    });
  }

  async function checkAndSync(): Promise<MidnightSyncOutcome> {
    if (refreshed) {
      return "already-refreshed";
    }
    if (nowMs() < options.nextVnMidnightUtcMs) {
      return "not-crossed";
    }
    if (inFlight) {
      return "in-flight";
    }

    inFlight = true;
    try {
      if (fetchImpl) {
        const res = await fetchImpl("/api/v1/calendar/today", { cache: "no-store" });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const json = (await res.json()) as {
          data?: { solar?: { year?: unknown; month?: unknown; day?: unknown } };
        };
        const solar = json?.data?.solar;
        if (
          !solar ||
          typeof solar.year !== "number" ||
          typeof solar.month !== "number" ||
          typeof solar.day !== "number" ||
          !Number.isSafeInteger(solar.year) ||
          !Number.isSafeInteger(solar.month) ||
          !Number.isSafeInteger(solar.day)
        ) {
          throw new Error("Invalid /today payload");
        }
        const remoteIso = formatSolarDtoToIso({
          year: solar.year,
          month: solar.month,
          day: solar.day,
        });
        if (remoteIso === options.initialTodayIso) {
          scheduleBoundedRetry();
          return "same-day";
        }
      }

      refreshed = true;
      retryAttempts = 0;
      options.onRefresh();
      return "refreshed";
    } catch {
      scheduleBoundedRetry();
      return "failed";
    } finally {
      inFlight = false;
    }
  }

  return {
    checkAndSync,
    isRefreshed: () => refreshed,
    getRetryAttempts: () => retryAttempts,
  };
}

/**
 * Triggers a clean Next.js App Router refresh shortly after `00:00:00 Asia/Ho_Chi_Minh`
 * (or on tab visibility/focus/online after midnight) so `/` updates uniformly across
 * `DayHero`, `CompactMonthGrid`, and `UpcomingHolidaysCard` without hydration mismatch.
 */
export function HomeMidnightSync({ initialTodayIso, nextVnMidnightUtcMs }: HomeMidnightSyncProps) {
  const router = useRouter();

  useEffect(() => {
    const activeTimers = new Set<number>();
    let disposed = false;

    const scheduleTimer = (delayMs: number, callback: () => void) => {
      if (disposed) {
        return;
      }
      const timerId = window.setTimeout(() => {
        activeTimers.delete(timerId);
        if (!disposed) {
          callback();
        }
      }, delayMs);
      activeTimers.add(timerId);
    };

    const coordinator = createMidnightSyncCoordinator({
      initialTodayIso,
      nextVnMidnightUtcMs,
      scheduleRetry: scheduleTimer,
      onRefresh: () => {
        if (!disposed) {
          router.refresh();
        }
      },
    });

    const jitterMs = Math.floor(Math.random() * 2000);
    const initialDelayMs = computeNextMidnightRetryDelayMs(
      nextVnMidnightUtcMs,
      Date.now(),
      jitterMs,
    );
    scheduleTimer(initialDelayMs, () => {
      void coordinator.checkAndSync();
    });

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        void coordinator.checkAndSync();
      }
    };

    const handleOnline = () => {
      void coordinator.checkAndSync();
    };

    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);
    window.addEventListener("online", handleOnline);

    return () => {
      disposed = true;
      for (const timerId of activeTimers) {
        window.clearTimeout(timerId);
      }
      activeTimers.clear();
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      window.removeEventListener("online", handleOnline);
    };
  }, [initialTodayIso, nextVnMidnightUtcMs, router]);

  return null;
}
