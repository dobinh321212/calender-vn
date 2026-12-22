import { NextResponse } from "next/server";
import { z } from "zod";
import { getSafeEdgeTtlUntilVietnamMidnight, getVietnamToday } from "@/lib/date";
import { getMonthGridBySolar } from "@/server/calendar";

export const dynamic = "force-dynamic";

const monthQuerySchema = z.object({
  year: z
    .string({ required_error: "Thiếu tham số năm dương lịch (year)." })
    .trim()
    .regex(/^\d{4}$/, "Năm dương lịch phải gồm đúng 4 chữ số (YYYY)."),
  month: z
    .string({ required_error: "Thiếu tham số tháng dương lịch (month)." })
    .trim()
    .regex(/^\d{1,2}$/, "Tháng dương lịch phải là số nguyên từ 1 đến 12.")
    .refine((value) => {
      const parsed = Number(value);
      return Number.isSafeInteger(parsed) && parsed >= 1 && parsed <= 12;
    }, "Tháng dương lịch phải nằm trong khoảng 1–12 (cấm month = 13)."),
});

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

function buildMonthCacheControl(year: number, month: number): string {
  const now = new Date();
  const vnToday = getVietnamToday(now);
  const isPastMonth = year < vnToday.year || (year === vnToday.year && month < vnToday.month);

  if (isPastMonth) {
    return "public, max-age=300, s-maxage=3600, stale-while-revalidate=60";
  }

  const safeEdgeTtl = getSafeEdgeTtlUntilVietnamMidnight(now, 3600);
  if (safeEdgeTtl <= 0) {
    return "no-store, must-revalidate";
  }

  return `public, max-age=60, s-maxage=${safeEdgeTtl}, must-revalidate`;
}

export async function GET(request: Request): Promise<NextResponse> {
  const requestId = createRequestId();

  try {
    const { searchParams } = new URL(request.url);
    const parsedQuery = monthQuerySchema.safeParse({
      year: searchParams.get("year") ?? undefined,
      month: searchParams.get("month") ?? undefined,
    });

    if (!parsedQuery.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsedQuery.error.issues) {
        const key = String(issue.path[0] ?? "query");
        if (!fields[key]) {
          fields[key] = issue.message;
        }
      }

      const firstMessage =
        parsedQuery.error.issues[0]?.message ?? "Tham số năm/tháng dương lịch không hợp lệ.";

      return NextResponse.json(
        {
          error: {
            code: "INVALID_DATE",
            message: firstMessage,
            fields,
          },
          meta: { requestId },
        },
        {
          status: 422,
          headers: buildErrorHeaders(requestId),
        },
      );
    }

    const year = Number(parsedQuery.data.year);
    const month = Number(parsedQuery.data.month);
    const result = await getMonthGridBySolar(year, month);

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

      const fieldKey = result.field === "month" ? "month" : "year";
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

    const { data: grid, meta } = result.data;

    // Shape `data` & `meta` strictly per `contracts/openapi/calendar-v1.yaml` (`MonthGridSuccessResponse`).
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

    return NextResponse.json(
      {
        data: openApiGrid,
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
          "Cache-Control": buildMonthCacheControl(year, month),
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
