import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import GlobalError from "@/app/error";
import NotFound, { metadata as notFoundMetadata } from "@/app/not-found";

describe("SCR-07 Error Boundaries (not-found.tsx & error.tsx)", () => {
  it("renders not-found.tsx with AppShell (hidden Breadcrumb, activeNav=none), noindex metadata, and 3 recovery CTAs", () => {
    expect(notFoundMetadata.robots).toEqual({ index: false, follow: false });

    const html = renderToStaticMarkup(<NotFound />);

    expect(html).toContain("404 · Không tìm thấy");
    expect(html).toContain("Không tìm thấy trang hoặc ngày bạn yêu cầu");
    expect(html).toContain("không tự động chuyển sang ngày khác");

    // 3 real CTAs
    expect(html).toContain('href="/">Về Hôm nay</a>');
    expect(html).toContain('href="/lich-thang">Xem Lịch tháng</a>');
    expect(html).toContain('href="/doi-ngay-am-duong">Đổi ngày</a>');
    expect(html).not.toContain('href="#"');

    // Breadcrumb hidden & no desktop nav item active
    expect(html).not.toContain('aria-label="Breadcrumb"');
    expect(html).not.toContain('aria-current="page"');
  });

  it("renders error.tsx without leaking error.message, stack trace, SQL, or secrets", () => {
    const sensitiveError = new Error(
      "SQL_LEAK: Access denied for user 'lichviet_ro' at mysql://root:SUPER_SECRET_PW@mysql:3306/lich_viet",
    );
    sensitiveError.stack =
      "Error: boom\n    at secretInternalHandler (/workspace/apps/web/src/server/db/prisma.ts:42:9)";

    const reset = vi.fn();
    const html = renderToStaticMarkup(<GlobalError error={sensitiveError} reset={reset} />);

    expect(html).toContain("500 · Sự cố hệ thống");
    expect(html).toContain("Đã xảy ra sự cố hệ thống");
    expect(html).toContain(">Thử lại</button>");
    expect(html).toContain('href="/">Về Hôm nay</a>');
    expect(html).not.toContain('href="#"');

    // Breadcrumb hidden & no desktop nav item active
    expect(html).not.toContain('aria-label="Breadcrumb"');
    expect(html).not.toContain('aria-current="page"');

    // Must NEVER expose error message, stack trace, SQL, or internal paths
    expect(html).not.toContain("SQL_LEAK");
    expect(html).not.toContain("SUPER_SECRET_PW");
    expect(html).not.toContain("mysql://");
    expect(html).not.toContain("lichviet_ro");
    expect(html).not.toContain("prisma.ts");
    expect(html).not.toContain("secretInternalHandler");
  });
});
