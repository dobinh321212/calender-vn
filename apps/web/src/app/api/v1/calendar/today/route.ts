import type { NextResponse } from "next/server";
import { buildTodayApiCacheControl } from "@/lib/seo";
import { getDayInfoForToday } from "@/server/calendar";
import {
  buildApiErrorResponse,
  buildApiSuccessResponse,
  createApiRequestId,
  guardCalendarApiRequest,
  logAndBuildInternalErrorResponse,
} from "../_shared";

export const dynamic = "force-dynamic";

export async function GET(request?: Request): Promise<NextResponse> {
  const requestId = createApiRequestId();
  const guardResponse = guardCalendarApiRequest(request, "/api/v1/calendar/today", requestId);
  if (guardResponse) {
    return guardResponse;
  }

  try {
    const result = await getDayInfoForToday();

    if (!result.ok) {
      if (result.code === "DATA_UNAVAILABLE") {
        return buildApiErrorResponse(
          503,
          requestId,
          "DATA_UNAVAILABLE",
          "Dữ liệu quy tắc lịch hiện chưa sẵn sàng. Vui lòng thử lại sau.",
        );
      }

      if (result.code === "OUT_OF_SUPPORTED_RANGE") {
        return buildApiErrorResponse(422, requestId, result.code, result.message);
      }

      return buildApiErrorResponse(
        500,
        requestId,
        "INTERNAL_ERROR",
        "Chưa thể tải dữ liệu ngày hôm nay. Vui lòng thử lại.",
      );
    }

    const { data, meta } = result.data;
    return buildApiSuccessResponse(data, meta, requestId, buildTodayApiCacheControl());
  } catch (error) {
    return logAndBuildInternalErrorResponse(
      "/api/v1/calendar/today",
      requestId,
      "Chưa thể tải dữ liệu ngày hôm nay. Vui lòng thử lại.",
      error,
    );
  }
}
