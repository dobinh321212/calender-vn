import type { NextResponse } from "next/server";
import { z } from "zod";
import { getSafeEdgeTtlUntilVietnamMidnight, getVietnamToday } from "@/lib/date";
import { getMonthGridBySolar } from "@/server/calendar";
import {
  buildApiErrorResponse,
  buildApiSuccessResponse,
  createApiRequestId,
  guardCalendarApiRequest,
  logAndBuildInternalErrorResponse,
} from "../_shared";

export const dynamic = "force-dynamic";

const monthQuerySchema = z.object({
  year: z
    .string({ required_error: "Thiếu tham số năm dương lịch (year)." })
    .trim()
    .regex(/^\d{4}$/, "Năm dương lịch phải gồm đúng 4 chữ số (YYYY)."),
  month: z
    .string({ required_error: "Thiếu tham số tháng dương lịch (month)." })
    .trim()
    .regex(/^\d{1,2}$/, "Tháng dương lịch phải là số nguyên từ 1 đến 12.")
    .refine((value) => {
      const parsed = Number(value);
      return Number.isSafeInteger(parsed) && parsed >= 1 && parsed <= 12;
    }, "Tháng dương lịch phải nằm trong khoảng 1–12 (cấm month = 13)."),
});

function buildMonthCacheControl(year: number, month: number): string {
  const now = new Date();
  const vnToday = getVietnamToday(now);
  const isPastMonth = year < vnToday.year || (year === vnToday.year && month < vnToday.month);

  if (isPastMonth) {
    return "public, max-age=300, s-maxage=3600, stale-while-revalidate=60";
  }

  const safeEdgeTtl = getSafeEdgeTtlUntilVietnamMidnight(now, 3600);
  if (safeEdgeTtl <= 0) {
    return "no-store, must-revalidate";
  }

  return `public, max-age=60, s-maxage=${safeEdgeTtl}, must-revalidate`;
}

export async function GET(request: Request): Promise<NextResponse> {
  const requestId = createApiRequestId();
  const guardResponse = guardCalendarApiRequest(request, "/api/v1/calendar/month", requestId);
  if (guardResponse) {
    return guardResponse;
  }

  try {
    const { searchParams } = new URL(request.url);
    const parsedQuery = monthQuerySchema.safeParse({
      year: searchParams.get("year") ?? undefined,
      month: searchParams.get("month") ?? undefined,
    });

    if (!parsedQuery.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsedQuery.error.issues) {
        const key = String(issue.path[0] ?? "query");
        if (!fields[key]) {
          fields[key] = issue.message;
        }
      }

      const firstMessage =
        parsedQuery.error.issues[0]?.message ?? "Tham số năm/tháng dương lịch không hợp lệ.";

      return buildApiErrorResponse(422, requestId, "INVALID_DATE", firstMessage, fields);
    }

    const year = Number(parsedQuery.data.year);
    const month = Number(parsedQuery.data.month);
    const result = await getMonthGridBySolar(year, month);

    if (!result.ok) {
      if (result.code === "DATA_UNAVAILABLE") {
        return buildApiErrorResponse(
          503,
          requestId,
          "DATA_UNAVAILABLE",
          "Dữ liệu quy tắc lịch hiện chưa sẵn sàng. Vui lòng thử lại sau.",
        );
      }

      const fieldKey = result.field === "month" ? "month" : "year";
      return buildApiErrorResponse(422, requestId, result.code, result.message, {
        [fieldKey]: result.message,
      });
    }

    const { data: grid, meta } = result.data;

    // Shape `data` & `meta` strictly per `contracts/openapi/calendar-v1.yaml` (`MonthGridSuccessResponse`).
    const openApiGrid = {
      year: grid.year,
      month: grid.month,
      weekStartsOn: grid.weekStartsOn,
      weeks: grid.weeks.map((week) =>
        week.map((cell) => ({
          solar: cell.solar,
          lunar: cell.lunar,
          weekday: cell.weekday,
          isCurrentMonth: cell.isCurrentMonth,
          isInSupportedRange: cell.isInSupportedRange,
          isBoundaryDisabled: cell.isBoundaryDisabled,
          holidays: cell.holidays,
          hasHoliday: cell.hasHoliday,
        })),
      ),
      rulesVersion: grid.rulesVersion,
    };

    return buildApiSuccessResponse(
      openApiGrid,
      meta,
      requestId,
      buildMonthCacheControl(year, month),
    );
  } catch (error) {
    return logAndBuildInternalErrorResponse(
      "/api/v1/calendar/month",
      requestId,
      "Chưa thể tải dữ liệu lịch. Vui lòng thử lại.",
      error,
    );
  }
}
