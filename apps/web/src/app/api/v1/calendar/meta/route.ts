import type { NextResponse } from "next/server";
import { buildHistoricalCacheControl } from "@/lib/seo";
import { getCalendarMeta } from "@/server/calendar";
import {
  buildApiErrorResponse,
  buildApiSuccessResponse,
  createApiRequestId,
  guardCalendarApiRequest,
  logAndBuildInternalErrorResponse,
} from "../_shared";

export const dynamic = "force-dynamic";

const META_CACHE_CONTROL = buildHistoricalCacheControl();

export async function GET(request?: Request): Promise<NextResponse> {
  const requestId = createApiRequestId();
  const guardResponse = guardCalendarApiRequest(request, "/api/v1/calendar/meta", requestId);
  if (guardResponse) {
    return guardResponse;
  }

  try {
    const result = await getCalendarMeta();

    if (!result.ok) {
      if (result.code === "DATA_UNAVAILABLE") {
        return buildApiErrorResponse(
          503,
          requestId,
          "DATA_UNAVAILABLE",
          "Dữ liệu quy tắc lịch hiện chưa sẵn sàng. Vui lòng thử lại sau.",
        );
      }

      return buildApiErrorResponse(
        500,
        requestId,
        "INTERNAL_ERROR",
        "Chưa thể tải metadata hệ thống lịch. Vui lòng thử lại.",
      );
    }

    const { data, meta } = result.data;
    return buildApiSuccessResponse(data, meta, requestId, META_CACHE_CONTROL);
  } catch (error) {
    return logAndBuildInternalErrorResponse(
      "/api/v1/calendar/meta",
      requestId,
      "Chưa thể tải metadata hệ thống lịch. Vui lòng thử lại.",
      error,
    );
  }
}
