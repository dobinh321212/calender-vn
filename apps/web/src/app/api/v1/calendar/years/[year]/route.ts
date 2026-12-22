import { NextResponse } from "next/server";
import { z } from "zod";
import { getSafeEdgeTtlUntilVietnamMidnight, getVietnamToday } from "@/lib/date";
import { getYearOverviewByYear } from "@/server/calendar";

export const dynamic = "force-dynamic";

const yearParamsSchema = z.object({
  year: z
    .string({ required_error: "Thiếu tham số năm dương lịch (year)." })
    .trim()
    .regex(/^\d{4}$/, "Năm dương lịch phải gồm đúng 4 chữ số (YYYY)."),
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

function buildYearCacheControl(year: number): string {
  const now = new Date();
  const vnToday = getVietnamToday(now);

  if (year !== vnToday.year) {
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
  context: { readonly params: Promise<{ readonly year: string }> },
): Promise<NextResponse> {
  const requestId = createRequestId();

  try {
    const rawParams = await context.params;
    const parsedParams = yearParamsSchema.safeParse({
      year: rawParams.year,
    });

    if (!parsedParams.success) {
      const firstMessage =
        parsedParams.error.issues[0]?.message ?? "Tham số năm dương lịch không hợp lệ.";

      return NextResponse.json(
        {
          error: {
            code: "INVALID_DATE",
            message: firstMessage,
            fields: {
              year: firstMessage,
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

    const year = Number(parsedParams.data.year);
    const result = await getYearOverviewByYear(year);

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

      return NextResponse.json(
        {
          error: {
            code: result.code,
            message: result.message,
            fields: {
              year: result.message,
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

    const { data: overview, meta } = result.data;

    const openApiOverview = {
      year: overview.year,
      isSolarLeapYear: overview.isSolarLeapYear,
      months: overview.months,
      majorHolidays: overview.majorHolidays,
      rulesVersion: overview.rulesVersion,
    };

    return NextResponse.json(
      {
        data: openApiOverview,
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
          "Cache-Control": buildYearCacheControl(year),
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
