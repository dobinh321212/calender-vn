import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  AppShell,
  BrandLogo,
  Breadcrumb,
  MobileNavDrawer,
  SiteFooter,
  SiteHeader,
} from "@/components/layout";
import {
  getFocusableElements,
  handleDrawerKeyDown,
  setShellRegionsInert,
  type FocusableElementLike,
  type InertTargetLike,
} from "@/components/layout/drawer-a11y";

const WEB_ROOT = path.resolve(__dirname, "..");

describe("BrandLogo (AST-BRAND-01)", () => {
  it("renders unified calendar + crescent SVG mark and never uses <h1>", () => {
    const html = renderToStaticMarkup(<BrandLogo variant="header" />);

    expect(html).toContain('viewBox="0 0 32 32"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('focusable="false"');
    expect(html).toContain("<span>Lịch Việt</span>");
    expect(html).toContain('href="/"');
    expect(html).not.toContain("<h1");
  });

  it("supports static non-link rendering inside drawer header", () => {
    const html = renderToStaticMarkup(<BrandLogo variant="drawer" href={null} />);

    expect(html).toContain('<span class="lv-brand">');
    expect(html).not.toContain("<a ");
  });
});

describe("SiteHeader (Desktop 5 MVP items + Mobile Top Bar)", () => {
  it("renders all 5 MVP nav items with canonical links when vnToday is provided", () => {
    const html = renderToStaticMarkup(
      <SiteHeader activeNav="month" vnToday={{ year: 2026, month: 12, day: 18 }} />,
    );

    expect(html).toContain('aria-label="Điều hướng chính"');
    expect(html).toContain('href="/">Hôm nay</a>');
    expect(html).toContain('href="/lich-thang/2026/12"');
    expect(html).toContain('href="/lich-nam/2026"');
    expect(html).toContain('href="/doi-ngay-am-duong"');
    expect(html).toContain('href="/ngay-le"');
    expect(html).not.toContain('href="#"');

    // Active nav has aria-current="page"
    expect(html).toMatch(
      /class="lv-desktop-nav__link"[^>]*aria-current="page"[^>]*>Lịch tháng<\/a>|href="\/lich-thang\/2026\/12"[^>]*aria-current="page"[^>]*>Lịch tháng<\/a>/,
    );
  });

  it("renders fallback /lich-thang and /lich-nam links and clears active state when activeNav is none", () => {
    const html = renderToStaticMarkup(<SiteHeader activeNav="none" />);

    expect(html).toContain('href="/lich-thang"');
    expect(html).toContain('href="/lich-nam"');
    expect(html).not.toContain('aria-current="page"');
  });

  it("renders Mobile Top Bar with BrandLogo, quick Đổi ngày link, and ☰ Menu trigger button", () => {
    const html = renderToStaticMarkup(<SiteHeader activeNav="converter" />);

    expect(html).toContain('class="lv-mobile-actions"');
    expect(html).toContain('class="lv-mobile-quick-link"');
    expect(html).toContain('id="lv-mobile-menu-trigger"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="lv-mobile-drawer"');
    expect(html).toContain('aria-label="Mở menu điều hướng"');
    expect(html).toMatch(/class="lv-mobile-quick-link"[^>]*aria-current="page"[^>]*>Đổi ngày<\/a>/);
  });
});

describe("MobileNavDrawer & Keyboard / Focus Trap A11y", () => {
  it("renders closed when isOpen is false", () => {
    const html = renderToStaticMarkup(
      <MobileNavDrawer isOpen={false} onClose={() => undefined} activeNav="today" />,
    );
    expect(html).toBe("");
  });

  it("renders dialog with 5 MVP items plus Giới thiệu and Chính sách when open", () => {
    const html = renderToStaticMarkup(
      <MobileNavDrawer
        isOpen
        onClose={() => undefined}
        activeNav="policy"
        vnToday={{ year: 2026, month: 12, day: 18 }}
      />,
    );

    expect(html).toContain('id="lv-mobile-drawer"');
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-labelledby="lv-drawer-title"');
    expect(html).toContain('id="lv-drawer-close"');
    expect(html).toContain('aria-label="Đóng menu điều hướng"');
    expect(html).toContain(">Hôm nay</a>");
    expect(html).toContain(">Lịch tháng</a>");
    expect(html).toContain(">Lịch năm</a>");
    expect(html).toContain(">Đổi ngày</a>");
    expect(html).toContain(">Ngày lễ</a>");
    expect(html).toContain('href="/gioi-thieu"');
    expect(html).toContain('href="/chinh-sach"');
    expect(html).toMatch(
      /class="lv-drawer__link"[^>]*aria-current="page"[^>]*href="\/chinh-sach"[^>]*>Chính sách<\/a>/,
    );
  });

  it("handles Escape, Tab wrap-around, and Shift+Tab wrap-around in drawer focus trap", () => {
    const makeEl = (hidden = false, disabled = false) => {
      const focus = vi.fn();
      return {
        focus,
        hasAttribute: (name: string) => name === "disabled" && disabled,
        getAttribute: (name: string) => (name === "aria-hidden" && hidden ? "true" : null),
      } satisfies FocusableElementLike;
    };

    const closeBtn = makeEl();
    const midLink = makeEl();
    const hiddenLink = makeEl(true, false);
    const disabledBtn = makeEl(false, true);
    const lastLink = makeEl();

    const container = {
      querySelectorAll: () => [closeBtn, midLink, hiddenLink, disabledBtn, lastLink],
      contains: (node: unknown) => [closeBtn, midLink, lastLink].includes(node as typeof closeBtn),
    };

    const focusables = getFocusableElements(container);
    expect(focusables).toEqual([closeBtn, midLink, lastLink]);

    const onClose = vi.fn();
    const escPrevent = vi.fn();
    expect(
      handleDrawerKeyDown(
        { key: "Escape", shiftKey: false, preventDefault: escPrevent },
        { container, activeElement: midLink, onClose },
      ),
    ).toBe(true);
    expect(escPrevent).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);

    // Tab on last element wraps to first (closeBtn)
    const tabLastPrevent = vi.fn();
    expect(
      handleDrawerKeyDown(
        { key: "Tab", shiftKey: false, preventDefault: tabLastPrevent },
        { container, activeElement: lastLink, onClose },
      ),
    ).toBe(true);
    expect(tabLastPrevent).toHaveBeenCalledTimes(1);
    expect(closeBtn.focus).toHaveBeenCalledTimes(1);

    // Shift+Tab on first element wraps to last (lastLink)
    const shiftFirstPrevent = vi.fn();
    expect(
      handleDrawerKeyDown(
        { key: "Tab", shiftKey: true, preventDefault: shiftFirstPrevent },
        { container, activeElement: closeBtn, onClose },
      ),
    ).toBe(true);
    expect(shiftFirstPrevent).toHaveBeenCalledTimes(1);
    expect(lastLink.focus).toHaveBeenCalledTimes(1);

    // Tab in middle does not trap
    const tabMidPrevent = vi.fn();
    expect(
      handleDrawerKeyDown(
        { key: "Tab", shiftKey: false, preventDefault: tabMidPrevent },
        { container, activeElement: midLink, onClose },
      ),
    ).toBe(false);
    expect(tabMidPrevent).not.toHaveBeenCalled();

    // Non-Tab/Escape key is ignored
    expect(
      handleDrawerKeyDown(
        { key: "Enter", shiftKey: false, preventDefault: vi.fn() },
        { container, activeElement: midLink, onClose },
      ),
    ).toBe(false);

    // Focus outside container wraps to first on Tab and last on Shift+Tab
    const outsideEl = makeEl();
    const tabOutsidePrevent = vi.fn();
    expect(
      handleDrawerKeyDown(
        { key: "Tab", shiftKey: false, preventDefault: tabOutsidePrevent },
        { container, activeElement: outsideEl, onClose },
      ),
    ).toBe(true);
    expect(tabOutsidePrevent).toHaveBeenCalledTimes(1);
    expect(closeBtn.focus).toHaveBeenCalledTimes(2);

    const shiftOutsidePrevent = vi.fn();
    expect(
      handleDrawerKeyDown(
        { key: "Tab", shiftKey: true, preventDefault: shiftOutsidePrevent },
        { container, activeElement: outsideEl, onClose },
      ),
    ).toBe(true);
    expect(shiftOutsidePrevent).toHaveBeenCalledTimes(1);
    expect(lastLink.focus).toHaveBeenCalledTimes(2);

    // Empty container prevents Tab escape
    const emptyPrevent = vi.fn();
    expect(
      handleDrawerKeyDown(
        { key: "Tab", shiftKey: false, preventDefault: emptyPrevent },
        { container: { querySelectorAll: () => [] }, activeElement: null, onClose },
      ),
    ).toBe(true);
    expect(emptyPrevent).toHaveBeenCalledTimes(1);
  });

  it("toggles inert and aria-hidden on background shell regions cleanly", () => {
    const attrs = new Map<string, string>();
    const region: InertTargetLike = {
      inert: false,
      setAttribute: (name, value) => {
        attrs.set(name, value);
      },
      removeAttribute: (name) => {
        attrs.delete(name);
      },
    };

    setShellRegionsInert([region], true);
    expect(region.inert).toBe(true);
    expect(attrs.get("aria-hidden")).toBe("true");

    setShellRegionsInert([region], false);
    expect(region.inert).toBe(false);
    expect(attrs.has("aria-hidden")).toBe(false);
  });
});

describe("Breadcrumb", () => {
  it("renders nothing when hidden or empty", () => {
    expect(renderToStaticMarkup(<Breadcrumb hidden />)).toBe("");
    expect(renderToStaticMarkup(<Breadcrumb items={[]} />)).toBe("");
  });

  it("renders semantic <nav><ol> with non-link current page at the end", () => {
    const html = renderToStaticMarkup(
      <Breadcrumb
        items={[
          { label: "Trang chủ", href: "/" },
          { label: "Lịch năm 2026", href: "/lich-nam/2026" },
          { label: "Tháng 12/2026" },
        ]}
      />,
    );

    expect(html).toContain('<nav class="lv-breadcrumb" aria-label="Breadcrumb">');
    expect(html).toContain("<ol");
    expect(html).toContain('href="/">Trang chủ</a>');
    expect(html).toContain('href="/lich-nam/2026">Lịch năm 2026</a>');
    expect(html).toContain('<span aria-hidden="true">›</span>');
    expect(html).toContain(
      '<span class="lv-breadcrumb__current" aria-current="page">Tháng 12/2026</span>',
    );
  });
});

describe("SiteFooter", () => {
  it("renders 4 transparency links and dynamic verifiedSolarRange metadata", () => {
    const html = renderToStaticMarkup(
      <SiteFooter
        meta={{
          rulesVersion: "v2026.2",
          supportedSolarRange: { minSolarYear: 1901, maxSolarYear: 2100 },
          verifiedSolarRange: { minSolarYear: 1901, maxSolarYear: 2100 },
        }}
      />,
    );

    expect(html).toContain('aria-label="Liên kết thông tin và chính sách"');
    expect(html).toContain('href="/gioi-thieu">Giới thiệu</a>');
    expect(html).toContain('href="/gioi-thieu#nguon-du-lieu">Phương pháp &amp; nguồn</a>');
    expect(html).toContain('href="/chinh-sach">Chính sách</a>');
    expect(html).toContain('href="/gioi-thieu#lien-he">Báo lỗi dữ liệu</a>');
    expect(html).not.toContain('href="#"');
    expect(html).toContain("Phiên bản quy tắc: v2026.2");
    expect(html).toContain("Phạm vi: 1901–2100");
    expect(html).not.toContain("đang kiểm chứng");
  });

  it("marks supportedSolarRange as pending verification when verifiedSolarRange is null", () => {
    const html = renderToStaticMarkup(
      <SiteFooter
        meta={{
          rulesVersion: "v2026.1",
          supportedSolarRange: { minSolarYear: 1901, maxSolarYear: 2100 },
          verifiedSolarRange: null,
        }}
      />,
    );

    expect(html).toContain("Phiên bản quy tắc: v2026.1");
    expect(html).toContain("Phạm vi: 1901–2100 (đang kiểm chứng)");
  });
});

describe("AppShell", () => {
  it("renders skip link, header, main target, optional breadcrumb, and footer", () => {
    const html = renderToStaticMarkup(
      <AppShell
        activeNav="year"
        vnToday={{ year: 2026, month: 12, day: 18 }}
        breadcrumbs={[{ label: "Trang chủ", href: "/" }, { label: "Lịch năm 2026" }]}
      >
        <h1>Lịch năm 2026</h1>
      </AppShell>,
    );

    expect(html).toContain(
      '<a href="#main-content" class="lv-skip-link">Chuyển đến nội dung chính</a>',
    );
    expect(html).toContain(
      '<main id="main-content" tabindex="-1" class="lv-main"><h1>Lịch năm 2026</h1></main>',
    );
    expect(html).toContain('data-lv-shell-region="header"');
    expect(html).toContain('data-lv-shell-region="content"');
    expect(html).toContain('data-lv-shell-region="footer"');
    expect(html).toContain('aria-label="Breadcrumb"');
  });
});

describe("Design Tokens, Accessibility CSS & Static SVG Assets", () => {
  it("defines required spacing, color, focus, and touch tokens in tokens.css", () => {
    const tokensCss = fs.readFileSync(path.join(WEB_ROOT, "src/styles/tokens.css"), "utf8");

    expect(tokensCss).toContain("--lv-space-10: 2.5rem;");
    expect(tokensCss).toContain("--lv-space-16: 4rem;");
    expect(tokensCss).toContain("--lv-palette-cinnabar-600: #a52b33;");
    expect(tokensCss).toContain("--lv-palette-cream-50: #f8f5ef;");
    expect(tokensCss).toContain("--lv-palette-cobalt-600: #1268b3;");
    expect(tokensCss).toContain("--lv-color-focus-ring: var(--lv-palette-cobalt-600);");
    expect(tokensCss).toContain("--lv-touch-min: 2.75rem;");
    expect(tokensCss).toContain("color-scheme: light;");
  });

  it("enforces overflow-x: clip, focus-visible, >=44px targets, reduced-motion, and hidden motif <768px", () => {
    const globalsCss = fs.readFileSync(path.join(WEB_ROOT, "src/styles/globals.css"), "utf8");

    expect(globalsCss).toContain('@import "tailwindcss";');
    expect(globalsCss).toContain('@import "./tokens.css";');
    expect(globalsCss).toContain("overflow-x: clip;");
    expect(globalsCss).toContain(":focus-visible");
    expect(globalsCss).toContain("@media (prefers-reduced-motion: reduce)");
    expect(globalsCss).toMatch(/\.lv-motif\s*\{\s*display:\s*none;/);
    expect(globalsCss).toMatch(/@media \(min-width: 768px\)\s*\{\s*\.lv-motif\s*\{/);
  });

  it("provides self-contained brand & motif SVG files and configures self-hosted Be Vietnam Pro", () => {
    const logoSvg = fs.readFileSync(path.join(WEB_ROOT, "public/images/lv-logo-mark.svg"), "utf8");
    const cornerSvg = fs.readFileSync(
      path.join(WEB_ROOT, "public/images/lv-motif-corner.svg"),
      "utf8",
    );
    const dividerSvg = fs.readFileSync(
      path.join(WEB_ROOT, "public/images/lv-motif-divider.svg"),
      "utf8",
    );
    const appIconSvg = fs.readFileSync(path.join(WEB_ROOT, "src/app/icon.svg"), "utf8");
    const layoutTsx = fs.readFileSync(path.join(WEB_ROOT, "src/app/layout.tsx"), "utf8");

    expect(logoSvg).toContain('viewBox="0 0 32 32"');
    expect(logoSvg).toContain('aria-hidden="true"');
    expect(cornerSvg).toContain('aria-hidden="true"');
    expect(dividerSvg).toContain('aria-hidden="true"');
    expect(appIconSvg).toContain('viewBox="0 0 32 32"');

    expect(layoutTsx).toContain("Be_Vietnam_Pro");
    expect(layoutTsx).toContain('subsets: ["vietnamese", "latin"]');
    expect(layoutTsx).toContain('weight: ["400", "500", "600", "700"]');
    expect(layoutTsx).toContain('<html lang="vi"');
    expect(layoutTsx).not.toContain("fonts.googleapis.com");
  });
});
