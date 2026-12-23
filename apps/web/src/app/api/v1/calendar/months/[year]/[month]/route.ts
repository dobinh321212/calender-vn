import type { NextResponse } from "next/server";
import { z } from "zod";
import { getVietnamToday } from "@/lib/date";
import { buildDateDependentCacheControl } from "@/lib/seo";
import { getMonthGridBySolar } from "@/server/calendar";
import {
  buildApiErrorResponse,
  buildApiSuccessResponse,
  createApiRequestId,
  guardCalendarApiRequest,
  logAndBuildInternalErrorResponse,
} from "../../../_shared";

export const dynamic = "force-dynamic";

const monthParamsSchema = z.object({
  year: z
    .string({ required_error: "Thiếu tham số năm dương lịch (year)." })
    .trim()
    .regex(/^\d{4}$/, "Năm dương lịch phải gồm đúng 4 chữ số (YYYY)."),
  month: z
    .string({ required_error: "Thiếu tham số tháng dương lịch (month)." })
    .trim()
    .regex(
      /^(0[1-9]|1[0-2])$/,
      "Tháng dương lịch phải gồm đúng 2 chữ số từ 01 đến 12 (cấm month = 13).",
    ),
});

function buildMonthCacheControl(year: number, month: number): string {
  const now = new Date();
  const vnToday = getVietnamToday(now);
  const isPastMonth = year < vnToday.year || (year === vnToday.year && month < vnToday.month);

  return buildDateDependentCacheControl(isPastMonth, now, 3600);
}

export async function GET(
  request: Request,
  context: { readonly params: Promise<{ readonly year: string; readonly month: string }> },
): Promise<NextResponse> {
  const requestId = createApiRequestId();
  const guardResponse = guardCalendarApiRequest(
    request,
    "/api/v1/calendar/months/[year]/[month]",
    requestId,
  );
  if (guardResponse) {
    return guardResponse;
  }

  try {
    const rawParams = await context.params;
    const parsedParams = monthParamsSchema.safeParse({
      year: rawParams.year,
      month: rawParams.month,
    });

    if (!parsedParams.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsedParams.error.issues) {
        const key = String(issue.path[0] ?? "month");
        if (!fields[key]) {
          fields[key] = issue.message;
        }
      }

      const firstMessage =
        parsedParams.error.issues[0]?.message ?? "Tham số năm/tháng dương lịch không hợp lệ.";

      return buildApiErrorResponse(422, requestId, "INVALID_DATE", firstMessage, fields);
    }

    const year = Number(parsedParams.data.year);
    const month = Number(parsedParams.data.month);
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
      "/api/v1/calendar/months/[year]/[month]",
      requestId,
      "Chưa thể tải dữ liệu lịch. Vui lòng thử lại.",
      error,
    );
  }
}
