import { NextResponse } from "next/server";
import {
  getGregorianDaysInMonth,
  getSafeEdgeTtlUntilVietnamMidnight,
  getVietnamToday,
} from "@/lib/date";
import { getDayInfoBySolar } from "@/server/calendar";

export const dynamic = "force-dynamic";

const STRICT_ISO_DATE_REGEX = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

function createRequestId(): string {
  try {
    return `req-${crypto.randomUUID()}`;
  } catch {
    return `req-${Date.now().toString(36)}`;
  }
}

function buildErrorHeaders(requestId: string): Record<string, string> {
  return {
    "Cache-Control": "no-store, must-revalidate",
    "X-Robots-Tag": "noindex, nofollow",
    "X-Request-Id": requestId,
  };
}

function buildDayCacheControl(year: number, month: number, day: number): string {
  const now = new Date();
  const vnToday = getVietnamToday(now);
  const isPastDay =
    year < vnToday.year ||
    (year === vnToday.year &&
      (month < vnToday.month || (month === vnToday.month && day < vnToday.day)));

  if (isPastDay) {
    return "public, max-age=300, s-maxage=3600, stale-while-revalidate=60";
  }

  const safeEdgeTtl = getSafeEdgeTtlUntilVietnamMidnight(now, 3600);
  if (safeEdgeTtl <= 0) {
    return "no-store, must-revalidate";
  }

  const browserMaxAge = Math.min(60, safeEdgeTtl);
  return `public, max-age=${browserMaxAge}, s-maxage=${safeEdgeTtl}, must-revalidate`;
}

export async function GET(
  _request: Request,
  context: { readonly params: Promise<{ readonly date: string }> },
): Promise<NextResponse> {
  const requestId = createRequestId();

  try {
    const { date } = await context.params;
    const match = STRICT_ISO_DATE_REGEX.exec(typeof date === "string" ? date.trim() : "");

    if (match === null) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_DATE",
            message: "Ngày dương lịch phải đúng định dạng YYYY-MM-DD.",
            fields: {
              date: "Ngày dương lịch phải đúng định dạng YYYY-MM-DD.",
            },
          },
          meta: { requestId },
        },
        {
          status: 422,
          headers: buildErrorHeaders(requestId),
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
      return NextResponse.json(
        {
          error: {
            code: "INVALID_DATE",
            message: `Ngày dương lịch không tồn tại (${dd}/${mm}/${yyyy}).`,
            fields: {
              day: `Ngày ${day} không tồn tại trong tháng ${month} năm ${year}.`,
            },
          },
          meta: { requestId },
        },
        {
          status: 422,
          headers: buildErrorHeaders(requestId),
        },
      );
    }

    const result = await getDayInfoBySolar({ year, month, day });

    if (!result.ok) {
      if (result.code === "DATA_UNAVAILABLE") {
        return NextResponse.json(
          {
            error: {
              code: "DATA_UNAVAILABLE",
              message: "Dữ liệu quy tắc lịch hiện chưa sẵn sàng. Vui lòng thử lại sau.",
            },
            meta: { requestId },
          },
          {
            status: 503,
            headers: buildErrorHeaders(requestId),
          },
        );
      }

      const fieldKey = result.field ?? "date";
      return NextResponse.json(
        {
          error: {
            code: result.code,
            message: result.message,
            fields: {
              [fieldKey]: result.message,
            },
          },
          meta: { requestId },
        },
        {
          status: 422,
          headers: buildErrorHeaders(requestId),
        },
      );
    }

    const { data: dayInfo, meta } = result.data;

    return NextResponse.json(
      {
        data: dayInfo,
        meta: {
          rulesVersion: meta.rulesVersion,
          engineVersion: meta.engineVersion,
          timezone: meta.timezone,
          supportedRange: meta.supportedRange,
          verifiedRange: meta.verifiedRange,
          requestId,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": buildDayCacheControl(year, month, day),
          "X-Robots-Tag": "noindex, nofollow",
          "X-Request-Id": requestId,
        },
      },
    );
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "Chưa thể tải dữ liệu lịch. Vui lòng thử lại.",
        },
        meta: { requestId },
      },
      {
        status: 500,
        headers: buildErrorHeaders(requestId),
      },
    );
  }
}
