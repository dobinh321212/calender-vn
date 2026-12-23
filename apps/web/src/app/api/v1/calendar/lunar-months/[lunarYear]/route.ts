import type { NextResponse } from "next/server";
import { z } from "zod";
import { getLunarMonthOptionsView } from "@/server/calendar";
import {
  buildApiErrorResponse,
  buildApiSuccessResponse,
  createApiRequestId,
  guardCalendarApiRequest,
  logAndBuildInternalErrorResponse,
} from "../../_shared";

export const dynamic = "force-dynamic";

const lunarYearParamsSchema = z.object({
  lunarYear: z
    .string({ required_error: "Thiếu tham số năm âm lịch (lunarYear)." })
    .trim()
    .regex(/^\d{4}$/, "Năm âm lịch phải gồm đúng 4 chữ số (YYYY)."),
});

export async function GET(
  request: Request,
  context: { readonly params: Promise<{ readonly lunarYear: string }> },
): Promise<NextResponse> {
  const requestId = createApiRequestId();
  const guardResponse = guardCalendarApiRequest(
    request,
    "/api/v1/calendar/lunar-months/[lunarYear]",
    requestId,
  );
  if (guardResponse) {
    return guardResponse;
  }

  try {
    const rawParams = await context.params;
    const parsedParams = lunarYearParamsSchema.safeParse({
      lunarYear: rawParams.lunarYear,
    });

    if (!parsedParams.success) {
      const firstMessage =
        parsedParams.error.issues[0]?.message ?? "Tham số năm âm lịch không hợp lệ.";
      return buildApiErrorResponse(422, requestId, "INVALID_DATE", firstMessage, {
        year: firstMessage,
      });
    }

    const lunarYear = Number(parsedParams.data.lunarYear);
    const result = await getLunarMonthOptionsView(lunarYear);

    if (!result.ok) {
      if (result.code === "DATA_UNAVAILABLE") {
        return buildApiErrorResponse(
          503,
          requestId,
          "DATA_UNAVAILABLE",
          "Dữ liệu quy tắc lịch hiện chưa sẵn sàng. Vui lòng thử lại sau.",
        );
      }

      const fieldKey = result.field === "date" ? "year" : (result.field ?? "year");
      return buildApiErrorResponse(422, requestId, result.code, result.message, {
        [fieldKey]: result.message,
      });
    }

    const { data, meta } = result.data;
    return buildApiSuccessResponse(
      {
        lunarYear: data.lunarYear,
        months: data.months,
      },
      meta,
      requestId,
      "public, max-age=300, s-maxage=3600, stale-while-revalidate=60",
    );
  } catch (error) {
    return logAndBuildInternalErrorResponse(
      "/api/v1/calendar/lunar-months/[lunarYear]",
      requestId,
      "Chưa thể tải danh sách tháng âm lịch. Vui lòng thử lại.",
      error,
    );
  }
}
