import type { NextResponse } from "next/server";
import { getGregorianDaysInMonth } from "@/lib/date";
import { convertSolarToLunarView } from "@/server/calendar";
import {
  buildApiErrorResponse,
  buildApiSuccessResponse,
  createApiRequestId,
  guardCalendarApiRequest,
  logAndBuildInternalErrorResponse,
} from "../../_shared";

export const dynamic = "force-dynamic";

const ISO_DATE_SHAPE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export async function GET(request: Request): Promise<NextResponse> {
  const requestId = createApiRequestId();
  const guardResponse = guardCalendarApiRequest(
    request,
    "/api/v1/calendar/convert/solar-to-lunar",
    requestId,
  );
  if (guardResponse) {
    return guardResponse;
  }

  try {
    const { searchParams } = new URL(request.url);
    const rawDate = searchParams.get("date");

    if (rawDate === null || rawDate.trim().length === 0) {
      const message = "Vui lòng nhập ngày dương lịch theo định dạng YYYY-MM-DD.";
      return buildApiErrorResponse(422, requestId, "INVALID_DATE", message, {
        date: message,
      });
    }

    const match = ISO_DATE_SHAPE_REGEX.exec(rawDate.trim());
    if (match === null) {
      const message = "Ngày dương lịch phải đúng định dạng YYYY-MM-DD.";
      return buildApiErrorResponse(422, requestId, "INVALID_DATE", message, {
        date: message,
      });
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    if (month < 1 || month > 12) {
      const message = "Tháng dương lịch phải nằm trong khoảng từ 1 đến 12.";
      return buildApiErrorResponse(422, requestId, "INVALID_DATE", message, {
        month: message,
      });
    }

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

    const result = await convertSolarToLunarView({ year, month, day });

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
    const openApiPayload = {
      solar: data.solar,
      lunar: data.lunar,
      weekday: data.weekday,
      lunarLabelVi: data.lunarLabelVi,
      canChi: data.canChi,
      holidays: data.holidays,
      dayDetailPath: data.dayDetailPath,
      rulesVersion: data.rulesVersion,
    };

    return buildApiSuccessResponse(openApiPayload, meta, requestId, "no-store");
  } catch (error) {
    return logAndBuildInternalErrorResponse(
      "/api/v1/calendar/convert/solar-to-lunar",
      requestId,
      "Chưa thể đổi ngày lúc này. Vui lòng thử lại.",
      error,
    );
  }
}
