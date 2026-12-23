import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

const WCAG_22_AA_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] as const;

interface AxeViolationSummary {
  readonly id: string;
  readonly impact: string | null | undefined;
  readonly description: string;
  readonly helpUrl: string;
  readonly nodes: readonly {
    readonly target: readonly string[];
    readonly failureSummary: string | undefined;
  }[];
}

function getViewportWidth(testInfo: TestInfo): number {
  return testInfo.project.use.viewport?.width ?? 1440;
}

function attachConsoleAndHydrationGuards(page: Page): {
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
    pageErrors.push(err.message);
    if (/hydration|did not match/i.test(err.message)) {
      hydrationErrors.push(err.message);
    }
  });

  return { consoleErrors, pageErrors, hydrationErrors };
}

function isExpectedHttpStatusConsoleNoise(err: string): boolean {
  return /Failed to load resource: the server responded with a status of (404|422)/.test(err);
}

async function runAxeWcag22Scan(page: Page, contextLabel: string): Promise<AxeViolationSummary[]> {
  const results = await new AxeBuilder({ page })
    .withTags([...WCAG_22_AA_TAGS])
    // Exclude Next.js dev-only overlay custom element if running against `next dev`
    .exclude("nextjs-portal")
    .analyze();

  const summaries: AxeViolationSummary[] = results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    description: v.description,
    helpUrl: v.helpUrl,
    nodes: v.nodes.slice(0, 5).map((n) => ({
      target: n.target.map(String),
      failureSummary: n.failureSummary,
    })),
  }));

  const blocking = summaries.filter((v) => v.impact === "critical" || v.impact === "serious");
  const moderateOrMinor = summaries.filter(
    (v) => v.impact !== "critical" && v.impact !== "serious",
  );

  if (moderateOrMinor.length > 0) {
    console.warn(
      `[AXE MODERATE/MINOR] ${contextLabel}: ${JSON.stringify(moderateOrMinor, null, 2)}`,
    );
  }

  expect(
    blocking,
    `Critical/Serious WCAG 2.2 AA violations on ${contextLabel}:\n${JSON.stringify(blocking, null, 2)}`,
  ).toEqual([]);

  // Also enforce 0 moderate/minor violations so quality stays pristine
  expect(
    moderateOrMinor,
    `Moderate/Minor WCAG 2.2 AA violations on ${contextLabel}:\n${JSON.stringify(moderateOrMinor, null, 2)}`,
  ).toEqual([]);

  return summaries;
}

async function assertSemanticLandmarksAndHeadings(page: Page, contextLabel: string): Promise<void> {
  const report = await page.evaluate(() => {
    const h1s = Array.from(document.querySelectorAll("h1"));
    const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, h6"))
      .filter((el) => {
        const style = window.getComputedStyle(el);
        return style.display !== "none" && style.visibility !== "hidden";
      })
      .map((el) => ({
        tag: el.tagName.toLowerCase(),
        level: Number(el.tagName.slice(1)),
        text: (el.textContent ?? "").trim().slice(0, 80),
      }));

    const skippedLevels: Array<{
      readonly from: number;
      readonly to: number;
      readonly text: string;
    }> = [];
    for (let i = 1; i < headings.length; i += 1) {
      const prev = headings[i - 1]!;
      const curr = headings[i]!;
      if (curr.level > prev.level + 1) {
        skippedLevels.push({ from: prev.level, to: curr.level, text: curr.text });
      }
    }

    const bannerCount = Array.from(document.querySelectorAll("header")).filter(
      (el) => !el.closest("main, section, article, aside, nav"),
    ).length;
    const mainEl = document.querySelector("main#main-content");
    const mainCount = document.querySelectorAll("main").length;
    const contentinfoCount = Array.from(document.querySelectorAll("footer")).filter(
      (el) => !el.closest("main, section, article, aside, nav"),
    ).length;

    const visibleNavs = Array.from(document.querySelectorAll("nav")).filter((nav) => {
      const style = window.getComputedStyle(nav);
      return style.display !== "none" && style.visibility !== "hidden";
    });
    const navLabels = visibleNavs.map((nav) => ({
      ariaLabel: (nav.getAttribute("aria-label") ?? "").trim(),
      ariaLabelledBy: (nav.getAttribute("aria-labelledby") ?? "").trim(),
    }));
    const unlabeledNavs = navLabels.filter((n) => !n.ariaLabel && !n.ariaLabelledBy);
    const labelList = navLabels.map((n) => n.ariaLabel || n.ariaLabelledBy);
    const duplicateNavLabels = labelList.filter((l, idx) => l && labelList.indexOf(l) !== idx);

    return {
      h1Count: h1s.length,
      h1Texts: h1s.map((h) => (h.textContent ?? "").trim()),
      headings,
      skippedLevels,
      bannerCount,
      hasMainWithId: Boolean(mainEl),
      mainCount,
      contentinfoCount,
      unlabeledNavs,
      duplicateNavLabels,
    };
  });

  expect(
    report.h1Count,
    `Expected exactly 1 <h1> on ${contextLabel}: ${JSON.stringify(report.h1Texts)}`,
  ).toBe(1);
  expect(
    report.skippedLevels,
    `Heading hierarchy skipped levels on ${contextLabel}: ${JSON.stringify(report.skippedLevels)} | headings=${JSON.stringify(report.headings)}`,
  ).toEqual([]);
  expect(report.bannerCount, `Expected exactly 1 banner <header> on ${contextLabel}`).toBe(1);
  expect(report.mainCount, `Expected exactly 1 <main> on ${contextLabel}`).toBe(1);
  expect(report.hasMainWithId, `Expected <main id="main-content"> on ${contextLabel}`).toBe(true);
  expect(
    report.contentinfoCount,
    `Expected exactly 1 contentinfo <footer> on ${contextLabel}`,
  ).toBe(1);
  expect(
    report.unlabeledNavs,
    `Every visible <nav> must have aria-label/aria-labelledby on ${contextLabel}`,
  ).toEqual([]);
  expect(
    report.duplicateNavLabels,
    `Duplicate visible <nav> labels on ${contextLabel}: ${JSON.stringify(report.duplicateNavLabels)}`,
  ).toEqual([]);
}

async function assertActiveElementFocusVisible(page: Page, contextLabel: string): Promise<void> {
  const focusInfo = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el) {
      return null;
    }
    const style = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return {
      tag: el.tagName.toLowerCase(),
      id: el.id,
      className: el.className,
      matchesFocusVisible: el.matches(":focus-visible"),
      outlineStyle: style.outlineStyle,
      outlineWidth: parseFloat(style.outlineWidth) || 0,
      outlineColor: style.outlineColor,
      boxShadow: style.boxShadow,
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    };
  });

  expect(focusInfo, `No activeElement found at ${contextLabel}`).not.toBeNull();
  const hasVisibleOutline = focusInfo!.outlineStyle !== "none" && focusInfo!.outlineWidth >= 2;
  const hasVisibleBoxShadow = focusInfo!.boxShadow !== "none" && focusInfo!.boxShadow.length > 0;
  expect(
    hasVisibleOutline || hasVisibleBoxShadow,
    `Expected visible focus indicator at ${contextLabel}, got: ${JSON.stringify(focusInfo)}`,
  ).toBe(true);
}

test.describe("Q06 — Accessibility QA (WCAG 2.2 AA, TC-014, TC-015, TC-016, TC-022)", () => {
  test("AXE-01: WCAG 2.2 AA scan + Semantic Landmarks on SCR-01 (/), SCR-02 (Tết & Nhuận), SCR-03 (6 tuần & Nhuận), SCR-04 (Năm)", async ({
    page,
  }, testInfo) => {
    const project = testInfo.project.name;
    const guards = attachConsoleAndHydrationGuards(page);

    const routes = [
      { path: "/", label: `SCR-01 Home (${project})` },
      { path: "/lich-ngay/2026-02-17", label: `SCR-02 Day Tet (${project})` },
      { path: "/lich-ngay/2033-12-22", label: `SCR-02 Day Leap Month (${project})` },
      { path: "/lich-thang/2026/03", label: `SCR-03 Month 6-week (${project})` },
      { path: "/lich-thang/2033/12?day=22", label: `SCR-03 Month Leap (${project})` },
      { path: "/lich-nam/2026", label: `SCR-04 Year 2026 (${project})` },
    ];

    for (const route of routes) {
      const res = await page.goto(route.path, { waitUntil: "networkidle" });
      expect(res?.status(), `Expected 200 on ${route.path}`).toBe(200);
      await runAxeWcag22Scan(page, route.label);
      await assertSemanticLandmarksAndHeadings(page, route.label);
    }

    expect(guards.hydrationErrors).toEqual([]);
    expect(guards.consoleErrors).toEqual([]);
    expect(guards.pageErrors).toEqual([]);
  });

  test("AXE-02: WCAG 2.2 AA scan + Semantic Landmarks on SCR-05 (default, leap result, 422 error), SCR-06 (2026, 2030, empty), SCR-07 (about, policy, 404, out-of-range)", async ({
    page,
  }, testInfo) => {
    const project = testInfo.project.name;
    const guards = attachConsoleAndHydrationGuards(page);

    // SCR-05 default
    const resConv = await page.goto("/doi-ngay-am-duong", { waitUntil: "networkidle" });
    expect(resConv?.status()).toBe(200);
    await runAxeWcag22Scan(page, `SCR-05 Default (${project})`);
    await assertSemanticLandmarksAndHeadings(page, `SCR-05 Default (${project})`);

    // SCR-05 valid leap month result (01/11/2033 nhuận -> 22/12/2033)
    await page.getByRole("tab", { name: "Âm → Dương" }).click();
    await page.locator('input[name="year"]').fill("2033");
    await expect(page.locator('select[name="month"]')).toContainText("Tháng 11");
    await page.locator('select[name="month"]').selectOption("11");
    await page.locator('input[name="day"]').fill("1");
    const leapRadio = page.locator('input[type="radio"][value="leap"]');
    await expect(leapRadio).toBeEnabled();
    await leapRadio.check();
    await page.locator('button[type="submit"]').click();
    await expect(page.locator("[data-lv-converter-result='success']")).toBeVisible();
    await expect(page.locator(".lv-converter-result__primary-date")).toContainText("22/12/2033");
    await runAxeWcag22Scan(page, `SCR-05 Leap Result (${project})`);

    // SCR-05 422 error state (2026-02-31)
    await page.getByRole("tab", { name: "Dương → Âm" }).click();
    await page.locator('input[name="day"]').fill("31");
    await page.locator('select[name="month"]').selectOption("2");
    await page.locator('input[name="year"]').fill("2026");
    await page.locator('button[type="submit"]').click();
    await expect(page.locator("[data-lv-converter-state='validation-error']")).toBeVisible();
    await runAxeWcag22Scan(page, `SCR-05 422 Validation Error (${project})`);

    // SCR-06 2026 with includeMonthly=1
    const resHol2026 = await page.goto("/ngay-le/2026?includeMonthly=1", {
      waitUntil: "networkidle",
    });
    expect(resHol2026?.status()).toBe(200);
    await runAxeWcag22Scan(page, `SCR-06 Holidays 2026 includeMonthly=1 (${project})`);
    await assertSemanticLandmarksAndHeadings(page, `SCR-06 Holidays 2026 (${project})`);

    // SCR-06 2030 (missing official overrides banner)
    const resHol2030 = await page.goto("/ngay-le/2030", { waitUntil: "networkidle" });
    expect(resHol2030?.status()).toBe(200);
    await expect(page.locator("[data-lv-holidays-banner='no-official-overrides']")).toBeVisible();
    await runAxeWcag22Scan(page, `SCR-06 Holidays 2030 No Overrides (${project})`);
    await assertSemanticLandmarksAndHeadings(page, `SCR-06 Holidays 2030 (${project})`);

    // SCR-06 Empty state via mocked empty occurrences response
    let mockOnce = true;
    await page.route("**/api/v1/calendar/holidays/2030*", async (route) => {
      if (mockOnce) {
        mockOnce = false;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            data: { year: 2030, occurrences: [], hasOfficialOverridesForYear: false },
            meta: {
              rulesVersion: "v2026.2",
              engineVersion: "1.0.0",
              timezone: "Asia/Ho_Chi_Minh",
              supportedRange: { minSolarYear: 1901, maxSolarYear: 2100 },
              verifiedRange: { minSolarYear: 1901, maxSolarYear: 2100 },
              requestId: "req-q06-empty",
            },
          }),
        });
        return;
      }
      await route.fallback();
    });
    await page.locator("[data-lv-holidays-toggle='include-monthly']").check();
    await expect(page.locator("[data-lv-holidays-state='empty']")).toBeVisible();
    await runAxeWcag22Scan(page, `SCR-06 Holidays Empty State (${project})`);
    await page.unroute("**/api/v1/calendar/holidays/2030*");

    // SCR-07 /gioi-thieu, /chinh-sach, 404 invalid date, 404 out-of-range
    const supportRoutes = [
      { path: "/gioi-thieu", status: 200, label: `SCR-07 About (${project})` },
      { path: "/chinh-sach", status: 200, label: `SCR-07 Policy (${project})` },
      { path: "/lich-ngay/2026-02-31", status: 404, label: `SCR-07 404 Invalid Date (${project})` },
      {
        path: "/lich-ngay/1850-01-01",
        status: 404,
        label: `SCR-07 404 Out-of-Range (${project})`,
      },
    ];

    for (const route of supportRoutes) {
      const res = await page.goto(route.path, { waitUntil: "networkidle" });
      expect(res?.status(), `Expected ${route.status} on ${route.path}`).toBe(route.status);
      await runAxeWcag22Scan(page, route.label);
      await assertSemanticLandmarksAndHeadings(page, route.label);
    }

    expect(guards.hydrationErrors).toEqual([]);
    expect(guards.consoleErrors.filter((e) => !isExpectedHttpStatusConsoleNoise(e))).toEqual([]);
    expect(guards.pageErrors).toEqual([]);
  });

  test("AXE-03 + TC-014 (Overlays): Mobile Drawer & DatePicker popover WCAG 2.2 AA scan, keyboard open, focus trap, inert & focus restore", async ({
    page,
  }, testInfo) => {
    const vw = getViewportWidth(testInfo);
    const project = testInfo.project.name;
    const guards = attachConsoleAndHydrationGuards(page);

    await page.goto("/lich-ngay/2026-02-17", { waitUntil: "networkidle" });

    // 1. DatePicker popover keyboard open, axe scan, Escape close + focus restore
    const pickerTrigger = page.locator(".lv-date-nav__trigger").first();
    await pickerTrigger.focus();
    await assertActiveElementFocusVisible(page, `DatePicker Trigger (${project})`);
    await page.keyboard.press("Enter");

    const pickerDialog = page.locator(".lv-date-picker__popover");
    await expect(pickerDialog).toBeVisible();
    await expect(pickerTrigger).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator('.lv-date-picker__popover input[name="day"]')).toBeFocused();

    await runAxeWcag22Scan(page, `DatePicker Popover Open (${project})`);

    await page.keyboard.press("Escape");
    await expect(pickerDialog).toHaveCount(0);
    await expect(pickerTrigger).toBeFocused();
    await expect(pickerTrigger).toHaveAttribute("aria-expanded", "false");

    // 2. Mobile Drawer (< 1024px): keyboard open, focus trap, background inert/aria-hidden, axe scan, Escape restore
    if (vw < 1024) {
      const menuTrigger = page.locator("#lv-mobile-menu-trigger");
      await menuTrigger.focus();
      await assertActiveElementFocusVisible(page, `Mobile Menu Trigger (${project})`);
      await page.keyboard.press("Enter");

      const drawer = page.locator("#lv-mobile-drawer");
      await expect(drawer).toBeVisible();
      await expect(menuTrigger).toHaveAttribute("aria-expanded", "true");
      await expect(page.locator("#lv-drawer-close")).toBeFocused();

      // Verify background regions are inert & aria-hidden="true"
      const bgStates = await page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLElement>("[data-lv-shell-region]")).map((el) => ({
          region: el.getAttribute("data-lv-shell-region"),
          inert: el.inert,
          ariaHidden: el.getAttribute("aria-hidden"),
        })),
      );
      expect(bgStates.length).toBeGreaterThanOrEqual(3);
      for (const region of bgStates) {
        expect(region.inert, `Region ${region.region} must be inert while drawer open`).toBe(true);
        expect(
          region.ariaHidden,
          `Region ${region.region} must have aria-hidden="true" while drawer open`,
        ).toBe("true");
      }

      // Axe scan with drawer open
      await runAxeWcag22Scan(page, `SCR-00 Mobile Drawer Open (${project})`);

      // Focus trap: Shift+Tab from first element wraps to last link in drawer
      const drawerLinks = drawer.locator("a[href]");
      const linkCount = await drawerLinks.count();
      expect(linkCount).toBe(7); // 5 MVP + 2 support
      const lastLink = drawerLinks.last();

      await page.keyboard.press("Shift+Tab");
      await expect(lastLink).toBeFocused();

      // Tab from last link wraps back to close button
      await page.keyboard.press("Tab");
      await expect(page.locator("#lv-drawer-close")).toBeFocused();

      // Escape closes drawer, restores focus to trigger, and clears inert
      await page.keyboard.press("Escape");
      await expect(drawer).toHaveCount(0);
      await expect(menuTrigger).toBeFocused();
      await expect(menuTrigger).toHaveAttribute("aria-expanded", "false");

      const bgStatesAfter = await page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLElement>("[data-lv-shell-region]")).map((el) => ({
          inert: el.inert,
          ariaHidden: el.getAttribute("aria-hidden"),
        })),
      );
      for (const region of bgStatesAfter) {
        expect(region.inert).toBe(false);
        expect(region.ariaHidden).toBeNull();
      }
    }

    expect(guards.hydrationErrors).toEqual([]);
    expect(guards.consoleErrors).toEqual([]);
    expect(guards.pageErrors).toEqual([]);
  });

  test("TC-014: Keyboard-Only Walkthrough — Skip Link, Focus Visible, SCR-03 Roving Tabindex, SCR-04 12 Tab Stops, SCR-05 Arrow Tabs & 422 Auto-Focus", async ({
    page,
  }, testInfo) => {
    const project = testInfo.project.name;
    const guards = attachConsoleAndHydrationGuards(page);

    // 1. Skip link on Home (/)
    await page.goto("/", { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    const skipLink = page.locator(".lv-skip-link");
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toHaveText("Chuyển đến nội dung chính");
    await assertActiveElementFocusVisible(page, `Skip Link (${project})`);

    const skipRect = await skipLink.boundingBox();
    expect(skipRect).not.toBeNull();
    expect(skipRect!.x).toBeGreaterThanOrEqual(0);
    expect(skipRect!.y).toBeGreaterThanOrEqual(0);
    expect(skipRect!.height).toBeGreaterThanOrEqual(44);

    await page.keyboard.press("Enter");
    await expect(page.locator("main#main-content")).toBeFocused();

    // 2. SCR-03 Month Grid Roving Tabindex & focus preservation on Enter/Space
    await page.goto("/lich-thang/2026/03?day=15", { waitUntil: "networkidle" });
    const grid = page.locator('[data-lv-month-grid="2026-03"] [role="grid"]');
    await expect(grid).toBeVisible();

    const tabZeroCount = await grid.locator('[tabindex="0"]').count();
    expect(tabZeroCount, "MonthGrid must have strictly 1 cell with tabindex=0").toBe(1);

    const day15Cell = grid.locator('[data-lv-date="2026-03-15"]');
    await expect(day15Cell).toHaveAttribute("tabindex", "0");
    await day15Cell.focus();
    await assertActiveElementFocusVisible(page, `SCR-03 Cell 2026-03-15 (${project})`);

    // ArrowRight -> 2026-03-16
    await page.keyboard.press("ArrowRight");
    await expect(grid.locator('[data-lv-date="2026-03-16"]')).toBeFocused();
    expect(await grid.locator('[tabindex="0"]').count()).toBe(1);

    // ArrowDown (+7) -> 2026-03-23
    await page.keyboard.press("ArrowDown");
    await expect(grid.locator('[data-lv-date="2026-03-23"]')).toBeFocused();

    // ArrowLeft (-1) -> 2026-03-22
    await page.keyboard.press("ArrowLeft");
    await expect(grid.locator('[data-lv-date="2026-03-22"]')).toBeFocused();

    // ArrowUp (-7) -> 2026-03-15
    await page.keyboard.press("ArrowUp");
    await expect(grid.locator('[data-lv-date="2026-03-15"]')).toBeFocused();

    // Home -> start of row (Monday 2026-03-09)
    await page.keyboard.press("Home");
    await expect(grid.locator('[data-lv-date="2026-03-09"]')).toBeFocused();

    // End -> end of row (Sunday 2026-03-15)
    await page.keyboard.press("End");
    await expect(grid.locator('[data-lv-date="2026-03-15"]')).toBeFocused();

    // Move to 2026-03-18 and press Enter -> updates ?day=18 & detail panel, KEEPS focus on cell
    await page.keyboard.press("ArrowRight"); // 16
    await page.keyboard.press("ArrowRight"); // 17
    await page.keyboard.press("ArrowRight"); // 18
    const day18Cell = grid.locator('[data-lv-date="2026-03-18"]');
    await expect(day18Cell).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/lich-thang\/2026\/03\?day=18$/);
    await expect(page.locator('[data-lv-month-section="detail-panel"]')).toHaveAttribute(
      "data-lv-selected-iso",
      "2026-03-18",
    );
    await expect(day18Cell).toBeFocused();

    // Move to 2026-03-19 and press Space -> updates ?day=19 & detail panel, KEEPS focus on cell
    await page.keyboard.press("ArrowRight");
    const day19Cell = grid.locator('[data-lv-date="2026-03-19"]');
    await expect(day19Cell).toBeFocused();
    await page.keyboard.press("Space");
    await expect(page).toHaveURL(/\/lich-thang\/2026\/03\?day=19$/);
    await expect(page.locator('[data-lv-month-section="detail-panel"]')).toHaveAttribute(
      "data-lv-selected-iso",
      "2026-03-19",
    );
    await expect(day19Cell).toBeFocused();

    // 3. SCR-04 Year Overview: strictly 12 tab stops inside 12 mini-months grid
    await page.goto("/lich-nam/2026", { waitUntil: "networkidle" });
    const yearGridFocusables = await page.evaluate(() => {
      const container = document.querySelector('[data-lv-year-grid="2026"]');
      if (!container) {
        return { total: 0, dayInteractive: 0 };
      }
      const focusable = container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      const dayInteractive = container.querySelectorAll(
        '.lv-mini-month__days a, .lv-mini-month__days button, .lv-mini-month__days [tabindex="0"]',
      );
      return { total: focusable.length, dayInteractive: dayInteractive.length };
    });
    expect(yearGridFocusables.total, "SCR-04 year grid must have exactly 12 tab stops").toBe(12);
    expect(yearGridFocusables.dayInteractive, "SCR-04 day cells must be static spans").toBe(0);

    // 4. SCR-05 Converter: ArrowRight/ArrowLeft tabs, Enter submit, 422 aria-invalid + aria-describedby + auto-focus
    await page.goto("/doi-ngay-am-duong", { waitUntil: "networkidle" });
    const solarTab = page.getByRole("tab", { name: "Dương → Âm" });
    const lunarTab = page.getByRole("tab", { name: "Âm → Dương" });

    await solarTab.focus();
    await assertActiveElementFocusVisible(page, `SCR-05 Solar Tab (${project})`);
    await page.keyboard.press("ArrowRight");
    await expect(lunarTab).toHaveAttribute("aria-selected", "true");
    await expect(lunarTab).toBeFocused();

    await page.keyboard.press("ArrowLeft");
    await expect(solarTab).toHaveAttribute("aria-selected", "true");
    await expect(solarTab).toBeFocused();

    // Fill invalid date 31/02/2026 and submit with Enter from year input
    await page.locator('input[name="day"]').fill("31");
    await page.locator('select[name="month"]').selectOption("2");
    const yearInput = page.locator('input[name="year"]');
    await yearInput.fill("2026");
    await yearInput.press("Enter");

    await expect(page.locator("[data-lv-converter-state='validation-error']")).toBeVisible();
    const dayInput = page.locator('input[name="day"]');
    await expect(dayInput).toHaveAttribute("aria-invalid", "true");
    await expect(dayInput).toBeFocused();

    const describedById = await dayInput.getAttribute("aria-describedby");
    expect(describedById).toBeTruthy();
    const errorText = await page.evaluate((ids) => {
      return (ids ?? "")
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
        .join(" ")
        .trim();
    }, describedById);
    expect(errorText.length).toBeGreaterThan(5);

    expect(guards.hydrationErrors).toEqual([]);
    expect(guards.consoleErrors.filter((e) => !isExpectedHttpStatusConsoleNoise(e))).toEqual([]);
    expect(guards.pageErrors).toEqual([]);
  });

  test("TC-015: Touch Target >= 44x44px (Mobile) & Non-Color Indicators (HolidayBadge, Today/Selected, HourTable, Form Error)", async ({
    page,
  }, testInfo) => {
    const vw = getViewportWidth(testInfo);
    const project = testInfo.project.name;
    const guards = attachConsoleAndHydrationGuards(page);

    // 1. Mobile Touch Targets >= 44px on 360px & 390px
    if (vw <= 390) {
      const checkTouchTargets = async (
        label: string,
        checks: ReadonlyArray<{
          readonly selector: string;
          readonly minW: number;
          readonly minH: number;
        }>,
      ) => {
        const failures = await page.evaluate((specs) => {
          const errs: Array<{
            readonly selector: string;
            readonly text: string;
            readonly w: number;
            readonly h: number;
            readonly minW: number;
            readonly minH: number;
          }> = [];
          for (const spec of specs) {
            const nodes = Array.from(document.querySelectorAll<HTMLElement>(spec.selector));
            for (const el of nodes) {
              const st = window.getComputedStyle(el);
              if (st.display === "none" || st.visibility === "hidden") {
                continue;
              }
              const r = el.getBoundingClientRect();
              if (r.width === 0 && r.height === 0) {
                continue;
              }
              if (r.width + 0.5 < spec.minW || r.height + 0.5 < spec.minH) {
                errs.push({
                  selector: spec.selector,
                  text: (el.innerText || el.getAttribute("aria-label") || el.tagName)
                    .trim()
                    .slice(0, 40),
                  w: Math.round(r.width * 10) / 10,
                  h: Math.round(r.height * 10) / 10,
                  minW: spec.minW,
                  minH: spec.minH,
                });
              }
            }
          }
          return errs;
        }, checks);

        expect(
          failures,
          `Touch target violations (< 44px) at ${label}: ${JSON.stringify(failures, null, 2)}`,
        ).toEqual([]);
      };

      // Home + Header + DateNavigator + CompactGrid + Footer
      await page.goto("/", { waitUntil: "networkidle" });
      await checkTouchTargets(`SCR-01 (${project})`, [
        { selector: ".lv-brand", minW: 44, minH: 44 },
        { selector: ".lv-mobile-quick-link", minW: 44, minH: 44 },
        { selector: "#lv-mobile-menu-trigger", minW: 44, minH: 44 },
        { selector: ".lv-date-nav__btn", minW: 44, minH: 44 },
        { selector: ".lv-date-nav__trigger", minW: 44, minH: 44 },
        { selector: ".lv-cell--compact", minW: 44, minH: 44 },
        { selector: ".lv-footer__link", minW: 44, minH: 44 },
      ]);

      // Mobile Drawer controls
      await page.locator("#lv-mobile-menu-trigger").click();
      await expect(page.locator("#lv-mobile-drawer")).toBeVisible();
      await checkTouchTargets(`SCR-00 Drawer (${project})`, [
        { selector: "#lv-drawer-close", minW: 44, minH: 44 },
        { selector: ".lv-drawer__link", minW: 44, minH: 44 },
      ]);
      await page.keyboard.press("Escape");

      // SCR-03 Month Grid cells & DateNavigator
      await page.goto("/lich-thang/2026/03", { waitUntil: "networkidle" });
      await checkTouchTargets(`SCR-03 (${project})`, [
        { selector: ".lv-date-nav__btn", minW: 44, minH: 44 },
        { selector: ".lv-date-nav__today", minW: 44, minH: 44 },
        { selector: ".lv-cell--full", minW: 44, minH: 44 },
        { selector: ".lv-detail-panel__cta", minW: 44, minH: 44 },
      ]);

      // SCR-04 Year Overview 12 month links
      await page.goto("/lich-nam/2026", { waitUntil: "networkidle" });
      await checkTouchTargets(`SCR-04 (${project})`, [
        { selector: ".lv-mini-month__link", minW: 44, minH: 44 },
      ]);

      // SCR-05 Converter controls
      await page.goto("/doi-ngay-am-duong", { waitUntil: "networkidle" });
      await checkTouchTargets(`SCR-05 (${project})`, [
        { selector: '[role="tab"]', minW: 44, minH: 44 },
        { selector: ".lv-form-input", minW: 44, minH: 44 },
        { selector: ".lv-form-select", minW: 44, minH: 44 },
        { selector: ".lv-converter__submit", minW: 44, minH: 44 },
        { selector: ".lv-converter__reset", minW: 44, minH: 44 },
      ]);

      // SCR-06 Holiday filter pills & toggle & items
      await page.goto("/ngay-le/2026", { waitUntil: "networkidle" });
      await checkTouchTargets(`SCR-06 (${project})`, [
        { selector: ".lv-holidays-filter-pill", minW: 44, minH: 44 },
        { selector: ".lv-holidays-toggle", minW: 44, minH: 44 },
        { selector: ".lv-holidays-item-card", minW: 44, minH: 44 },
      ]);
    }

    // 2. Non-Color Indicators (Use of Color — WCAG 1.4.1)
    // 2a. HolidayBadge variants have icon + text label
    await page.goto("/ngay-le/2026?includeMonthly=1", { waitUntil: "networkidle" });
    const badgeVariants2026 = await page.evaluate(() => {
      return Array.from(document.querySelectorAll<HTMLElement>(".lv-holiday-badge")).map((el) => ({
        variant: el.getAttribute("data-holiday-variant"),
        hasIcon: el.querySelector("svg") !== null,
        text: (el.textContent ?? "").trim(),
      }));
    });
    const seenVariants = new Set(badgeVariants2026.map((b) => b.variant));
    expect(seenVariants.has("official-day-off")).toBe(true);
    expect(seenVariants.has("annotate-swap")).toBe(true);
    expect(seenVariants.has("commemoration")).toBe(true);
    expect(seenVariants.has("tradition")).toBe(true);
    expect(seenVariants.has("monthly-observance")).toBe(true);
    for (const badge of badgeVariants2026) {
      expect(badge.hasIcon, `HolidayBadge ${badge.variant} must render an icon`).toBe(true);
      expect(
        badge.text.length,
        `HolidayBadge ${badge.variant} must render text label`,
      ).toBeGreaterThan(2);
    }

    // Also verify all badges rendered on /ngay-le/2030 (unverified override year) have icon + text
    await page.goto("/ngay-le/2030", { waitUntil: "networkidle" });
    const badges2030 = await page.evaluate(() => {
      return Array.from(document.querySelectorAll<HTMLElement>(".lv-holiday-badge")).map((el) => ({
        variant: el.getAttribute("data-holiday-variant"),
        hasIcon: el.querySelector("svg") !== null,
        text: (el.textContent ?? "").trim(),
      }));
    });
    expect(badges2030.length).toBeGreaterThan(0);
    for (const badge of badges2030) {
      expect(badge.hasIcon, `2030 badge ${badge.variant} must render an icon`).toBe(true);
      expect(
        badge.text.length,
        `2030 badge ${badge.variant} must render text label`,
      ).toBeGreaterThan(2);
    }

    // 2b. HourTable non-color text labels & icons (13 H1 segments)
    await page.goto("/lich-ngay/2026-02-17", { waitUntil: "networkidle" });
    const hourBadges = await page.evaluate(() => {
      return Array.from(document.querySelectorAll<HTMLElement>(".lv-hour-badge")).map((el) => ({
        hasIcon: el.querySelector("svg") !== null,
        text: (el.textContent ?? "").trim(),
      }));
    });
    expect(hourBadges.length).toBe(13);
    for (const hb of hourBadges) {
      expect(hb.hasIcon, "HourTable badge must include an SVG icon").toBe(true);
      expect(
        /Hoàng đạo|Hắc đạo/.test(hb.text),
        `HourTable badge must contain explicit text label, got "${hb.text}"`,
      ).toBe(true);
    }

    // 2c. Today vs Selected vs Today+Selected non-color distinctions on SCR-03
    await page.goto("/lich-thang", { waitUntil: "networkidle" });
    const todaySelectedCell = page.locator('[data-lv-cell-state="today-selected"]');
    await expect(todaySelectedCell).toHaveCount(1);
    await expect(todaySelectedCell).toHaveAttribute("aria-current", "date");
    await expect(todaySelectedCell.locator(".lv-cell__today-text")).toHaveText("Hôm nay");
    const todaySelectedShadow = await todaySelectedCell.evaluate(
      (el) => window.getComputedStyle(el).boxShadow,
    );
    expect(todaySelectedShadow).not.toBe("none");

    // Select a different day in the same month -> separates today vs selected
    const otherCell = page
      .locator(
        '[data-lv-month-grid] a.lv-cell:not([data-lv-cell-state="today-selected"]):not([data-lv-cell-state="outside-month"])',
      )
      .first();
    await otherCell.click();
    await expect(page.locator('[data-lv-cell-state="today"]')).toHaveCount(1);
    await expect(page.locator('[data-lv-cell-state="selected"]')).toHaveCount(1);
    await expect(page.locator('[data-lv-cell-state="today"] .lv-cell__today-text')).toHaveText(
      "Hôm nay",
    );
    await expect(page.locator('[role="gridcell"][aria-selected="true"]')).toHaveCount(1);

    // 2d. Form error non-color indicator (icon + message + aria-invalid)
    await page.goto("/doi-ngay-am-duong", { waitUntil: "networkidle" });
    await page.locator('input[name="day"]').fill("31");
    await page.locator('select[name="month"]').selectOption("2");
    await page.locator('input[name="year"]').fill("2026");
    await page.locator('button[type="submit"]').click();
    const formError = page.locator(".lv-form-field__error").first();
    await expect(formError).toBeVisible();
    await expect(formError.locator("svg")).toHaveCount(1);
    await expect(page.locator('input[name="day"]')).toHaveAttribute("aria-invalid", "true");

    expect(guards.hydrationErrors).toEqual([]);
    expect(guards.consoleErrors.filter((e) => !isExpectedHttpStatusConsoleNoise(e))).toEqual([]);
    expect(guards.pageErrors).toEqual([]);
  });

  test("TC-016: Screen-Reader Labels (42 cells Vietnamese aria-label) & Controlled aria-live Regions", async ({
    page,
  }, testInfo) => {
    const project = testInfo.project.name;
    const guards = attachConsoleAndHydrationGuards(page);

    // 1. SCR-03 Month Grid: all 42 cells expose full Vietnamese screen-reader label (solar, weekday, lunar, holiday/leap)
    await page.goto("/lich-thang/2033/12?day=22", { waitUntil: "networkidle" });
    const cellLabels = await page.evaluate(() => {
      return Array.from(
        document.querySelectorAll<HTMLElement>('[data-lv-month-grid="2033-12"] .lv-cell'),
      ).map((el) => ({
        date: el.getAttribute("data-lv-date"),
        accessibleLabel: (
          el.querySelector(".lv-sr-only")?.textContent ??
          el.getAttribute("aria-label") ??
          ""
        ).trim(),
      }));
    });
    expect(cellLabels.length, `Expected 42 cells on 2033-12 (${project})`).toBe(42);
    for (const c of cellLabels) {
      expect(c.accessibleLabel, `Missing solar date on ${c.date}`).toMatch(/\d{2}\/\d{2}\/\d{4}/);
      expect(c.accessibleLabel, `Missing weekday on ${c.date}`).toMatch(/Thứ|Chủ Nhật/i);
      expect(c.accessibleLabel, `Missing lunar date on ${c.date}`).toMatch(/Âm lịch/);
    }
    const leapCellLabel = cellLabels.find((c) => c.date === "2033-12-22")?.accessibleLabel ?? "";
    expect(leapCellLabel).toMatch(/tháng 11 nhuận/i);

    // Also verify Today & Holiday markers appear in SCR-03 cell accessible labels
    await page.goto("/lich-thang", { waitUntil: "networkidle" });
    const todayCellLabel = await page
      .locator('[data-lv-cell-state="today-selected"] .lv-sr-only')
      .textContent();
    expect(todayCellLabel ?? "").toContain("Hôm nay");

    // Re-open 2033-12 to verify aria-live update on SCR-03 day selection
    await page.goto("/lich-thang/2033/12?day=22", { waitUntil: "networkidle" });
    const detailPanelLive = page.locator(
      '[data-lv-month-section="detail-panel"] [aria-live="polite"]',
    );
    await expect(detailPanelLive).toHaveCount(1);
    await expect(detailPanelLive).toContainText("22/12/2033");
    await page.locator('[data-lv-date="2033-12-23"]').click();
    await expect(detailPanelLive).toContainText("23/12/2033");

    // 2. SCR-02 CopyLinkButton aria-live="polite"
    await page.goto("/lich-ngay/2026-02-17", { waitUntil: "networkidle" });
    const copyLive = page.locator('.lv-copy-link [aria-live="polite"]');
    await expect(copyLive).toHaveCount(1);
    await page.locator(".lv-copy-link__btn").click();
    await expect(copyLive).toContainText(/Đã sao chép|Không thể sao chép tự động/);

    // 3. SCR-05 Converter persistent aria-live="polite" region
    await page.goto("/doi-ngay-am-duong", { waitUntil: "networkidle" });
    const convLive = page.locator('.lv-converter-result [aria-live="polite"]');
    expect(await convLive.count()).toBeGreaterThanOrEqual(2); // result region + copy feedback

    // 4. SCR-06 Holiday filter aria-live="polite" announcement
    await page.goto("/ngay-le/2026", { waitUntil: "networkidle" });
    const holLive = page.locator('[data-lv-screen="SCR-06"] [aria-live="polite"]');
    await expect(holLive).toHaveCount(1);
    await page.locator('[data-lv-filter-category="public-holiday"]').click();
    await expect(holLive).toContainText(/sự kiện/i);

    expect(guards.hydrationErrors).toEqual([]);
    expect(guards.consoleErrors).toEqual([]);
    expect(guards.pageErrors).toEqual([]);
  });

  test("TC-022: prefers-reduced-motion: reduce & 200% Zoom (Text-only 32px + Reflow 640px)", async ({
    page,
  }, testInfo) => {
    const project = testInfo.project.name;
    // Run heavy zoom/reduced-motion suite once on desktop-1440 (and reduced-motion drawer on mobile-390)
    if (project !== "desktop-1440" && project !== "mobile-390") {
      test.skip();
      return;
    }

    const guards = attachConsoleAndHydrationGuards(page);

    // 1. prefers-reduced-motion: reduce
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/lich-thang/2026/03", { waitUntil: "networkidle" });

    const motionAudit = await page.evaluate(() => {
      const selectors = ["a", "button", ".lv-cell", ".lv-date-nav__trigger", ".lv-btn"];
      const violations: Array<{
        readonly selector: string;
        readonly transitionDuration: string;
        readonly animationDuration: string;
      }> = [];

      const parseMaxSeconds = (val: string): number => {
        if (!val || val === "none") return 0;
        return Math.max(
          ...val.split(",").map((part) => {
            const trimmed = part.trim();
            if (trimmed.endsWith("ms")) return parseFloat(trimmed) / 1000;
            if (trimmed.endsWith("s")) return parseFloat(trimmed);
            return 0;
          }),
        );
      };

      for (const sel of selectors) {
        const el = document.querySelector<HTMLElement>(sel);
        if (!el) continue;
        const st = window.getComputedStyle(el);
        const td = parseMaxSeconds(st.transitionDuration);
        const ad = parseMaxSeconds(st.animationDuration);
        if (td > 0.01 || ad > 0.01) {
          violations.push({
            selector: sel,
            transitionDuration: st.transitionDuration,
            animationDuration: st.animationDuration,
          });
        }
      }
      return violations;
    });

    expect(
      motionAudit,
      `Animations/transitions not suppressed under prefers-reduced-motion: reduce (${project}): ${JSON.stringify(motionAudit)}`,
    ).toEqual([]);

    // Core interaction still works under reduced motion
    await page.locator('[data-lv-date="2026-03-20"]').click();
    await expect(page).toHaveURL(/\/lich-thang\/2026\/03\?day=20$/);

    if (project === "mobile-390") {
      await page.locator("#lv-mobile-menu-trigger").click();
      await expect(page.locator("#lv-mobile-drawer")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.locator("#lv-mobile-drawer")).toHaveCount(0);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      expect(guards.hydrationErrors).toEqual([]);
      expect(guards.consoleErrors).toEqual([]);
      expect(guards.pageErrors).toEqual([]);
      return;
    }

    await page.emulateMedia({ reducedMotion: "no-preference" });

    // 2. 200% Text-only Zoom (root 32px at 1440x900)
    const zoomRoutes = ["/", "/lich-thang/2026/03", "/doi-ngay-am-duong", "/ngay-le/2026"];
    for (const route of zoomRoutes) {
      await page.goto(route, { waitUntil: "networkidle" });
      await page.addStyleTag({ content: "html { font-size: 32px !important; }" });

      const textZoomMetrics = await page.evaluate(() => {
        const interactive = Array.from(
          document.querySelectorAll<HTMLElement>(
            "header a, header button, main a, main button, main input, main select",
          ),
        ).filter((el) => {
          const st = window.getComputedStyle(el);
          if (st.display === "none" || st.visibility === "hidden") return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        });
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          visibleInteractiveCount: interactive.length,
        };
      });

      expect(
        textZoomMetrics.scrollWidth,
        `Text-only 200% overflow on ${route}`,
      ).toBeLessThanOrEqual(textZoomMetrics.innerWidth);
      expect(textZoomMetrics.visibleInteractiveCount).toBeGreaterThan(5);
    }

    // 3. 200% Reflow Zoom (640x720 viewport — equivalent to 1280px at 200% browser zoom)
    await page.setViewportSize({ width: 640, height: 720 });
    for (const route of zoomRoutes) {
      await page.goto(route, { waitUntil: "networkidle" });

      const reflowMetrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(
        reflowMetrics.scrollWidth,
        `Reflow 200% (640px) overflow on ${route}`,
      ).toBeLessThanOrEqual(reflowMetrics.innerWidth);

      // Mobile menu trigger must be visible & keyboard operable at 640px
      const menuTrigger = page.locator("#lv-mobile-menu-trigger");
      await expect(menuTrigger).toBeVisible();
    }

    // Verify Drawer works via keyboard at 640px reflow zoom
    const menuTrigger = page.locator("#lv-mobile-menu-trigger");
    await menuTrigger.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#lv-mobile-drawer")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menuTrigger).toBeFocused();

    expect(guards.hydrationErrors).toEqual([]);
    expect(guards.consoleErrors).toEqual([]);
    expect(guards.pageErrors).toEqual([]);
  });
});
