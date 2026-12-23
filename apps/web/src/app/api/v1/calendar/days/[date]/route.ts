import type { NextResponse } from "next/server";
import { getGregorianDaysInMonth, getVietnamToday } from "@/lib/date";
import { buildDateDependentCacheControl } from "@/lib/seo";
import { getDayInfoBySolar } from "@/server/calendar";
import {
  buildApiErrorResponse,
  buildApiSuccessResponse,
  createApiRequestId,
  guardCalendarApiRequest,
  logAndBuildInternalErrorResponse,
} from "../../_shared";

export const dynamic = "force-dynamic";

const STRICT_ISO_DATE_REGEX = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

function buildDayCacheControl(year: number, month: number, day: number): string {
  const now = new Date();
  const vnToday = getVietnamToday(now);
  const isPastDay =
    year < vnToday.year ||
    (year === vnToday.year &&
      (month < vnToday.month || (month === vnToday.month && day < vnToday.day)));

  return buildDateDependentCacheControl(isPastDay, now, 3600);
}

export async function GET(
  request: Request,
  context: { readonly params: Promise<{ readonly date: string }> },
): Promise<NextResponse> {
  const requestId = createApiRequestId();
  const guardResponse = guardCalendarApiRequest(request, "/api/v1/calendar/days/[date]", requestId);
  if (guardResponse) {
    return guardResponse;
  }

  try {
    const { date } = await context.params;
    const match = STRICT_ISO_DATE_REGEX.exec(typeof date === "string" ? date.trim() : "");

    if (match === null) {
      return buildApiErrorResponse(
        422,
        requestId,
        "INVALID_DATE",
        "Ngày dương lịch phải đúng định dạng YYYY-MM-DD.",
        {
          date: "Ngày dương lịch phải đúng định dạng YYYY-MM-DD.",
        },
      );
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const maxDays = getGregorianDaysInMonth(year, month);

    if (maxDays === null || day < 1 || day > maxDays) {
      const dd = String(day).padStart(2, "0");
      const mm = String(month).padStart(2, "0");
      const yyyy = String(year).padStart(4, "0");
      return buildApiErrorResponse(
        422,
        requestId,
        "INVALID_DATE",
        `Ngày dương lịch không tồn tại (${dd}/${mm}/${yyyy}).`,
        {
          day: `Ngày ${day} không tồn tại trong tháng ${month} năm ${year}.`,
        },
      );
    }

    const result = await getDayInfoBySolar({ year, month, day });

    if (!result.ok) {
      if (result.code === "DATA_UNAVAILABLE") {
        return buildApiErrorResponse(
          503,
          requestId,
          "DATA_UNAVAILABLE",
          "Dữ liệu quy tắc lịch hiện chưa sẵn sàng. Vui lòng thử lại sau.",
        );
      }

      const fieldKey = result.field ?? "date";
      return buildApiErrorResponse(422, requestId, result.code, result.message, {
        [fieldKey]: result.message,
      });
    }

    const { data: dayInfo, meta } = result.data;
    return buildApiSuccessResponse(
      dayInfo,
      meta,
      requestId,
      buildDayCacheControl(year, month, day),
    );
  } catch (error) {
    return logAndBuildInternalErrorResponse(
      "/api/v1/calendar/days/[date]",
      requestId,
      "Chưa thể tải dữ liệu lịch. Vui lòng thử lại.",
      error,
    );
  }
}
