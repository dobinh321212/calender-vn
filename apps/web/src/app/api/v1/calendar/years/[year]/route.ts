import type { NextResponse } from "next/server";
import { z } from "zod";
import { getVietnamToday } from "@/lib/date";
import { buildDateDependentCacheControl } from "@/lib/seo";
import { getYearOverviewByYear } from "@/server/calendar";
import {
  buildApiErrorResponse,
  buildApiSuccessResponse,
  createApiRequestId,
  guardCalendarApiRequest,
  logAndBuildInternalErrorResponse,
} from "../../_shared";

export const dynamic = "force-dynamic";

const yearParamsSchema = z.object({
  year: z
    .string({ required_error: "Thiếu tham số năm dương lịch (year)." })
    .trim()
    .regex(/^\d{4}$/, "Năm dương lịch phải gồm đúng 4 chữ số (YYYY)."),
});

function buildYearCacheControl(year: number): string {
  const now = new Date();
  const vnToday = getVietnamToday(now);

  return buildDateDependentCacheControl(year !== vnToday.year, now, 3600);
}

export async function GET(
  request: Request,
  context: { readonly params: Promise<{ readonly year: string }> },
): Promise<NextResponse> {
  const requestId = createApiRequestId();
  const guardResponse = guardCalendarApiRequest(
    request,
    "/api/v1/calendar/years/[year]",
    requestId,
  );
  if (guardResponse) {
    return guardResponse;
  }

  try {
    const rawParams = await context.params;
    const parsedParams = yearParamsSchema.safeParse({
      year: rawParams.year,
    });

    if (!parsedParams.success) {
      const firstMessage =
        parsedParams.error.issues[0]?.message ?? "Tham số năm dương lịch không hợp lệ.";

      return buildApiErrorResponse(422, requestId, "INVALID_DATE", firstMessage, {
        year: firstMessage,
      });
    }

    const year = Number(parsedParams.data.year);
    const result = await getYearOverviewByYear(year);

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

    const { data: overview, meta } = result.data;

    const openApiOverview = {
      year: overview.year,
      isSolarLeapYear: overview.isSolarLeapYear,
      months: overview.months,
      majorHolidays: overview.majorHolidays,
      rulesVersion: overview.rulesVersion,
    };

    return buildApiSuccessResponse(openApiOverview, meta, requestId, buildYearCacheControl(year));
  } catch (error) {
    return logAndBuildInternalErrorResponse(
      "/api/v1/calendar/years/[year]",
      requestId,
      "Chưa thể tải dữ liệu lịch. Vui lòng thử lại.",
      error,
    );
  }
}
