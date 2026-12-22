"use client";

import { useCallback, useEffect, useRef } from "react";
import { CompactMonthGrid } from "@/components/calendar/grid";
import type { MonthGridDto, SolarDateDto, SolarRangeDto } from "@/lib/calendar";

export interface HomeCompactMonthSectionProps {
  readonly initialGrid: MonthGridDto;
  readonly todaySolar: SolarDateDto;
  readonly supportedRange: SolarRangeDto;
  readonly className?: string;
}

interface MonthApiPayload {
  readonly data?: MonthGridDto;
  readonly error?: {
    readonly message?: string;
  };
}

function isValidMonthGridPayload(
  candidate: unknown,
  expectedYear: number,
  expectedMonth: number,
): candidate is MonthGridDto {
  if (!candidate || typeof candidate !== "object") {
    return false;
  }

  const grid = candidate as Partial<MonthGridDto>;
  return (
    grid.year === expectedYear &&
    grid.month === expectedMonth &&
    grid.weekStartsOn === 1 &&
    Array.isArray(grid.weeks) &&
    grid.weeks.length >= 4 &&
    grid.weeks.every((week) => Array.isArray(week) && week.length === 7) &&
    typeof grid.rulesVersion === "string"
  );
}

/**
 * Client wrapper around `CompactMonthGrid` for `SCR-01` (`/`) allowing independent
 * month switching via `/api/v1/calendar/month?year=...&month=...` with
 * `AbortController` + monotonic `requestId` race-condition protection (`G-02`).
 */
export function HomeCompactMonthSection({
  initialGrid,
  todaySolar,
  supportedRange,
  className,
}: HomeCompactMonthSectionProps) {
  const latestRequestIdRef = useRef(0);
  const activeAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      activeAbortRef.current?.abort();
    };
  }, []);

  const fetchMonthGrid = useCallback(
    async (year: number, month: number, externalSignal: AbortSignal): Promise<MonthGridDto> => {
      const requestId = ++latestRequestIdRef.current;
      activeAbortRef.current?.abort();

      const localController = new AbortController();
      activeAbortRef.current = localController;

      const onExternalAbort = () => {
        localController.abort();
      };

      if (externalSignal.aborted) {
        localController.abort();
      } else {
        externalSignal.addEventListener("abort", onExternalAbort, { once: true });
      }

      try {
        const params = new URLSearchParams({
          year: String(year),
          month: String(month),
        });
        const response = await fetch(`/api/v1/calendar/month?${params.toString()}`, {
          method: "GET",
          signal: localController.signal,
          headers: {
            Accept: "application/json",
          },
        });

        let payload: MonthApiPayload | null = null;
        try {
          payload = (await response.json()) as MonthApiPayload;
        } catch {
          payload = null;
        }

        if (localController.signal.aborted || requestId !== latestRequestIdRef.current) {
          throw new DOMException("Yêu cầu cũ đã bị hủy.", "AbortError");
        }

        if (!response.ok || !payload?.data || !isValidMonthGridPayload(payload.data, year, month)) {
          throw new Error(payload?.error?.message ?? "Không thể tải lưới tháng. Vui lòng thử lại.");
        }

        return {
          ...payload.data,
          todaySolar,
        };
      } finally {
        externalSignal.removeEventListener("abort", onExternalAbort);
        if (activeAbortRef.current === localController) {
          activeAbortRef.current = null;
        }
      }
    },
    [todaySolar],
  );

  return (
    <div className={className} data-lv-home-section="compact-month">
      <CompactMonthGrid
        initialGrid={initialGrid}
        todaySolar={todaySolar}
        supportedRange={supportedRange}
        fetchMonthGrid={fetchMonthGrid}
      />
    </div>
  );
}
