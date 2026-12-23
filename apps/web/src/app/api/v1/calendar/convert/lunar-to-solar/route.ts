import type { NextResponse } from "next/server";
import { convertLunarToSolarView } from "@/server/calendar";
import {
  buildApiErrorResponse,
  buildApiSuccessResponse,
  createApiRequestId,
  guardCalendarApiRequest,
  logAndBuildInternalErrorResponse,
} from "../../_shared";

export const dynamic = "force-dynamic";

const STRICT_INT_REGEX = /^-?\d+$/;

function parseStrictInt(raw: string | null): number | null {
  if (raw === null) {
    return null;
  }
  const trimmed = raw.trim();
  if (!STRICT_INT_REGEX.test(trimmed)) {
    return null;
  }
  const value = Number(trimmed);
  return Number.isSafeInteger(value) ? value : null;
}

export async function GET(request: Request): Promise<NextResponse> {
  const requestId = createApiRequestId();
  const guardResponse = guardCalendarApiRequest(
    request,
    "/api/v1/calendar/convert/lunar-to-solar",
    requestId,
  );
  if (guardResponse) {
    return guardResponse;
  }

  try {
    const { searchParams } = new URL(request.url);
    const rawYear = searchParams.get("year");
    const rawMonth = searchParams.get("month");
    const rawDay = searchParams.get("day");
    const rawIsLeapMonth = searchParams.get("isLeapMonth");

    const year = parseStrictInt(rawYear);
    if (year === null) {
      const message =
        rawYear === null || rawYear.trim().length === 0
          ? "Vui lòng nhập năm âm lịch."
          : "Năm âm lịch phải là số nguyên hợp lệ.";
      return buildApiErrorResponse(422, requestId, "INVALID_DATE", message, {
        year: message,
      });
    }

    const month = parseStrictInt(rawMonth);
    if (month === null) {
      const message =
        rawMonth === null || rawMonth.trim().length === 0
          ? "Vui lòng chọn tháng âm lịch (1–12)."
          : "Tháng âm lịch phải là số nguyên từ 1 đến 12.";
      return buildApiErrorResponse(422, requestId, "INVALID_DATE", message, {
        month: message,
      });
    }

    if (month === 13) {
      const message =
        "Không dùng tháng 13 cho tháng nhuận âm lịch; vui lòng dùng tháng 1–12 kèm isLeapMonth.";
      return buildApiErrorResponse(422, requestId, "INVALID_DATE", message, {
        month: message,
      });
    }

    if (month < 1 || month > 12) {
      const message = "Tháng âm lịch phải nằm trong khoảng từ 1 đến 12.";
      return buildApiErrorResponse(422, requestId, "INVALID_DATE", message, {
        month: message,
      });
    }

    const day = parseStrictInt(rawDay);
    if (day === null || day < 1 || day > 30) {
      const message = "Ngày âm lịch phải là số nguyên từ 1 đến 30.";
      return buildApiErrorResponse(422, requestId, "INVALID_LUNAR_DAY", message, {
        day: message,
      });
    }

    const normalizedLeap = rawIsLeapMonth?.trim();
    if (normalizedLeap !== "0" && normalizedLeap !== "1") {
      const message =
        'Tham số isLeapMonth bắt buộc phải là "0" (tháng thường) hoặc "1" (tháng nhuận).';
      return buildApiErrorResponse(422, requestId, "INVALID_LEAP_MONTH", message, {
        isLeapMonth: message,
      });
    }

    const result = await convertLunarToSolarView({
      year,
      month,
      day,
      isLeapMonth: normalizedLeap === "1",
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

      const fieldKey = result.field === "date" ? "year" : (result.field ?? "year");
      return buildApiErrorResponse(422, requestId, result.code, result.message, {
        [fieldKey]: result.message,
      });
    }

    const { data, meta } = result.data;
    const openApiPayload = {
      lunar: data.lunar,
      solar: data.solar,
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
      "/api/v1/calendar/convert/lunar-to-solar",
      requestId,
      "Chưa thể đổi ngày lúc này. Vui lòng thử lại.",
      error,
    );
  }
}
