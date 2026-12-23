import fs from "node:fs";
import path from "node:path";
import type { Result, RuleRepository, RuleSnapshot } from "@lich-viet/calendar-engine";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ABOUT_TOC_ITEMS,
  AboutPageView,
  buildAboutBreadcrumbs,
  buildPolicyBreadcrumbs,
  POLICY_TOC_ITEMS,
  PolicyPageView,
  StatusErrorView,
} from "@/features/support";
import { CULTURAL_DISCLAIMER_TEXT } from "@/lib/calendar";
import type * as CalendarServerModule from "@/server/calendar";
import {
  createCalendarService,
  readSupportEmailFromEnv,
  type CalendarService,
} from "@/server/calendar";
import { FileRuleRepository, resolveDefaultCalendarDataDir } from "@/server/db";

const { activeServiceHolder, createDefaultTestService } = vi.hoisted(() => {
  let service: CalendarService | null = null;
  return {
    activeServiceHolder: {
      get current(): CalendarService {
        if (!service) {
          throw new Error("Test service not initialized");
        }
        return service;
      },
      set current(next: CalendarService) {
        service = next;
      },
    },
    createDefaultTestService: {
      factory: null as null | (() => CalendarService),
    },
  };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/gioi-thieu",
  useParams: () => ({}),
}));

vi.mock("@/server/calendar", async (importOriginal) => {
  const actual = await importOriginal<typeof CalendarServerModule>();
  return {
    ...actual,
    getCalendarMeta: () => activeServiceHolder.current.getCalendarMeta(),
    getDayInfoForToday: () => activeServiceHolder.current.getDayInfoForToday(),
  };
});

import { GET as getMetaApiRoute } from "@/app/api/v1/calendar/meta/route";
import { GET as getTodayApiRoute } from "@/app/api/v1/calendar/today/route";
import PolicyPage, {
  dynamic as policyDynamic,
  generateMetadata as generatePolicyMetadata,
} from "@/app/chinh-sach/page";
import GlobalError from "@/app/error";
import AboutPage, {
  dynamic as aboutDynamic,
  generateMetadata as generateAboutMetadata,
} from "@/app/gioi-thieu/page";
import NotFound, { metadata as notFoundMetadata } from "@/app/not-found";

function escapeHtmlText(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

const WEB_ROOT = path.resolve(__dirname, "..");

function createServiceForVersion(
  version: "v2026.1" | "v2026.2",
  nowProvider: () => Date = () => new Date("2026-12-18T10:00:00.000Z"),
): CalendarService {
  const fileRepo = new FileRuleRepository(resolveDefaultCalendarDataDir());
  const pinnedRepo: RuleRepository = {
    getActivePublishedSnapshot: () => fileRepo.getSnapshotByVersion(version),
    getSnapshotByVersion: (v) => fileRepo.getSnapshotByVersion(v),
    listPublishedVersions: () => fileRepo.listPublishedVersions(),
    healthCheck: async () => ({
      ok: true,
      mode: "file",
      activeVersion: version,
    }),
  };
  return createCalendarService({
    repository: pinnedRepo,
    nowProvider,
  });
}

function createFailingService(): CalendarService {
  const failingRepo: RuleRepository = {
    async getActivePublishedSnapshot(): Promise<Result<RuleSnapshot>> {
      return { ok: false, code: "DATA_UNAVAILABLE", message: "DB down" };
    },
    async getSnapshotByVersion(): Promise<Result<RuleSnapshot>> {
      return { ok: false, code: "DATA_UNAVAILABLE", message: "DB down" };
    },
    async listPublishedVersions() {
      return { ok: false, code: "DATA_UNAVAILABLE", message: "DB down" };
    },
    async healthCheck() {
      return { ok: false, mode: "mysql", errorCode: "DATA_UNAVAILABLE" };
    },
  };
  return createCalendarService({ repository: failingRepo });
}

createDefaultTestService.factory = () => createServiceForVersion("v2026.2");

const ENV_KEYS = ["APP_ENV", "ALLOW_INDEXING", "SITE_URL", "SUPPORT_EMAIL"] as const;
const savedEnv: Record<string, string | undefined> = {};

function captureEnv(): void {
  for (const key of ENV_KEYS) {
    savedEnv[key] = process.env[key];
  }
}

function restoreEnv(): void {
  for (const key of ENV_KEYS) {
    const prev = savedEnv[key];
    if (prev === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = prev;
    }
  }
}

describe("SCR-07 Support Pages (/gioi-thieu, /chinh-sach), Error States & OpenAPI meta/today", () => {
  beforeEach(() => {
    captureEnv();
    activeServiceHolder.current = createDefaultTestService.factory!();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T10:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreEnv();
    vi.restoreAllMocks();
  });

  describe("/gioi-thieu (AboutPage & AboutPageView)", () => {
    it("exports force-dynamic and builds truthful metadata & canonical for /gioi-thieu", async () => {
      expect(aboutDynamic).toBe("force-dynamic");

      process.env.SITE_URL = "https://lichviet.example.org";
      process.env.APP_ENV = "staging";
      process.env.ALLOW_INDEXING = "false";
      const stagingMeta = await generateAboutMetadata();
      expect(stagingMeta.alternates?.canonical).toBe("/gioi-thieu");
      expect(stagingMeta.robots).toEqual({ index: false, follow: false });

      process.env.APP_ENV = "production";
      process.env.ALLOW_INDEXING = "true";
      const prodMeta = await generateAboutMetadata();
      expect(prodMeta.alternates?.canonical).toBe("/gioi-thieu");
      expect(prodMeta.robots).toEqual({ index: true, follow: true });
      expect(String(prodMeta.description)).toContain("v2026.2");
      expect(String(prodMeta.description)).not.toContain("100%");

      activeServiceHolder.current = createFailingService();
      const unavailableMeta = await generateAboutMetadata();
      expect(unavailableMeta.robots).toEqual({ index: false, follow: false });
    });

    it("renders all 5 required anchors, methodology, dynamic v2026.2 sources, range, UTC+7 retroactive rule, and disclaimer", async () => {
      delete process.env.SUPPORT_EMAIL;
      process.env.SITE_URL = "https://lichviet.example.org";

      const element = await AboutPage();
      const html = renderToStaticMarkup(element);

      // Single <h1> + Breadcrumb 2 levels + BreadcrumbList JSON-LD
      expect(html.match(/<h1\b/g)?.length).toBe(1);
      expect(html).toContain('aria-label="Breadcrumb"');
      expect(html).toContain('href="/">Trang chủ</a>');
      expect(html).toContain("Giới thiệu");
      expect(html).toContain('"@type":"BreadcrumbList"');
      expect(html).toContain("https://lichviet.example.org/gioi-thieu");

      // Desktop nav must NOT mark any of the 5 primary items as active
      expect(html).toContain('data-lv-article="about"');
      expect(html).toContain('class="lv-desktop-nav"');
      const desktopNavSection =
        html.split('<nav class="lv-desktop-nav"')[1]?.split("</nav>")[0] ?? "";
      expect(desktopNavSection).not.toContain('aria-current="page"');

      // 5 anchors in TOC and matching section ids 1-to-1
      expect(ABOUT_TOC_ITEMS.map((item) => item.id)).toEqual([
        "phuong-phap",
        "nguon-du-lieu",
        "pham-vi",
        "van-hoa",
        "lien-he",
      ]);
      for (const item of ABOUT_TOC_ITEMS) {
        expect(html).toContain(`href="#${item.id}"`);
        expect(html).toContain(`id="${item.id}"`);
      }
      expect(html).toContain('id="pham-vi-nam"');

      // Methodology details
      expect(html).toContain("astronomy-engine");
      expect(html).toContain("MIT");
      expect(html).toContain("Asia/Ho_Chi_Minh");
      expect(html).toContain("UTC+7");
      expect(html).toContain("isLeapMonth: boolean");
      expect(html).toContain("month = 13");
      expect(html).toContain("vn-canchi-tet-lunar-v1");
      expect(html).toContain("H1-civil-day");
      expect(html).toContain("13");

      // Dynamic rulesVersion + 10 published sources from v2026.2
      expect(html).toContain("v2026.2");
      const metaRes = await activeServiceHolder.current.getCalendarMeta();
      expect(metaRes.ok).toBe(true);
      if (metaRes.ok) {
        expect(metaRes.data.data.sources.length).toBe(10);
        for (const source of metaRes.data.data.sources) {
          expect(html).toContain(escapeHtmlText(source.title));
          expect(html).toContain(escapeHtmlText(source.publisher));
          expect(html).toContain(escapeHtmlText(source.version));
        }
      }

      // Supported vs verified range & retroactive UTC+7 note before 1975
      expect(html).toContain("1901–2100");
      expect(html).toContain("quy ước hồi tố");
      expect(html).toContain("1975");

      // Cultural disclaimer & layer separation
      expect(html).toContain(CULTURAL_DISCLAIMER_TEXT);
      expect(html).toContain("DATA-CORE");
      expect(html).toContain("DATA-CULT");
      expect(html).toContain("HolidayOverride");
      expect(html).toContain("annotate-swap");

      // Unset SUPPORT_EMAIL: must NOT leak fake email addresses
      expect(html).not.toContain("mailto:");
      expect(html).not.toContain("support@lichviet.vn");
      expect(html).not.toContain("contact@example.com");
      expect(html).toContain("chưa được cấu hình");

      // Internal link to /chinh-sach must NOT use ExternalLink icon
      const crossLinkSection =
        html.split('class="lv-article-crosslink"')[1]?.split("</aside>")[0] ?? "";
      expect(crossLinkSection).toContain('href="/chinh-sach"');
      expect(crossLinkSection).not.toContain("lucide-external-link");
    });

    it("displays 'Đang kiểm chứng' when verifiedSolarRange is null (v2026.1) and renders mailto when SUPPORT_EMAIL is set", async () => {
      activeServiceHolder.current = createServiceForVersion("v2026.1");
      process.env.SUPPORT_EMAIL = "bao-loi@lichviet.example";

      const element = await AboutPage();
      const html = renderToStaticMarkup(element);

      expect(html).toContain("v2026.1");
      expect(html).toContain("Đang kiểm chứng");
      expect(html).toContain("Đang xác minh (tạm ẩn)");
      expect(html).toContain('href="mailto:bao-loi@lichviet.example');
      expect(html).toContain("bao-loi@lichviet.example");
    });

    it("validates SUPPORT_EMAIL safely on the server and rejects malformed or injected values", () => {
      delete process.env.SUPPORT_EMAIL;
      expect(readSupportEmailFromEnv()).toBeNull();

      process.env.SUPPORT_EMAIL = "   ";
      expect(readSupportEmailFromEnv()).toBeNull();

      process.env.SUPPORT_EMAIL = "invalid-email";
      expect(readSupportEmailFromEnv()).toBeNull();

      process.env.SUPPORT_EMAIL = "a@b.vn\r\nBcc:evil@x.com";
      expect(readSupportEmailFromEnv()).toBeNull();

      process.env.SUPPORT_EMAIL = "  hotro@lichviet.example.vn  ";
      expect(readSupportEmailFromEnv()).toBe("hotro@lichviet.example.vn");
    });

    it("renders 503 StatusErrorView when getCalendarMeta fails on /gioi-thieu", async () => {
      activeServiceHolder.current = createFailingService();

      const element = await AboutPage();
      const html = renderToStaticMarkup(element);

      expect(html).toContain("503 · Tạm thời gián đoạn dữ liệu");
      expect(html).not.toContain('aria-label="Breadcrumb"');
      expect(html).toContain('href="/gioi-thieu"');
      expect(html).toContain('href="/"');
    });
  });

  describe("/chinh-sach (PolicyPage & PolicyPageView)", () => {
    it("exports force-dynamic and builds canonical /chinh-sach metadata", async () => {
      expect(policyDynamic).toBe("force-dynamic");

      process.env.SITE_URL = "https://lichviet.example.org";
      process.env.APP_ENV = "production";
      process.env.ALLOW_INDEXING = "true";

      const meta = await generatePolicyMetadata();
      expect(meta.alternates?.canonical).toBe("/chinh-sach");
      expect(meta.robots).toEqual({ index: true, follow: true });

      process.env.ALLOW_INDEXING = "false";
      const stagingMeta = await generatePolicyMetadata();
      expect(stagingMeta.robots).toEqual({ index: false, follow: false });
    });

    it("shares ArticleLayout, syncs every TOC href 1-to-1 with section ids (DEF-G02-05), and states truthful MVP privacy", async () => {
      delete process.env.SUPPORT_EMAIL;
      process.env.SITE_URL = "https://lichviet.example.org";

      const element = await PolicyPage();
      const html = renderToStaticMarkup(element);

      expect(html.match(/<h1\b/g)?.length).toBe(1);
      expect(html).toContain('data-lv-article="policy"');
      expect(html).toContain('aria-label="Breadcrumb"');
      expect(html).toContain('href="/">Trang chủ</a>');
      expect(html).toContain("Chính sách &amp; Quyền riêng tư");
      expect(html).toContain('"@type":"BreadcrumbList"');

      // DEF-G02-05: Every TOC link matches a section id 1:1
      expect(POLICY_TOC_ITEMS.map((item) => item.id)).toEqual([
        "quyen-rieng-tu",
        "du-lieu-nhat-ky",
        "mien-tru-trach-nhiem",
        "lien-he-chinh-sach",
      ]);
      for (const item of POLICY_TOC_ITEMS) {
        expect(html).toContain(`href="#${item.id}"`);
        expect(html).toContain(`id="${item.id}"`);
      }

      // Truthful MVP policy (no accounts, zero PII, no 3rd-party tracking)
      expect(html).toContain("Không tạo tài khoản người dùng");
      expect(html).toContain("Không lưu lịch sử tra cứu cá nhân");
      expect(html).toContain("Không quảng cáo");
      expect(html).toContain("DATA-REF");
      expect(html).toContain("requestId");
      expect(html).toContain(CULTURAL_DISCLAIMER_TEXT);
      expect(html).toContain("v2026.2");

      // Cross-link back to /gioi-thieu without external-link icon
      const crossLinkSection =
        html.split('class="lv-article-crosslink"')[1]?.split("</aside>")[0] ?? "";
      expect(crossLinkSection).toContain('href="/gioi-thieu"');
      expect(crossLinkSection).not.toContain("lucide-external-link");
    });

    it("renders PolicyPageView cleanly even when meta is null and AboutPageView with custom verifiedSolarRange=null", async () => {
      const policyFallbackHtml = renderToStaticMarkup(
        <PolicyPageView
          meta={null}
          vnToday={{ year: 2026, month: 12, day: 18 }}
          supportEmail="policy@lichviet.example"
        />,
      );
      expect(policyFallbackHtml).toContain('data-lv-article="policy"');
      expect(policyFallbackHtml).toContain('href="mailto:policy@lichviet.example');

      const metaRes = await activeServiceHolder.current.getCalendarMeta();
      expect(metaRes.ok).toBe(true);
      if (metaRes.ok) {
        const unverifiedAboutHtml = renderToStaticMarkup(
          <AboutPageView
            meta={{ ...metaRes.data.data, verifiedSolarRange: null }}
            vnToday={{ year: 2026, month: 12, day: 18 }}
            supportEmail={null}
          />,
        );
        expect(unverifiedAboutHtml).toContain("Đang kiểm chứng");
        expect(unverifiedAboutHtml).not.toContain("mailto:");
      }
    });
  });

  describe("SCR-07 Error States (404 / Out-of-Range / 500 / 503)", () => {
    it("unifies 404, Out-of-Range, 500, and 503 with hidden Breadcrumb, activeNav=none, and real recovery CTAs", () => {
      expect(notFoundMetadata.robots).toEqual({ index: false, follow: false });

      const notFoundHtml = renderToStaticMarkup(<NotFound />);
      expect(notFoundHtml).toContain("404 · Không tìm thấy");
      expect(notFoundHtml).not.toContain('aria-label="Breadcrumb"');
      expect(notFoundHtml).toContain('href="/">Về Hôm nay</a>');
      expect(notFoundHtml).toContain('href="/lich-thang">Xem Lịch tháng</a>');
      expect(notFoundHtml).toContain('href="/doi-ngay-am-duong">Đổi ngày</a>');
      expect(notFoundHtml).not.toContain('href="#"');

      const outOfRangeHtml = renderToStaticMarkup(
        <StatusErrorView
          kind="out-of-range-404"
          vnToday={{ year: 2026, month: 12, day: 18 }}
          supportedRange={{ minSolarYear: 1901, maxSolarYear: 2100 }}
        />,
      );
      expect(outOfRangeHtml).toContain("404 · Ngoài phạm vi hỗ trợ");
      expect(outOfRangeHtml).toContain("1901–2100");
      expect(outOfRangeHtml).toContain('aria-label="Chọn ngày trong phạm vi hỗ trợ"');
      expect(outOfRangeHtml).not.toContain('aria-label="Breadcrumb"');

      const err = new Error("SECRET_DB_URL=mysql://root:pass@mysql:3306/lich_viet");
      err.stack = "Error at prisma.ts:99";
      const errorHtml = renderToStaticMarkup(<GlobalError error={err} reset={vi.fn()} />);
      expect(errorHtml).toContain("500 · Sự cố hệ thống");
      expect(errorHtml).not.toContain("SECRET_DB_URL");
      expect(errorHtml).not.toContain("prisma.ts");
      expect(errorHtml).not.toContain('aria-label="Breadcrumb"');

      const unavailableHtml = renderToStaticMarkup(
        <StatusErrorView
          kind="service-unavailable-503"
          retryHref="/gioi-thieu"
          requestId="req-abc-123"
        />,
      );
      expect(unavailableHtml).toContain("503 · Tạm thời gián đoạn dữ liệu");
      expect(unavailableHtml).toContain("req-abc-123");
      expect(unavailableHtml).toContain('href="/gioi-thieu"');
      expect(unavailableHtml).toContain('href="/"');
      expect(unavailableHtml).not.toContain('aria-label="Breadcrumb"');
    });
  });

  describe("OpenAPI /api/v1/calendar/meta & /api/v1/calendar/today", () => {
    it("GET /api/v1/calendar/meta returns 200 with Cache-Control, X-Robots-Tag, and full metadata", async () => {
      const response = await getMetaApiRoute();
      expect(response.status).toBe(200);
      expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(response.headers.get("Cache-Control")).toBe(
        "public, max-age=300, s-maxage=3600, stale-while-revalidate=60",
      );
      expect(response.headers.get("X-Request-Id")).toMatch(/^req-/);

      const body = (await response.json()) as {
        data: {
          timezone: string;
          utcOffsetMinutes: number;
          weekStartsOn: number;
          rulesVersion: string;
          supportedSolarRange: { minSolarYear: number; maxSolarYear: number };
          verifiedSolarRange: { minSolarYear: number; maxSolarYear: number } | null;
          sources: unknown[];
        };
        meta: { rulesVersion: string; requestId: string };
      };
      expect(body.data.timezone).toBe("Asia/Ho_Chi_Minh");
      expect(body.data.utcOffsetMinutes).toBe(420);
      expect(body.data.weekStartsOn).toBe(1);
      expect(body.data.rulesVersion).toBe("v2026.2");
      expect(body.data.verifiedSolarRange).toEqual({ minSolarYear: 1901, maxSolarYear: 2100 });
      expect(body.data.sources.length).toBe(10);
      expect(body.meta.rulesVersion).toBe("v2026.2");
    });

    it("GET /api/v1/calendar/today returns 200 with VN date, safe midnight Cache-Control, and noindex", async () => {
      // 2026-12-18 16:59:57 UTC = 2026-12-18 23:59:57 Asia/Ho_Chi_Minh (3s before midnight)
      vi.setSystemTime(new Date("2026-12-18T16:59:57.000Z"));
      activeServiceHolder.current = createServiceForVersion(
        "v2026.2",
        () => new Date("2026-12-18T16:59:57.000Z"),
      );

      const nearMidnightRes = await getTodayApiRoute();
      expect(nearMidnightRes.status).toBe(200);
      expect(nearMidnightRes.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(nearMidnightRes.headers.get("Cache-Control")).toBe("no-store, must-revalidate");

      // 2026-12-18 17:00:05 UTC = 2026-12-19 00:00:05 Asia/Ho_Chi_Minh
      const afterMidnight = new Date("2026-12-18T17:00:05.000Z");
      vi.setSystemTime(afterMidnight);
      activeServiceHolder.current = createServiceForVersion("v2026.2", () => afterMidnight);

      const res = await getTodayApiRoute();
      expect(res.status).toBe(200);
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(res.headers.get("Cache-Control")).toBe(
        "public, max-age=0, s-maxage=300, must-revalidate",
      );

      const body = (await res.json()) as {
        data: { solar: { year: number; month: number; day: number }; isToday: boolean };
        meta: { rulesVersion: string };
      };
      expect(body.data.solar).toEqual({ year: 2026, month: 12, day: 19 });
      expect(body.data.isToday).toBe(true);
      expect(body.meta.rulesVersion).toBe("v2026.2");
    });

    it("returns 503 DATA_UNAVAILABLE with no-store when repository fails", async () => {
      activeServiceHolder.current = createFailingService();

      const metaRes = await getMetaApiRoute();
      expect(metaRes.status).toBe(503);
      expect(metaRes.headers.get("Cache-Control")).toBe("no-store, must-revalidate");
      expect(metaRes.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");

      const todayRes = await getTodayApiRoute();
      expect(todayRes.status).toBe(503);
      expect(todayRes.headers.get("Cache-Control")).toBe("no-store, must-revalidate");
      expect(todayRes.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    });
  });

  describe("Architecture & Security Boundaries", () => {
    it("never reads SUPPORT_EMAIL or NEXT_PUBLIC_* in features/support, and builds breadcrumbs cleanly", () => {
      expect(buildAboutBreadcrumbs()).toEqual([
        { label: "Trang chủ", href: "/" },
        { label: "Giới thiệu" },
      ]);
      expect(buildPolicyBreadcrumbs()).toEqual([
        { label: "Trang chủ", href: "/" },
        { label: "Chính sách & Quyền riêng tư" },
      ]);

      const supportDir = path.join(WEB_ROOT, "src", "features", "support");
      for (const fileName of fs.readdirSync(supportDir)) {
        const content = fs.readFileSync(path.join(supportDir, fileName), "utf8");
        expect(content).not.toContain("SUPPORT_EMAIL");
        expect(content).not.toContain("NEXT_PUBLIC_");
        expect(content).not.toContain("@/server");
        expect(content).not.toContain("@lich-viet/calendar-engine");
        expect(content).not.toContain("@prisma");
      }
    });
  });
});
