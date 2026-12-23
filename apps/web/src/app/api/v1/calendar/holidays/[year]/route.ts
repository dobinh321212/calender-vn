import type { NextResponse } from "next/server";
import type { HolidayCategory } from "@lich-viet/calendar-engine";
import { getVietnamToday } from "@/lib/date";
import { buildDateDependentCacheControl } from "@/lib/seo";
import { getHolidaysByYear } from "@/server/calendar";
import {
  buildApiErrorResponse,
  buildApiSuccessResponse,
  createApiRequestId,
  guardCalendarApiRequest,
  logAndBuildInternalErrorResponse,
} from "../../_shared";

export const dynamic = "force-dynamic";

const STRICT_YEAR_REGEX = /^\d{4}$/;

function buildHolidaysCacheControl(year: number): string {
  const now = new Date();
  const vnToday = getVietnamToday(now);

  return buildDateDependentCacheControl(year !== vnToday.year, now, 3600);
}

function parseCategoryParam(
  values: string[],
): { readonly ok: true; readonly category?: HolidayCategory } | { readonly ok: false } {
  if (values.length === 0) {
    return { ok: true };
  }
  if (values.length > 1) {
    return { ok: false };
  }
  const raw = values[0]!.trim();
  if (raw === "all") {
    return { ok: true };
  }
  if (raw === "public-holiday" || raw === "commemoration" || raw === "tradition") {
    return { ok: true, category: raw };
  }
  return { ok: false };
}

function parseIncludeMonthlyParam(
  values: string[],
): { readonly ok: true; readonly includeMonthly: boolean } | { readonly ok: false } {
  if (values.length === 0) {
    return { ok: true, includeMonthly: true };
  }
  if (values.length > 1) {
    return { ok: false };
  }
  const raw = values[0]!.trim().toLowerCase();
  if (raw === "1" || raw === "true") {
    return { ok: true, includeMonthly: true };
  }
  if (raw === "0" || raw === "false") {
    return { ok: true, includeMonthly: false };
  }
  return { ok: false };
}

export async function GET(
  request: Request,
  context: { readonly params: Promise<{ readonly year: string }> },
): Promise<NextResponse> {
  const requestId = createApiRequestId();
  const guardResponse = guardCalendarApiRequest(
    request,
    "/api/v1/calendar/holidays/[year]",
    requestId,
  );
  if (guardResponse) {
    return guardResponse;
  }

  try {
    const rawParams = await context.params;
    const rawYear = typeof rawParams.year === "string" ? rawParams.year.trim() : "";

    if (!STRICT_YEAR_REGEX.test(rawYear)) {
      const message = "Năm dương lịch phải gồm đúng 4 chữ số (YYYY).";
      return buildApiErrorResponse(422, requestId, "INVALID_DATE", message, {
        year: message,
      });
    }

    const { searchParams } = new URL(request.url);
    const categoryResult = parseCategoryParam(searchParams.getAll("category"));
    if (!categoryResult.ok) {
      const message =
        "Tham số category chỉ chấp nhận: all, public-holiday, commemoration, tradition.";
      return buildApiErrorResponse(422, requestId, "INVALID_QUERY_PARAM", message, {
        category: message,
      });
    }

    const includeMonthlyResult = parseIncludeMonthlyParam(searchParams.getAll("includeMonthly"));
    if (!includeMonthlyResult.ok) {
      const message = "Tham số includeMonthly chỉ chấp nhận 0, 1, false hoặc true.";
      return buildApiErrorResponse(422, requestId, "INVALID_QUERY_PARAM", message, {
        includeMonthly: message,
      });
    }

    const year = Number(rawYear);
    const result = await getHolidaysByYear(year, {
      category: categoryResult.category,
      includeMonthly: includeMonthlyResult.includeMonthly,
    });

    if (!result.ok) {
      if (result.code === "DATA_UNAVAILABLE") {
        return buildApiErrorResponse(
          503,
          requestId,
          "DATA_UNAVAILABLE",
          "Dữ liệu quy tắc lịch hiện chưa sẵn sàng. Vui lòng thử lại sau.",
        );
      }

      return buildApiErrorResponse(422, requestId, result.code, result.message, {
        year: result.message,
      });
    }

    const { data, meta } = result.data;

    return buildApiSuccessResponse(data, meta, requestId, buildHolidaysCacheControl(year));
  } catch (error) {
    return logAndBuildInternalErrorResponse(
      "/api/v1/calendar/holidays/[year]",
      requestId,
      "Chưa thể tải danh sách ngày lễ. Vui lòng thử lại.",
      error,
    );
  }
}
