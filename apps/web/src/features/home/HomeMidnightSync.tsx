"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export interface HomeMidnightSyncProps {
  readonly initialTodayIso: string;
  readonly nextVnMidnightUtcMs: number;
}

/**
 * Triggers a clean Next.js App Router refresh shortly after `00:00:00 Asia/Ho_Chi_Minh`
 * (or on tab visibility/focus after midnight) so `/` updates uniformly across
 * `DayHero`, `CompactMonthGrid`, and `UpcomingHolidaysCard` without hydration mismatch.
 */
export function HomeMidnightSync({ initialTodayIso, nextVnMidnightUtcMs }: HomeMidnightSyncProps) {
  const router = useRouter();
  const refreshedForRef = useRef<string | null>(null);

  useEffect(() => {
    const triggerRefreshIfCrossed = () => {
      if (Date.now() < nextVnMidnightUtcMs) {
        return;
      }
      if (refreshedForRef.current === initialTodayIso) {
        return;
      }
      refreshedForRef.current = initialTodayIso;
      router.refresh();
    };

    const jitterMs = Math.floor(Math.random() * 2000);
    const delayMs = Math.max(1000, nextVnMidnightUtcMs - Date.now() + 1500 + jitterMs);
    const timerId = window.setTimeout(triggerRefreshIfCrossed, delayMs);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        triggerRefreshIfCrossed();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);

    return () => {
      window.clearTimeout(timerId);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
    };
  }, [initialTodayIso, nextVnMidnightUtcMs, router]);

  return null;
}
