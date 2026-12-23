import { expect, test, type Page, type TestInfo } from "@playwright/test";

interface VnTodayParts {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly monthStr: string;
  readonly dayStr: string;
  readonly iso: string;
  readonly ddMmYyyy: string;
}

const P1_TO_P3_PATHS = [
  "/xem-ngay-tot",
  "/van-khan",
  "/dem-nguoc",
  "/phong-tuc",
  "/cai-dat",
  "/dang-nhap",
] as const;

const FORBIDDEN_P1_P3_COPY = [
  "Việc nên làm",
  "Việc kiêng kỵ",
  "Văn khấn",
  "Xem ngày tốt",
  "Đăng nhập",
] as const;

function getExpectedVnToday(): VnTodayParts {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const iso = formatter.format(new Date());
  const parts = iso.split("-");
  const yStr = parts[0] ?? "2026";
  const mStr = parts[1] ?? "01";
  const dStr = parts[2] ?? "01";
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  return {
    year,
    month,
    day,
    monthStr: mStr,
    dayStr: dStr,
    iso,
    ddMmYyyy: `${dStr}/${mStr}/${yStr}`,
  };
}

function addDaysToIso(iso: string, deltaDays: number): string {
  const parts = iso.split("-").map(Number);
  const y = parts[0] ?? 2026;
  const m = parts[1] ?? 1;
  const d = parts[2] ?? 1;
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = String(dt.getUTCFullYear()).padStart(4, "0");
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function buildProjectContextOptions(testInfo: TestInfo) {
  const projectUse = testInfo.project.use;
  return {
    locale: "vi-VN",
    viewport: projectUse.viewport,
    isMobile: projectUse.isMobile,
    hasTouch: projectUse.hasTouch,
  };
}

function attachConsoleGuards(page: Page): {
  readonly consoleErrors: string[];
  readonly pageErrors: string[];
  readonly hydrationErrors: string[];
} {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const hydrationErrors: string[] = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      consoleErrors.push(text);
      if (/hydration|did not match|server rendered html/i.test(text)) {
        hydrationErrors.push(text);
      }
    }
  });

  page.on("pageerror", (err) => {
    const text = err.message;
    pageErrors.push(text);
    if (/hydration|did not match/i.test(text)) {
      hydrationErrors.push(text);
    }
  });

  return { consoleErrors, pageErrors, hydrationErrors };
}

test.describe("Q02 Navigation E2E Suite (TC-001..TC-007, TC-013, TC-017..TC-018)", () => {
  test("TC-001: Home (/) renders identical Vietnam civil date across browser timezones with 0 hydration/console errors", async ({
    browser,
  }, testInfo) => {
    const vnToday = getExpectedVnToday();
    const baseOptions = buildProjectContextOptions(testInfo);
    const timezones = ["Asia/Ho_Chi_Minh", "UTC", "America/Los_Angeles"] as const;

    for (const tz of timezones) {
      const context = await browser.newContext({
        ...baseOptions,
        timezoneId: tz,
      });
      const page = await context.newPage();
      const { consoleErrors, pageErrors, hydrationErrors } = attachConsoleGuards(page);

      try {
        const response = await page.goto("/", { waitUntil: "networkidle" });
        expect(response?.status(), `GET / status in TZ=${tz}`).toBe(200);

        await expect(page.locator("[data-lv-screen='SCR-01']")).toBeVisible();
        await expect(page.getByRole("heading", { level: 1 })).toContainText(vnToday.ddMmYyyy);
        await expect(page.locator("[data-lv-day-hero='home']")).toContainText(vnToday.ddMmYyyy);
        await expect(page.locator("[data-lv-day-hero='home']")).toContainText("Hôm nay");
        await expect(page.locator(".lv-home-tz-note")).toContainText("Asia/Ho_Chi_Minh (UTC+7)");

        const hasOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth,
        );
        expect(hasOverflow, `No horizontal overflow in TZ=${tz}`).toBe(false);

        expect(hydrationErrors, `Hydration errors in TZ=${tz}`).toEqual([]);
        expect(consoleErrors, `Console errors in TZ=${tz}`).toEqual([]);
        expect(pageErrors, `Uncaught page errors in TZ=${tz}`).toEqual([]);
      } finally {
        await context.close();
      }
    }
  });

  test("TC-002: Deep links (/lich-ngay/1985-01-21, 2007-02-17, 2033-12-22) render 200, canonical, lunar & FR-07 with 0 P1-P3 leakage", async ({
    page,
  }) => {
    const cases = [
      {
        path: "/lich-ngay/1985-01-21",
        ddMmYyyy: "21/01/1985",
        titlePart: "21/01/1985 (01/01 Âm lịch)",
        lunarText: "Ngày 01 tháng 01 năm 1985",
        isLeap: false,
      },
      {
        path: "/lich-ngay/2007-02-17",
        ddMmYyyy: "17/02/2007",
        titlePart: "17/02/2007 (01/01 Âm lịch)",
        lunarText: "Ngày 01 tháng 01 năm 2007",
        isLeap: false,
      },
      {
        path: "/lich-ngay/2033-12-22",
        ddMmYyyy: "22/12/2033",
        titlePart: "22/12/2033 (01/11 nhuận Âm lịch)",
        lunarText: "Ngày 01 tháng 11 nhuận năm 2033",
        isLeap: true,
      },
    ] as const;

    for (const item of cases) {
      const response = await page.goto(item.path);
      expect(response?.status(), `Status for ${item.path}`).toBe(200);

      await expect(page.locator("[data-lv-screen='SCR-02']")).toBeVisible();
      await expect(page).toHaveTitle(new RegExp(item.titlePart.replace(/[()]/g, "\\$&")));

      const canonicalHref = await page
        .locator('link[rel="canonical"]')
        .first()
        .getAttribute("href");
      expect(canonicalHref).toBeTruthy();
      expect(canonicalHref?.endsWith(item.path)).toBe(true);

      const h1 = page.getByRole("heading", { level: 1 });
      await expect(h1).toContainText(item.ddMmYyyy);

      const dayCard = page.locator(".lv-day-card");
      await expect(dayCard).toContainText(item.lunarText);

      if (item.isLeap) {
        await expect(dayCard.locator(".lv-leap-badge")).toContainText("Tháng nhuận");
      } else {
        await expect(dayCard.locator(".lv-leap-badge")).toHaveCount(0);
      }

      // FR-07 verified state checks (v2026.2)
      await expect(dayCard).toContainText("Can Chi năm");
      await expect(dayCard).toContainText("Tiết khí");

      const hourTable = page.locator(".lv-hour-table");
      await expect(hourTable).toBeVisible();
      await expect(hourTable.locator("tbody tr")).toHaveCount(13);
      await expect(hourTable).toContainText("00:00–01:00");
      await expect(hourTable).toContainText("23:00–24:00");

      const sourceNote = page.locator(".lv-source-note");
      await expect(sourceNote).toContainText("Phiên bản quy tắc:");
      await expect(sourceNote).toContainText(
        "Thông tin ngày tốt, giờ tốt dựa trên quan niệm văn hóa dân gian, chỉ mang tính tham khảo.",
      );
      await expect(sourceNote.locator(".lv-source-note__item").first()).toBeVisible();

      // NEG-SCOPE: zero P1-P3 advice / todo / prayer copy
      const bodyText = await page.locator("main").innerText();
      for (const forbidden of FORBIDDEN_P1_P3_COPY) {
        expect(bodyText, `Must not contain '${forbidden}' on ${item.path}`).not.toContain(
          forbidden,
        );
      }
      expect(bodyText).not.toContain("Tháng 13");
    }
  });

  test("TC-003: Invalid & out-of-range URLs return HTTP 404 SCR-07 without normalization, and boundary buttons disable correctly", async ({
    page,
  }) => {
    const invalidPaths = [
      { path: "/lich-ngay/2026-02-31", outOfRange: false },
      { path: "/lich-ngay/1900-02-29", outOfRange: false },
      { path: "/lich-ngay/2100-02-29", outOfRange: false },
      { path: "/lich-ngay/2026-2-5", outOfRange: false },
      { path: "/lich-thang/2026/13", outOfRange: false },
      { path: "/lich-ngay/1850-01-01", outOfRange: true },
      { path: "/lich-nam/2200", outOfRange: true },
    ] as const;

    for (const entry of invalidPaths) {
      const response = await page.goto(entry.path);
      expect(response?.status(), `Expected 404 for ${entry.path}`).toBe(404);
      expect(new URL(page.url()).pathname, `URL must remain ${entry.path}`).toBe(entry.path);

      const headers = response?.headers() ?? {};
      expect(headers["x-robots-tag"]).toContain("noindex");
      expect(headers["cache-control"]).toContain("no-store");

      await expect(page.locator("[data-lv-screen='SCR-07']")).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator("nav.lv-breadcrumb")).toHaveCount(0);

      if (entry.outOfRange) {
        await expect(page.locator("[data-lv-error-kind='out-of-range']")).toBeVisible();
      } else {
        await expect(page.locator("[data-lv-error-kind='invalid-date']")).toBeVisible();
      }

      if (entry.path === "/lich-ngay/2026-02-31") {
        const text = await page.locator("main").innerText();
        expect(text).not.toContain("03/03/2026");
        expect(text).not.toContain("2026-03-03");
      }
    }

    // Boundary 1901-01-01 (Prev disabled)
    const minRes = await page.goto("/lich-ngay/1901-01-01");
    expect(minRes?.status()).toBe(200);
    const minPrevBtn = page.locator("button[aria-label='Ngày trước']");
    await expect(minPrevBtn).toBeDisabled();
    await expect(minPrevBtn).toHaveAttribute("aria-disabled", "true");
    await expect(page.locator("a[aria-label='Ngày sau']")).toHaveAttribute(
      "href",
      "/lich-ngay/1901-01-02",
    );

    // Boundary 2100-12-31 (Next disabled)
    const maxRes = await page.goto("/lich-ngay/2100-12-31");
    expect(maxRes?.status()).toBe(200);
    const maxNextBtn = page.locator("button[aria-label='Ngày sau']");
    await expect(maxNextBtn).toBeDisabled();
    await expect(maxNextBtn).toHaveAttribute("aria-disabled", "true");
    await expect(page.locator("a[aria-label='Ngày trước']")).toHaveAttribute(
      "href",
      "/lich-ngay/2100-12-30",
    );
  });

  test("TC-004: Prev/Next day navigation handles leap day, non-leap Feb, year boundary, and Home DatePicker", async ({
    page,
  }) => {
    // 2024 leap year: 2024-02-28 -> 2024-02-29 -> 2024-03-01
    await page.goto("/lich-ngay/2024-02-28");
    await page.locator("a[aria-label='Ngày sau']").click();
    await expect(page).toHaveURL(/\/lich-ngay\/2024-02-29$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("29/02/2024");

    await page.locator("a[aria-label='Ngày sau']").click();
    await expect(page).toHaveURL(/\/lich-ngay\/2024-03-01$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("01/03/2024");

    // 2025 non-leap year: 2025-02-28 -> 2025-03-01
    await page.goto("/lich-ngay/2025-02-28");
    await page.locator("a[aria-label='Ngày sau']").click();
    await expect(page).toHaveURL(/\/lich-ngay\/2025-03-01$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("01/03/2025");

    // Year boundary: 2025-12-31 <-> 2026-01-01
    await page.goto("/lich-ngay/2025-12-31");
    await page.locator("a[aria-label='Ngày sau']").click();
    await expect(page).toHaveURL(/\/lich-ngay\/2026-01-01$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("01/01/2026");

    await page.locator("a[aria-label='Ngày trước']").click();
    await expect(page).toHaveURL(/\/lich-ngay\/2025-12-31$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("31/12/2025");

    // Selecting a date from Home (/)
    const vnToday = getExpectedVnToday();
    const tomorrowIso = addDaysToIso(vnToday.iso, 1);

    await page.goto("/");
    await page.locator(".lv-home-date-nav a[aria-label='Ngày sau']").click();
    await expect(page).toHaveURL(new RegExp(`/lich-ngay/${tomorrowIso}$`));

    // Pick a specific date via Home DatePicker
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator(".lv-home-date-nav .lv-date-nav__trigger").click();
    const dialog = page.getByRole("dialog", { name: "Chọn ngày dương lịch" });
    await expect(dialog).toBeVisible();
    await dialog.locator('input[name="day"]').fill("15");
    await dialog.locator('select[name="month"]').selectOption("8");
    await dialog.locator('input[name="year"]').fill("2026");
    await dialog.getByRole("button", { name: "Đi tới ngày" }).click();

    await expect(page).toHaveURL(/\/lich-ngay\/2026-08-15$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("15/08/2026");
  });

  test("TC-005: Month page (/lich-thang/{vnYear}/{vnMonth}) separates today vs selected states and updates DayDetailPanel & ?day=", async ({
    page,
  }) => {
    const vnToday = getExpectedVnToday();
    const monthPath = `/lich-thang/${vnToday.year}/${vnToday.monthStr}`;

    await page.goto(monthPath, { waitUntil: "networkidle" });
    await expect(page.locator("[data-lv-screen='SCR-03']")).toBeVisible();

    const todayCell = page.locator(`[data-lv-date="${vnToday.iso}"]`).first();
    await expect(todayCell).toHaveAttribute("data-lv-cell-state", "today-selected");
    await expect(todayCell.locator("..")).toHaveAttribute("aria-selected", "true");

    const detailPanel = page.locator("[data-lv-month-section='detail-panel']");
    await expect(detailPanel).toHaveAttribute("data-lv-selected-iso", vnToday.iso);
    await expect(detailPanel).toContainText("Hôm nay");

    // Pick another day in the same month
    const targetDay = vnToday.day === 15 ? 10 : 15;
    const targetDayStr = String(targetDay).padStart(2, "0");
    const targetIso = `${vnToday.year}-${vnToday.monthStr}-${targetDayStr}`;

    const targetCell = page.locator(`[data-lv-date="${targetIso}"]`).first();
    await targetCell.click();

    await expect(page).toHaveURL(new RegExp(`${monthPath}\\?day=${targetDayStr}$`));
    await expect(todayCell).toHaveAttribute("data-lv-cell-state", "today");
    await expect(todayCell.locator("..")).toHaveAttribute("aria-selected", "false");
    await expect(targetCell).toHaveAttribute("data-lv-cell-state", "selected");
    await expect(targetCell.locator("..")).toHaveAttribute("aria-selected", "true");

    await expect(detailPanel).toHaveAttribute("data-lv-selected-iso", targetIso);
    await expect(detailPanel.getByRole("link", { name: "Xem chi tiết ngày" })).toHaveAttribute(
      "href",
      `/lich-ngay/${targetIso}`,
    );
  });

  test("TC-006: Month grid 7 columns (T2-CN), month change resets selectedDay=1, adjacent cells, boundary months, leap month 12/2033, and ?day=31 banner", async ({
    page,
  }) => {
    await page.goto("/lich-thang/2026/05?day=15", { waitUntil: "networkidle" });

    const columnHeaders = page.locator("[role='grid'] [role='columnheader']");
    await expect(columnHeaders).toHaveCount(7);
    await expect(columnHeaders).toHaveText(["T2", "T3", "T4", "T5", "T6", "T7", "CN"]);
    await expect(page.locator("[role='grid'] [role='gridcell']")).toHaveCount(42);

    // Next month resets selectedDay to 1
    await page.locator(".lv-month-page__nav a[aria-label='Tháng sau']").click();
    await expect(page).toHaveURL(/\/lich-thang\/2026\/06$/);
    await expect(page.locator("[data-lv-month-section='detail-panel']")).toHaveAttribute(
      "data-lv-selected-iso",
      "2026-06-01",
    );

    // Click an adjacent outside-month cell (2026-07-01 in 2026/06 grid)
    const adjCell = page
      .locator("[data-lv-cell-state='outside-month'][data-lv-date='2026-07-01']")
      .first();
    await expect(adjCell).toBeVisible();
    await adjCell.click();
    await expect(page).toHaveURL(/\/lich-thang\/2026\/07\?day=01$/);
    await expect(page.locator("[data-lv-month-section='detail-panel']")).toHaveAttribute(
      "data-lv-selected-iso",
      "2026-07-01",
    );

    // Lower boundary 1901/01: Prev disabled & outside Dec 1900 cells boundary-disabled
    await page.goto("/lich-thang/1901/01");
    await expect(
      page.locator(".lv-month-page__nav button[aria-label='Tháng trước']"),
    ).toBeDisabled();
    const minBoundaryCells = page.locator("[data-lv-cell-state='boundary-disabled']");
    expect(await minBoundaryCells.count()).toBeGreaterThan(0);
    await expect(minBoundaryCells.first()).toHaveAttribute("aria-disabled", "true");

    // Upper boundary 2100/12: Next disabled & outside Jan 2101 cells boundary-disabled
    await page.goto("/lich-thang/2100/12");
    await expect(page.locator(".lv-month-page__nav button[aria-label='Tháng sau']")).toBeDisabled();
    const maxBoundaryCells = page.locator("[data-lv-cell-state='boundary-disabled']");
    expect(await maxBoundaryCells.count()).toBeGreaterThan(0);
    await expect(maxBoundaryCells.first()).toHaveAttribute("aria-disabled", "true");

    // Leap lunar month 12/2033 (2033-12-22 = 1/11 nhuận)
    await page.goto("/lich-thang/2033/12", { waitUntil: "networkidle" });
    const leapStartCell = page.locator("[data-lv-date='2033-12-22']").first();
    await expect(leapStartCell).toContainText("1/11 N");
    await expect(leapStartCell.locator(".lv-cell__leap-pill")).toContainText("Nhuận");
    await leapStartCell.click();
    await expect(page).toHaveURL(/\/lich-thang\/2033\/12\?day=22$/);
    const leapDetailPanel = page.locator("[data-lv-month-section='detail-panel']");
    await expect(leapDetailPanel.locator(".lv-leap-badge").first()).toContainText("Tháng nhuận");
    await expect(leapDetailPanel).toContainText("nhuận");

    // ?day=31 on April (30-day month) returns 200 OK with warning banner and defaults to 01
    const invalidDayQueryRes = await page.goto("/lich-thang/2026/04?day=31");
    expect(invalidDayQueryRes?.status()).toBe(200);
    await expect(page.locator("[data-lv-month-banner='invalid-day-query']")).toBeVisible();
    await expect(page.locator("[data-lv-month-section='detail-panel']")).toHaveAttribute(
      "data-lv-selected-iso",
      "2026-04-01",
    );
  });

  test("TC-007: Year view (/lich-nam/2024, 2026, 2100) shows 12 months, Feb 29 rules, month links, boundary disabled & redirects", async ({
    page,
    request,
  }) => {
    const vnToday = getExpectedVnToday();

    // 2024 leap year
    await page.goto("/lich-nam/2024");
    await expect(page.locator("[data-lv-screen='SCR-04']")).toBeVisible();
    await expect(page.locator("[data-lv-year-leap='true']")).toContainText("366 ngày");
    await expect(page.locator(".lv-mini-month")).toHaveCount(12);
    const feb2024 = page.locator("[data-lv-mini-month='2024-02']");
    await expect(feb2024).toContainText("29");

    // 2026 common year
    await page.goto("/lich-nam/2026");
    await expect(page.locator("[data-lv-year-leap='false']")).toContainText("365 ngày");
    await expect(page.locator(".lv-mini-month")).toHaveCount(12);
    const feb2026 = page.locator("[data-lv-mini-month='2026-02']");
    await expect(
      feb2026.locator(".lv-mini-month__day:not(.lv-mini-month__day--empty)"),
    ).toHaveCount(28);

    // Click month heading link -> /lich-thang/2026/05
    await page.locator("[data-lv-mini-month='2026-05'] a.lv-mini-month__link").click();
    await expect(page).toHaveURL(/\/lich-thang\/2026\/05$/);

    // Boundary 1901 & 2100 (century non-leap year)
    await page.goto("/lich-nam/1901");
    await expect(page.locator(".lv-year-page__nav button[aria-label='Năm trước']")).toBeDisabled();

    await page.goto("/lich-nam/2100");
    await expect(page.locator(".lv-year-page__nav button[aria-label='Năm sau']")).toBeDisabled();
    const feb2100 = page.locator("[data-lv-mini-month='2100-02']");
    await expect(
      feb2100.locator(".lv-mini-month__day:not(.lv-mini-month__day--empty)"),
    ).toHaveCount(28);

    // Redirect checks: /lich-nam -> 307, /lich-nam/2026/ -> 308
    const yearIdxRes = await request.get("/lich-nam", { maxRedirects: 0 });
    expect(yearIdxRes.status()).toBe(307);
    expect(yearIdxRes.headers()["location"]).toBe(`/lich-nam/${vnToday.year}`);

    const trailingRes = await request.get("/lich-nam/2026/", { maxRedirects: 0 });
    expect(trailingRes.status()).toBe(308);
    expect(trailingRes.headers()["location"]).toBe("/lich-nam/2026");
  });

  test("TC-013: Full browser Back/Forward/Reload history and Header/Footer link integrity (0 href='#', 0 P1-P3)", async ({
    page,
    request,
  }) => {
    // 1. Multi-page history journey
    await page.goto("/");
    await page.goto("/lich-thang/2026/12", { waitUntil: "networkidle" });
    await page.locator("[data-lv-date='2026-12-18']").first().click();
    await expect(page).toHaveURL(/\/lich-thang\/2026\/12\?day=18$/);

    await page
      .locator("[data-lv-month-section='detail-panel']")
      .getByRole("link", { name: "Xem chi tiết ngày" })
      .click();
    await expect(page).toHaveURL(/\/lich-ngay\/2026-12-18$/);

    await page.goto("/lich-nam/2026");
    await page.goto("/ngay-le/2026");
    await page.goto("/gioi-thieu");
    await page.goto("/chinh-sach");
    await expect(page.locator("[data-lv-article='policy']")).toBeVisible();

    // Go back step by step
    await page.goBack();
    await expect(page).toHaveURL(/\/gioi-thieu$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/ngay-le\/2026$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/lich-nam\/2026$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/lich-ngay\/2026-12-18$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/lich-thang\/2026\/12\?day=18$/);
    await expect(page.locator("[data-lv-month-section='detail-panel']")).toHaveAttribute(
      "data-lv-selected-iso",
      "2026-12-18",
    );

    // Reload on month ?day=18 restores state
    await page.reload();
    await expect(page).toHaveURL(/\/lich-thang\/2026\/12\?day=18$/);
    await expect(page.locator("[data-lv-month-section='detail-panel']")).toHaveAttribute(
      "data-lv-selected-iso",
      "2026-12-18",
    );

    // Go forward & reload on fixed day route
    await page.goForward();
    await expect(page).toHaveURL(/\/lich-ngay\/2026-12-18$/);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("18/12/2026");

    // 2. Verify all Header, Drawer (on mobile/tablet), and Footer links
    await page.goto("/");
    const collectedHrefs = new Set<string>();

    const collectLinks = async (selector: string) => {
      const hrefs = await page
        .locator(selector)
        .evaluateAll((els) => els.map((el) => el.getAttribute("href") ?? ""));
      for (const href of hrefs) {
        expect(href, `Link in ${selector} must not be empty or '#'`).not.toBe("");
        expect(href, `Link in ${selector} must not be '#'`).not.toBe("#");
        for (const p1Path of P1_TO_P3_PATHS) {
          expect(href, `Link must not point to P1-P3 route ${p1Path}`).not.toContain(p1Path);
        }
        collectedHrefs.add(href);
      }
    };

    await collectLinks("header a");
    await collectLinks("footer a");

    const mobileTrigger = page.locator("#lv-mobile-menu-trigger");
    if (await mobileTrigger.isVisible()) {
      await mobileTrigger.click();
      await expect(page.locator("#lv-mobile-drawer")).toBeVisible();
      await collectLinks("#lv-mobile-drawer a");
      await page.locator("#lv-drawer-close").click();
      await expect(page.locator("#lv-mobile-drawer")).toBeHidden();
    }

    const testedPaths = new Set<string>();
    for (const rawHref of collectedHrefs) {
      const cleanPath = rawHref.split("#")[0] || "/";
      if (testedPaths.has(cleanPath)) {
        continue;
      }
      testedPaths.add(cleanPath);
      const res = await request.get(cleanPath);
      expect(res.status(), `Header/Footer link ${cleanPath} must resolve to 200`).toBe(200);
    }
  });

  test("TC-017: Non-JS SSR renders complete core calendar HTML (200 OK) without JavaScript", async ({
    browser,
  }, testInfo) => {
    const vnToday = getExpectedVnToday();
    const baseOptions = buildProjectContextOptions(testInfo);
    const noJsContext = await browser.newContext({
      ...baseOptions,
      timezoneId: "Asia/Ho_Chi_Minh",
      javaScriptEnabled: false,
    });
    const page = await noJsContext.newPage();

    try {
      const routes = [
        { path: "/", expectedText: vnToday.ddMmYyyy },
        { path: "/lich-ngay/2007-02-17", expectedText: "Ngày 01 tháng 01 năm 2007" },
        { path: "/lich-thang/2026/12", expectedText: "Lịch tháng 12 năm 2026" },
        { path: "/lich-nam/2026", expectedText: "Lịch năm 2026" },
        { path: "/ngay-le/2026", expectedText: "Ngày lễ & Sự kiện năm 2026" },
        { path: "/doi-ngay-am-duong", expectedText: "Đổi ngày âm dương" },
        { path: "/gioi-thieu", expectedText: "Phương pháp tính lịch" },
      ] as const;

      for (const route of routes) {
        const res = await page.goto(route.path);
        expect(res?.status(), `No-JS status for ${route.path}`).toBe(200);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expect(page.locator("main")).toContainText(route.expectedText);
      }

      // Verify Month page in No-JS has 42 grid cells and anchor links
      await page.goto("/lich-thang/2026/12");
      await expect(page.locator("[role='grid'] [role='gridcell']")).toHaveCount(42);
      await expect(page.locator("a[href='/lich-thang/2026/12?day=25']")).toBeVisible();

      // Verify Year page in No-JS has 12 mini-month cards
      await page.goto("/lich-nam/2026");
      await expect(page.locator(".lv-mini-month")).toHaveCount(12);
    } finally {
      await noJsContext.close();
    }
  });

  test("TC-018: Deep links, query normalization, and 307/308 redirects behave strictly per S12", async ({
    page,
    request,
  }) => {
    const vnToday = getExpectedVnToday();

    // /?day=... keeps canonical / and renders today VN
    const homeQueryRes = await page.goto("/?day=2026-12-25");
    expect(homeQueryRes?.status()).toBe(200);
    const homeCanonical = await page.locator('link[rel="canonical"]').first().getAttribute("href");
    expect(homeCanonical).toBeTruthy();
    expect(new URL(homeCanonical!).pathname).toBe("/");
    expect(homeCanonical).not.toContain("?day=");
    await expect(page.locator("[data-lv-day-hero='home']")).toContainText(vnToday.ddMmYyyy);

    // /lich-thang/2026/12?day=25 pre-selects day 25, canonical strips ?day, robots has noindex
    const monthDeepRes = await page.goto("/lich-thang/2026/12?day=25");
    expect(monthDeepRes?.status()).toBe(200);
    await expect(page.locator("[data-lv-month-section='detail-panel']")).toHaveAttribute(
      "data-lv-selected-iso",
      "2026-12-25",
    );
    const monthCanonical = await page.locator('link[rel="canonical"]').first().getAttribute("href");
    expect(monthCanonical?.endsWith("/lich-thang/2026/12")).toBe(true);
    const monthRobots = await page.locator('meta[name="robots"]').first().getAttribute("content");
    expect(monthRobots).toContain("noindex");

    // 307 shortcut redirects
    const redirect307Cases = [
      { path: "/lich-ngay", expectedLocation: "/" },
      { path: "/ngay-le", expectedLocation: `/ngay-le/${vnToday.year}` },
      { path: "/lich-thang", expectedLocation: `/lich-thang/${vnToday.year}/${vnToday.monthStr}` },
    ] as const;

    for (const item of redirect307Cases) {
      const res = await request.get(item.path, { maxRedirects: 0 });
      expect(res.status(), `Expected 307 for ${item.path}`).toBe(307);
      expect(res.headers()["location"]).toBe(item.expectedLocation);
    }

    // 308 permanent canonicalization redirects
    const redirect308Cases = [
      { path: "/lich-thang/2026/2", expectedLocation: "/lich-thang/2026/02" },
      { path: "/lich-thang/2026/2?day=5", expectedLocation: "/lich-thang/2026/02?day=05" },
      { path: "/lich-thang/2026/2?day=31", expectedLocation: "/lich-thang/2026/02" },
      { path: "/lich-nam/2026/", expectedLocation: "/lich-nam/2026" },
    ] as const;

    for (const item of redirect308Cases) {
      const res = await request.get(item.path, { maxRedirects: 0 });
      expect(res.status(), `Expected 308 for ${item.path}`).toBe(308);
      expect(res.headers()["location"]).toBe(item.expectedLocation);
    }

    // Fragment deep link /gioi-thieu#van-hoa
    const anchorRes = await page.goto("/gioi-thieu#van-hoa");
    expect(anchorRes?.status()).toBe(200);
    await expect(page.locator("#van-hoa")).toBeVisible();
  });
});
