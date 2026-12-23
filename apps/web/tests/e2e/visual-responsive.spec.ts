import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

const CAPTURE_SCREENSHOTS = process.env.CAPTURE_QA_SCREENSHOTS === "1";
const SCREENSHOT_DIR = path.resolve(__dirname, "../../../../docs/test/screenshots");

interface RectReport {
  readonly label: string;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
}

interface OverlapPair {
  readonly a: string;
  readonly b: string;
  readonly overlapW: number;
  readonly overlapH: number;
}

function attachNetworkAndConsoleGuards(page: Page): {
  readonly consoleErrors: string[];
  readonly pageErrors: string[];
  readonly hydrationErrors: string[];
  readonly externalFontRequests: string[];
} {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const hydrationErrors: string[] = [];
  const externalFontRequests: string[] = [];

  page.on("request", (req) => {
    const url = req.url();
    if (/fonts\.(googleapis|gstatic)\.com/i.test(url)) {
      externalFontRequests.push(url);
    }
  });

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

  return { consoleErrors, pageErrors, hydrationErrors, externalFontRequests };
}

function isExpectedHttpStatusConsoleNoise(err: string): boolean {
  return /Failed to load resource: the server responded with a status of (404|422)/.test(err);
}

async function captureQaScreenshot(
  page: Page,
  filename: string,
  options?: { readonly fullPage?: boolean },
): Promise<void> {
  if (!CAPTURE_SCREENSHOTS) {
    return;
  }
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const targetPath = path.join(SCREENSHOT_DIR, filename);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await page.screenshot({
    path: targetPath,
    type: filename.endsWith(".png") ? "png" : "jpeg",
    ...(filename.endsWith(".png") ? {} : { quality: 90 }),
    fullPage: options?.fullPage ?? true,
    animations: "disabled",
  });
}

async function assertBeVietnamProLoaded(page: Page, contextLabel: string): Promise<void> {
  const fontCheck = await page.evaluate(async () => {
    await document.fonts.ready;
    const loadedFamilies = Array.from(document.fonts)
      .filter((f) => f.status === "loaded")
      .map((f) => f.family);
    const bodyFontFamily = window.getComputedStyle(document.body).fontFamily;
    return {
      loadedFamilies,
      bodyFontFamily,
    };
  });

  const hasBeVietnamPro =
    fontCheck.loadedFamilies.some((f) => /Be Vietnam Pro/i.test(f)) ||
    /Be Vietnam Pro/i.test(fontCheck.bodyFontFamily);
  expect(
    hasBeVietnamPro,
    `Expected local Be Vietnam Pro font loaded at ${contextLabel}. Loaded: [${fontCheck.loadedFamilies.join(", ")}], body: ${fontCheck.bodyFontFamily}`,
  ).toBe(true);
}

async function assertNoHorizontalOverflow(page: Page, contextLabel: string): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Horizontal overflow at ${contextLabel}: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth} (body=${metrics.bodyScrollWidth})`,
  ).toBeLessThanOrEqual(metrics.innerWidth);
}

async function assertNoClippedPrimaryElements(
  page: Page,
  contextLabel: string,
  selectorList: readonly string[],
): Promise<void> {
  const clipped = await page.evaluate((selectors: readonly string[]) => {
    const vw = window.innerWidth;
    const violations: Array<{
      readonly selector: string;
      readonly text: string;
      readonly left: number;
      readonly right: number;
      readonly vw: number;
    }> = [];

    for (const selector of selectors) {
      const nodes = Array.from(document.querySelectorAll<HTMLElement>(selector));
      for (const el of nodes) {
        const style = window.getComputedStyle(el);
        if (
          style.display === "none" ||
          style.visibility === "hidden" ||
          Number(style.opacity) === 0 ||
          el.classList.contains("lv-sr-only")
        ) {
          continue;
        }
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) {
          continue;
        }
        if (rect.right > vw + 1 || rect.left < -1) {
          violations.push({
            selector,
            text: (el.innerText || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 60),
            left: Math.round(rect.left * 10) / 10,
            right: Math.round(rect.right * 10) / 10,
            vw,
          });
        }
      }
    }
    return violations;
  }, selectorList);

  expect(
    clipped,
    `Primary elements clipped outside viewport at ${contextLabel}: ${JSON.stringify(clipped)}`,
  ).toEqual([]);
}

async function assertNoSiblingOverlap(
  page: Page,
  containerSelector: string,
  itemSelector: string,
  contextLabel: string,
): Promise<void> {
  const overlaps = await page.evaluate(
    ({ containerSel, itemSel }) => {
      const containers = Array.from(document.querySelectorAll<HTMLElement>(containerSel));
      const allOverlaps: OverlapPair[] = [];

      for (const container of containers) {
        const cStyle = window.getComputedStyle(container);
        if (cStyle.display === "none" || cStyle.visibility === "hidden") {
          continue;
        }
        const items = Array.from(container.querySelectorAll<HTMLElement>(itemSel)).filter((el) => {
          const st = window.getComputedStyle(el);
          if (st.display === "none" || st.visibility === "hidden") {
            return false;
          }
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        });

        const rects: RectReport[] = items.map((el, idx) => {
          const r = el.getBoundingClientRect();
          return {
            label: `${idx}:${(el.innerText || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 28)}`,
            left: r.left,
            right: r.right,
            top: r.top,
            bottom: r.bottom,
            width: r.width,
            height: r.height,
          };
        });

        for (let i = 0; i < rects.length; i += 1) {
          for (let j = i + 1; j < rects.length; j += 1) {
            const a = rects[i]!;
            const b = rects[j]!;
            const overlapW = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const overlapH = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (overlapW > 1 && overlapH > 1) {
              allOverlaps.push({
                a: a.label,
                b: b.label,
                overlapW: Math.round(overlapW * 10) / 10,
                overlapH: Math.round(overlapH * 10) / 10,
              });
            }
          }
        }
      }

      return allOverlaps;
    },
    { containerSel: containerSelector, itemSel: itemSelector },
  );

  expect(
    overlaps,
    `Overlapping siblings detected in ${containerSelector} (${itemSelector}) at ${contextLabel}: ${JSON.stringify(overlaps)}`,
  ).toEqual([]);
}

async function assertCommonShellGeometry(
  page: Page,
  viewportWidth: number,
  contextLabel: string,
): Promise<void> {
  await assertNoHorizontalOverflow(page, contextLabel);
  await assertNoClippedPrimaryElements(page, contextLabel, [
    "header a",
    "header button",
    "main h1",
    "main h2",
    "main .lv-btn",
    "main input",
    "main select",
    "footer a",
  ]);

  if (viewportWidth >= 1024) {
    await assertNoSiblingOverlap(
      page,
      ".lv-desktop-nav__list",
      ".lv-desktop-nav__link",
      `${contextLabel} desktop nav`,
    );
  } else {
    await assertNoSiblingOverlap(
      page,
      ".lv-mobile-actions",
      "a, button",
      `${contextLabel} mobile actions`,
    );
  }

  await assertNoSiblingOverlap(page, ".lv-date-nav", "a, button", `${contextLabel} DateNavigator`);

  await assertNoSiblingOverlap(
    page,
    ".lv-footer__nav",
    ".lv-footer__link",
    `${contextLabel} footer`,
  );
}

async function assertMotifVisibility(
  page: Page,
  viewportWidth: number,
  contextLabel: string,
): Promise<void> {
  const motifs = page.locator(".lv-motif");
  const count = await motifs.count();
  if (count === 0) {
    return;
  }
  const firstVisible = await motifs.first().isVisible();
  if (viewportWidth < 768) {
    expect(
      firstVisible,
      `AST-MOTIF-01 must be hidden at ${viewportWidth}px (${contextLabel})`,
    ).toBe(false);
  } else {
    expect(
      firstVisible,
      `AST-MOTIF-01 should be visible at ${viewportWidth}px (${contextLabel})`,
    ).toBe(true);
  }
}

function getViewportWidth(testInfo: TestInfo): number {
  return testInfo.project.use.viewport?.width ?? 1440;
}

test.describe("Q05 Visual & Responsive QA Suite (SCR-00..SCR-07 + 200% Zoom)", () => {
  test("SCR-01 (/): Home responsive 2-col vs 1-col, hidden breadcrumb, AST-MOTIF-01 rule, local font & geometry", async ({
    page,
  }, testInfo) => {
    const vw = getViewportWidth(testInfo);
    const project = testInfo.project.name;
    const guards = attachNetworkAndConsoleGuards(page);

    const res = await page.goto("/", { waitUntil: "networkidle" });
    expect(res?.status()).toBe(200);
    await expect(page.locator("[data-lv-screen='SCR-01']")).toBeVisible();

    // SCR-01 must hide Breadcrumb
    await expect(page.locator(".lv-breadcrumb")).toHaveCount(0);

    // Local Be Vietnam Pro font loaded, 0 Google Fonts network calls
    await assertBeVietnamProLoaded(page, `SCR-01 ${project}`);
    expect(guards.externalFontRequests).toEqual([]);

    // AST-MOTIF-01 hidden < 768px
    await assertMotifVisibility(page, vw, `SCR-01 ${project}`);

    // Desktop (>= 1024px) 2 columns; Mobile/Tablet (< 1024px) 1 column stacked
    const layoutBoxes = await page.evaluate(() => {
      const primary = document.querySelector(".lv-home-layout__primary")?.getBoundingClientRect();
      const secondary = document
        .querySelector(".lv-home-layout__secondary")
        ?.getBoundingClientRect();
      return {
        primary: primary
          ? { left: primary.left, right: primary.right, top: primary.top, bottom: primary.bottom }
          : null,
        secondary: secondary
          ? {
              left: secondary.left,
              right: secondary.right,
              top: secondary.top,
              bottom: secondary.bottom,
            }
          : null,
      };
    });
    expect(layoutBoxes.primary).not.toBeNull();
    expect(layoutBoxes.secondary).not.toBeNull();
    if (vw >= 1024) {
      expect(layoutBoxes.secondary!.left).toBeGreaterThanOrEqual(layoutBoxes.primary!.right - 1);
    } else {
      expect(layoutBoxes.secondary!.top).toBeGreaterThanOrEqual(layoutBoxes.primary!.bottom - 1);
    }

    // Active nav on desktop is "Hôm nay"
    if (vw >= 1024) {
      await expect(page.locator(".lv-desktop-nav__link[aria-current='page']")).toHaveText(
        "Hôm nay",
      );
    }

    await assertCommonShellGeometry(page, vw, `SCR-01 ${project}`);
    await assertNoSiblingOverlap(
      page,
      ".lv-compact-grid__week",
      ".lv-cell",
      `SCR-01 compact grid ${project}`,
    );

    if (project === "desktop-1440") {
      await captureQaScreenshot(page, "scr-01-home-1440.jpg");
    } else if (project === "desktop-1024") {
      await captureQaScreenshot(page, "scr-01-home-1024.jpg");
    } else if (project === "tablet-768") {
      await captureQaScreenshot(page, "scr-01-home-768.jpg");
    } else if (project === "mobile-390") {
      await captureQaScreenshot(page, "scr-01-home-390.jpg");
    } else if (project === "mobile-360") {
      await captureQaScreenshot(page, "scr-01-home-360.jpg");
    }

    expect(guards.hydrationErrors).toEqual([]);
    expect(guards.consoleErrors).toEqual([]);
    expect(guards.pageErrors).toEqual([]);
  });

  test("SCR-02 (/lich-ngay/2026-02-17 & /lich-ngay/2033-12-22): Tet long holiday, 13-segment HourTable, leap month badge, activeNav=none", async ({
    page,
  }, testInfo) => {
    const vw = getViewportWidth(testInfo);
    const project = testInfo.project.name;
    const guards = attachNetworkAndConsoleGuards(page);

    // 1. Mùng 1 Tết Bính Ngọ 2026-02-17
    const resTet = await page.goto("/lich-ngay/2026-02-17", { waitUntil: "networkidle" });
    expect(resTet?.status()).toBe(200);
    await expect(page.locator("[data-lv-screen='SCR-02']")).toBeVisible();
    await assertBeVietnamProLoaded(page, `SCR-02 Tet ${project}`);
    expect(guards.externalFontRequests).toEqual([]);

    // activeNav="none" on desktop (0 underlined links)
    if (vw >= 1024) {
      await expect(page.locator(".lv-desktop-nav__link[aria-current='page']")).toHaveCount(0);
    }

    // 4-level breadcrumb
    await expect(page.locator(".lv-breadcrumb__item")).toHaveCount(4);

    // 13 segments in HourTable with zero table horizontal overflow
    const hourTable = page.locator(".lv-hour-table");
    await expect(hourTable).toBeVisible();
    await expect(hourTable.locator("tbody tr")).toHaveCount(13);
    const tableOverflow = await hourTable.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return {
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
        right: rect.right,
        vw: window.innerWidth,
      };
    });
    expect(tableOverflow.right).toBeLessThanOrEqual(tableOverflow.vw + 1);

    await assertMotifVisibility(page, vw, `SCR-02 Tet ${project}`);
    await assertCommonShellGeometry(page, vw, `SCR-02 Tet ${project}`);

    if (project === "desktop-1440") {
      await captureQaScreenshot(page, "scr-02-day-tet-1440.jpg");
    } else if (project === "mobile-390") {
      await captureQaScreenshot(page, "scr-02-day-tet-390.jpg");
    }

    // 2. Leap month 11 nhuận: 2033-12-22
    const resLeap = await page.goto("/lich-ngay/2033-12-22", { waitUntil: "networkidle" });
    expect(resLeap?.status()).toBe(200);
    await expect(page.locator("[data-lv-screen='SCR-02']")).toBeVisible();
    await expect(page.locator(".lv-day-card .lv-leap-badge").first()).toContainText("Tháng nhuận");
    await expect(page.locator("main")).not.toContainText("Tháng 13");
    if (vw >= 1024) {
      await expect(page.locator(".lv-desktop-nav__link[aria-current='page']")).toHaveCount(0);
    }
    await assertCommonShellGeometry(page, vw, `SCR-02 Leap ${project}`);

    if (project === "mobile-360") {
      await captureQaScreenshot(page, "scr-02-day-leap-360.jpg");
    }

    // 3. Check disabled boundary button contrast on 1901-01-01 (DEF mockup U08/U11)
    const resMin = await page.goto("/lich-ngay/1901-01-01", { waitUntil: "networkidle" });
    expect(resMin?.status()).toBe(200);
    const disabledPrev = page.locator(".lv-date-nav button[disabled]").first();
    await expect(disabledPrev).toBeVisible();
    const disabledColors = await disabledPrev.evaluate((el) => {
      const st = window.getComputedStyle(el);
      return { color: st.color, bg: st.backgroundColor };
    });
    expect(disabledColors.color).toBe("rgb(118, 121, 114)"); // #767972
    expect(disabledColors.bg).toBe("rgb(239, 236, 230)"); // #EFECE6

    expect(guards.hydrationErrors).toEqual([]);
    expect(guards.consoleErrors).toEqual([]);
    expect(guards.pageErrors).toEqual([]);
  });

  test("SCR-03 (/lich-thang/2026/03 & /lich-thang/2033/12?day=22): 42-cell 6-week grid, T7=#232522 / CN=#8A3438, leap panel & 7-col fit", async ({
    page,
  }, testInfo) => {
    const vw = getViewportWidth(testInfo);
    const project = testInfo.project.name;
    const guards = attachNetworkAndConsoleGuards(page);

    // 1. 6-week month 2026/03
    const resMar = await page.goto("/lich-thang/2026/03", { waitUntil: "networkidle" });
    expect(resMar?.status()).toBe(200);
    await expect(page.locator("[data-lv-screen='SCR-03']")).toBeVisible();
    await assertBeVietnamProLoaded(page, `SCR-03 2026/03 ${project}`);
    expect(guards.externalFontRequests).toEqual([]);

    // 7 weekday headers, 42 grid cells
    const weekdays = page.locator(".lv-grid__weekday");
    await expect(weekdays).toHaveCount(7);
    await expect(page.locator(".lv-grid__week")).toHaveCount(6);
    await expect(page.locator(".lv-grid .lv-cell")).toHaveCount(42);

    // Verify T7 uses normal text #232522 (or secondary #5F625B header) and NEVER weekend red #8A3438; ONLY CN uses #8A3438
    const weekdayAudit = await page.evaluate(() => {
      const headers = Array.from(document.querySelectorAll<HTMLElement>(".lv-grid__weekday"));
      const t7Header = headers[5];
      const cnHeader = headers[6];
      const firstCurrentSatSolar = Array.from(
        document.querySelectorAll<HTMLElement>(".lv-grid__week"),
      )
        .map((week) => week.children[5]?.querySelector<HTMLElement>(".lv-cell") ?? undefined)
        .find(
          (cell) =>
            cell &&
            !cell.classList.contains("lv-cell--outside-month") &&
            !cell.classList.contains("lv-cell--selected") &&
            !cell.classList.contains("lv-cell--today-selected"),
        )
        ?.querySelector<HTMLElement>(".lv-cell__solar");
      const firstCurrentSunSolar = Array.from(
        document.querySelectorAll<HTMLElement>(".lv-grid__week"),
      )
        .map((week) => week.children[6]?.querySelector<HTMLElement>(".lv-cell") ?? undefined)
        .find(
          (cell) =>
            cell &&
            !cell.classList.contains("lv-cell--outside-month") &&
            !cell.classList.contains("lv-cell--selected") &&
            !cell.classList.contains("lv-cell--today-selected"),
        )
        ?.querySelector<HTMLElement>(".lv-cell__solar");

      return {
        t7HeaderHasWeekendClass: t7Header?.classList.contains("lv-grid__weekday--weekend") ?? false,
        cnHeaderHasWeekendClass: cnHeader?.classList.contains("lv-grid__weekday--weekend") ?? false,
        cnHeaderColor: cnHeader ? window.getComputedStyle(cnHeader).color : "",
        t7SolarColor: firstCurrentSatSolar
          ? window.getComputedStyle(firstCurrentSatSolar).color
          : "",
        cnSolarColor: firstCurrentSunSolar
          ? window.getComputedStyle(firstCurrentSunSolar).color
          : "",
      };
    });

    expect(weekdayAudit.t7HeaderHasWeekendClass).toBe(false);
    expect(weekdayAudit.cnHeaderHasWeekendClass).toBe(true);
    expect(weekdayAudit.cnHeaderColor).toBe("rgb(138, 52, 56)"); // #8A3438
    expect(weekdayAudit.t7SolarColor).toBe("rgb(35, 37, 34)"); // #232522
    expect(weekdayAudit.cnSolarColor).toBe("rgb(138, 52, 56)"); // #8A3438

    // 7 columns fit without overlap or clipping
    await assertNoSiblingOverlap(
      page,
      ".lv-grid__weekdays",
      ".lv-grid__weekday",
      `SCR-03 weekdays ${project}`,
    );
    await assertNoSiblingOverlap(
      page,
      ".lv-grid__week",
      ".lv-cell",
      `SCR-03 7-col week ${project}`,
    );
    await assertNoClippedPrimaryElements(page, `SCR-03 cells ${project}`, [".lv-grid .lv-cell"]);
    await assertMotifVisibility(page, vw, `SCR-03 ${project}`);
    await assertCommonShellGeometry(page, vw, `SCR-03 2026/03 ${project}`);

    if (project === "desktop-1440") {
      await captureQaScreenshot(page, "scr-03-month-1440.jpg");
    } else if (project === "mobile-360") {
      await captureQaScreenshot(page, "scr-03-month-360.jpg");
    }

    // 2. Leap month 2033/12?day=22 (1/11 N + SelectedDayDetailPanel)
    const resLeap = await page.goto("/lich-thang/2033/12?day=22", { waitUntil: "networkidle" });
    expect(resLeap?.status()).toBe(200);
    const leapCell = page.locator('[data-lv-date="2033-12-22"]');
    await expect(leapCell).toBeVisible();
    await expect(leapCell).toContainText("1/11 N");
    await expect(page.locator("[data-lv-month-section='detail-panel']")).toContainText(
      "Tháng nhuận",
    );
    await assertCommonShellGeometry(page, vw, `SCR-03 Leap ${project}`);

    if (project === "tablet-768") {
      await captureQaScreenshot(page, "scr-03-month-leap-768.jpg");
    } else if (project === "mobile-390") {
      await captureQaScreenshot(page, "scr-03-month-leap-390.jpg");
    }

    expect(guards.hydrationErrors).toEqual([]);
    expect(guards.consoleErrors).toEqual([]);
    expect(guards.pageErrors).toEqual([]);
  });

  test("SCR-04 (/lich-nam/2026): 12 mini-months 6 fixed rows, responsive 1/2/3/4 columns, T7=#232522 / CN=#8A3438", async ({
    page,
  }, testInfo) => {
    const vw = getViewportWidth(testInfo);
    const project = testInfo.project.name;
    const guards = attachNetworkAndConsoleGuards(page);

    const res = await page.goto("/lich-nam/2026", { waitUntil: "networkidle" });
    expect(res?.status()).toBe(200);
    await expect(page.locator("[data-lv-screen='SCR-04']")).toBeVisible();
    await assertBeVietnamProLoaded(page, `SCR-04 ${project}`);
    expect(guards.externalFontRequests).toEqual([]);

    const miniMonths = page.locator(".lv-mini-month");
    await expect(miniMonths).toHaveCount(12);

    // Every mini-month has exactly 42 day slots (6 fixed rows × 7 columns)
    const slotCounts = await miniMonths.evaluateAll((els) =>
      els.map((el) => el.querySelectorAll(".lv-mini-month__day").length),
    );
    expect(slotCounts).toEqual(Array(12).fill(42));

    // Check actual column count of 12 mini-months by counting cards sharing row 1 top coordinate
    const measuredColumns = await miniMonths.evaluateAll((els) => {
      const tops = els.map((el) => Math.round(el.getBoundingClientRect().top));
      const firstTop = tops[0] ?? 0;
      return tops.filter((t) => Math.abs(t - firstTop) <= 4).length;
    });

    if (vw === 360) {
      expect(measuredColumns, "SCR-04 must render 1 column at 360px").toBe(1);
    } else if (vw === 390) {
      expect(measuredColumns, "SCR-04 must render 2 columns at 390px").toBe(2);
    } else if (vw === 768) {
      expect(measuredColumns, "SCR-04 must render 3 columns at 768px").toBe(3);
    } else {
      expect(measuredColumns, `SCR-04 must render 4 columns at ${vw}px`).toBe(4);
    }

    // Verify T7 normal text, CN red on MiniMonthCalendar
    const miniWeekendAudit = await page.evaluate(() => {
      const firstCard = document.querySelector(".lv-mini-month");
      const weekdays = Array.from(
        firstCard?.querySelectorAll<HTMLElement>(".lv-mini-month__weekday") ?? [],
      );
      return {
        t7Weekend: weekdays[5]?.classList.contains("lv-mini-month__weekday--weekend") ?? false,
        cnWeekend: weekdays[6]?.classList.contains("lv-mini-month__weekday--weekend") ?? false,
        cnColor: weekdays[6] ? window.getComputedStyle(weekdays[6]).color : "",
      };
    });
    expect(miniWeekendAudit.t7Weekend).toBe(false);
    expect(miniWeekendAudit.cnWeekend).toBe(true);
    expect(miniWeekendAudit.cnColor).toBe("rgb(138, 52, 56)");

    await assertNoSiblingOverlap(page, ".lv-year-grid", ".lv-mini-month", `SCR-04 grid ${project}`);
    await assertMotifVisibility(page, vw, `SCR-04 ${project}`);
    await assertCommonShellGeometry(page, vw, `SCR-04 ${project}`);

    if (project === "desktop-1440") {
      await captureQaScreenshot(page, "scr-04-year-1440.jpg");
    } else if (project === "desktop-1024") {
      await captureQaScreenshot(page, "scr-04-year-1024.jpg");
    } else if (project === "tablet-768") {
      await captureQaScreenshot(page, "scr-04-year-768.jpg");
    } else if (project === "mobile-390") {
      await captureQaScreenshot(page, "scr-04-year-390.jpg");
    } else if (project === "mobile-360") {
      await captureQaScreenshot(page, "scr-04-year-360.jpg");
    }

    expect(guards.hydrationErrors).toEqual([]);
    expect(guards.consoleErrors).toEqual([]);
    expect(guards.pageErrors).toEqual([]);
  });

  test("SCR-05 (/doi-ngay-am-duong): Leap month result (2033-11 nhuận), 422 field error (2026-02-31), mobile input >= 16px & geometry", async ({
    page,
  }, testInfo) => {
    const vw = getViewportWidth(testInfo);
    const project = testInfo.project.name;
    const guards = attachNetworkAndConsoleGuards(page);

    const res = await page.goto("/doi-ngay-am-duong", { waitUntil: "networkidle" });
    expect(res?.status()).toBe(200);
    await expect(page.locator("[data-lv-screen='SCR-05']").first()).toBeVisible();
    await assertBeVietnamProLoaded(page, `SCR-05 ${project}`);
    expect(guards.externalFontRequests).toEqual([]);

    // Check inputs & select font-size >= 16px (prevents iOS Safari auto-zoom)
    const inputFontSizes = await page.evaluate(() => {
      const controls = Array.from(
        document.querySelectorAll<HTMLElement>(
          'input[name="day"], select[name="month"], input[name="year"]',
        ),
      );
      return controls.map((el) => ({
        name: el.getAttribute("name"),
        fontSize: parseFloat(window.getComputedStyle(el).fontSize),
      }));
    });
    for (const ctrl of inputFontSizes) {
      expect(
        ctrl.fontSize,
        `Control ${ctrl.name} font-size must be >= 16px at ${project}`,
      ).toBeGreaterThanOrEqual(16);
    }

    // 1. Valid leap-month lunar-to-solar conversion: 01/11 nhuận 2033 -> 22/12/2033
    await page.getByRole("tab", { name: "Âm → Dương" }).click();
    const monthsResPromise = page.waitForResponse(
      (r) => r.url().includes("/api/v1/calendar/lunar-months/2033") && r.status() === 200,
    );
    await page.locator('input[name="year"]').fill("2033");
    await monthsResPromise;

    await page.locator('input[name="day"]').fill("1");
    await page.locator('select[name="month"]').selectOption("11");
    await page.locator('input[type="radio"][value="leap"]').check();

    const convPromise = page.waitForResponse(
      (r) => r.url().includes("/api/v1/calendar/convert/lunar-to-solar") && r.status() === 200,
    );
    await page.locator('button[type="submit"]').click();
    await convPromise;

    const resultCard = page.locator("[data-lv-converter-result='success']");
    await expect(resultCard).toBeVisible();
    await expect(resultCard).toContainText("22/12/2033");
    await expect(resultCard).toContainText("Tháng nhuận");
    await assertMotifVisibility(page, vw, `SCR-05 Leap Result ${project}`);
    await assertCommonShellGeometry(page, vw, `SCR-05 Leap Result ${project}`);

    if (project === "desktop-1440") {
      await captureQaScreenshot(page, "scr-05-converter-leap-1440.jpg");
    }

    // 2. 422 Field Error state: Solar -> Lunar 31/02/2026
    await page.getByRole("tab", { name: "Dương → Âm" }).click();
    await page.locator('input[name="day"]').fill("31");
    await page.locator('select[name="month"]').selectOption("2");
    await page.locator('input[name="year"]').fill("2026");
    await page.locator('button[type="submit"]').click();

    await expect(page.locator('input[name="day"]')).toHaveAttribute("aria-invalid", "true");
    // Submit button must remain clickable (not permanently disabled on validation error)
    await expect(page.locator('button[type="submit"]')).toBeEnabled();
    await assertCommonShellGeometry(page, vw, `SCR-05 422 Error ${project}`);

    if (project === "mobile-390") {
      await captureQaScreenshot(page, "scr-05-converter-error-390.jpg");
    } else if (project === "mobile-360") {
      await captureQaScreenshot(page, "scr-05-converter-error-360.jpg");
    }

    expect(guards.hydrationErrors).toEqual([]);
    expect(guards.consoleErrors.filter((e) => !isExpectedHttpStatusConsoleNoise(e))).toEqual([]);
    expect(guards.pageErrors).toEqual([]);
  });

  test("SCR-06 (/ngay-le/2026?includeMonthly=1, /ngay-le/2030 & empty state): Long Vietnamese holiday text, badge variants, filter pills & banners", async ({
    page,
  }, testInfo) => {
    const vw = getViewportWidth(testInfo);
    const project = testInfo.project.name;
    const guards = attachNetworkAndConsoleGuards(page);

    // 1. /ngay-le/2026?includeMonthly=1
    const res2026 = await page.goto("/ngay-le/2026?includeMonthly=1", {
      waitUntil: "networkidle",
    });
    expect(res2026?.status()).toBe(200);
    await expect(page.locator("[data-lv-screen='SCR-06']")).toBeVisible();
    await assertBeVietnamProLoaded(page, `SCR-06 2026 ${project}`);
    expect(guards.externalFontRequests).toEqual([]);

    // Verify key badge variants present in 2026 with includeMonthly=1
    await expect(page.locator("[data-holiday-variant='official-day-off']").first()).toBeVisible();
    await expect(page.locator("[data-holiday-variant='commemoration']").first()).toBeVisible();
    await expect(page.locator("[data-holiday-variant='tradition']").first()).toBeVisible();
    await expect(page.locator("[data-holiday-variant='monthly-observance']").first()).toBeVisible();
    await expect(page.locator("[data-holiday-variant='annotate-swap']").first()).toBeVisible();
    await expect(
      page.locator('a.lv-holidays-item-card[href="/lich-ngay/2026-08-22"]'),
    ).toContainText("Ngày làm việc (Hoán đổi)");

    // DEF-Q05-03 regression: date pill renders single unbroken line (no "01/01" + "/2026" break)
    const datePillWrapped = await page.evaluate(() => {
      const firstDate = document.querySelector<HTMLElement>(".lv-holidays-item-card__date");
      if (!firstDate) {
        return false;
      }
      return (
        firstDate.scrollWidth > firstDate.clientWidth + 1 ||
        firstDate.getBoundingClientRect().height > 44
      );
    });
    expect(datePillWrapped, `Holiday date pill should not wrap mid-date at ${project}`).toBe(false);

    await assertNoSiblingOverlap(
      page,
      ".lv-holidays-filters",
      "[data-lv-filter-category]",
      `SCR-06 filter pills ${project}`,
    );
    await assertNoClippedPrimaryElements(page, `SCR-06 cards ${project}`, [
      ".lv-holidays-item-card",
      "[data-lv-filter-category]",
    ]);
    await assertMotifVisibility(page, vw, `SCR-06 ${project}`);
    await assertCommonShellGeometry(page, vw, `SCR-06 2026 ${project}`);

    if (project === "desktop-1440") {
      await captureQaScreenshot(page, "scr-06-holidays-1440.jpg");
    } else if (project === "mobile-390") {
      await captureQaScreenshot(page, "scr-06-holidays-390.jpg");
    }

    // 2. /ngay-le/2030 warning banner for missing official overrides
    const res2030 = await page.goto("/ngay-le/2030", { waitUntil: "networkidle" });
    expect(res2030?.status()).toBe(200);
    await expect(page.locator("[data-lv-holidays-banner='no-official-overrides']")).toBeVisible();
    await assertCommonShellGeometry(page, vw, `SCR-06 2030 ${project}`);

    if (project === "mobile-360") {
      await captureQaScreenshot(page, "scr-06-holidays-2030-360.jpg");
    }

    // 3. Empty state visual verification
    await page.goto("/ngay-le/2026?category=commemoration", { waitUntil: "networkidle" });
    let returnEmpty = true;
    await page.route("**/api/v1/calendar/holidays/2026*", async (route) => {
      if (returnEmpty) {
        returnEmpty = false;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            data: { year: 2026, occurrences: [], hasOfficialOverridesForYear: true },
            meta: {
              rulesVersion: "v2026.2",
              engineVersion: "1.0.0",
              timezone: "Asia/Ho_Chi_Minh",
              supportedRange: { minSolarYear: 1901, maxSolarYear: 2100 },
              verifiedRange: { minSolarYear: 1901, maxSolarYear: 2100 },
              requestId: "req-q05-empty",
            },
          }),
        });
        return;
      }
      await route.fallback();
    });

    await page.locator("[data-lv-holidays-toggle='include-monthly']").check();
    await expect(page.locator("[data-lv-holidays-state='empty']")).toBeVisible();
    await assertCommonShellGeometry(page, vw, `SCR-06 Empty ${project}`);
    if (project === "mobile-390") {
      await captureQaScreenshot(page, "scr-06-holidays-empty-390.jpg");
    }
    await page.unroute("**/api/v1/calendar/holidays/2026*");

    expect(guards.hydrationErrors).toEqual([]);
    expect(guards.consoleErrors).toEqual([]);
    expect(guards.pageErrors).toEqual([]);
  });

  test("SCR-07 (/gioi-thieu, /chinh-sach, 404 invalid & out-of-range): Support prose, source table/cards, hidden breadcrumb on errors", async ({
    page,
  }, testInfo) => {
    const vw = getViewportWidth(testInfo);
    const project = testInfo.project.name;
    const guards = attachNetworkAndConsoleGuards(page);

    // 1. /gioi-thieu
    const resAbout = await page.goto("/gioi-thieu", { waitUntil: "networkidle" });
    expect(resAbout?.status()).toBe(200);
    await expect(page.locator("[data-lv-screen='SCR-07']")).toBeVisible();
    await assertBeVietnamProLoaded(page, `SCR-07 About ${project}`);
    expect(guards.externalFontRequests).toEqual([]);
    if (vw >= 1024) {
      await expect(page.locator(".lv-desktop-nav__link[aria-current='page']")).toHaveCount(0);
    }
    await assertCommonShellGeometry(page, vw, `SCR-07 About ${project}`);

    if (project === "desktop-1440") {
      await captureQaScreenshot(page, "scr-07-about-1440.jpg");
    } else if (project === "mobile-360") {
      await captureQaScreenshot(page, "scr-07-about-360.jpg");
    }

    // 2. /chinh-sach
    const resPolicy = await page.goto("/chinh-sach", { waitUntil: "networkidle" });
    expect(resPolicy?.status()).toBe(200);
    await expect(page.locator("[data-lv-screen='SCR-07']")).toBeVisible();
    if (vw >= 1024) {
      await expect(page.locator(".lv-desktop-nav__link[aria-current='page']")).toHaveCount(0);
    }
    await assertCommonShellGeometry(page, vw, `SCR-07 Policy ${project}`);

    if (project === "desktop-1440") {
      await captureQaScreenshot(page, "scr-07-policy-1440.jpg");
    }

    // 3. 404 Invalid date: /lich-ngay/2026-02-31
    const res404 = await page.goto("/lich-ngay/2026-02-31", { waitUntil: "networkidle" });
    expect(res404?.status()).toBe(404);
    await expect(page.locator("[data-lv-screen='SCR-07']")).toBeVisible();
    await expect(page.locator(".lv-breadcrumb")).toHaveCount(0);
    if (vw >= 1024) {
      await expect(page.locator(".lv-desktop-nav__link[aria-current='page']")).toHaveCount(0);
    }
    await assertCommonShellGeometry(page, vw, `SCR-07 404 Invalid ${project}`);

    if (project === "mobile-390") {
      await captureQaScreenshot(page, "scr-07-error404-390.jpg");
    }

    // 4. 404 Out-of-range: /lich-ngay/1850-01-01
    const resOor = await page.goto("/lich-ngay/1850-01-01", { waitUntil: "networkidle" });
    expect(resOor?.status()).toBe(404);
    await expect(page.locator("[data-lv-screen='SCR-07']")).toBeVisible();
    await expect(page.locator(".lv-breadcrumb")).toHaveCount(0);
    // DEF-Q05-02 regression: DateNavigator trigger label inside 404 out-of-range card fits cleanly without ellipsis
    const oorLabelTruncated = await page.evaluate(() => {
      const label = document.querySelector<HTMLElement>(".lv-date-nav__trigger-label");
      return label ? label.scrollWidth > label.clientWidth + 1 : false;
    });
    expect(
      oorLabelTruncated,
      `DateNavigator label in Out-of-Range card truncated at ${project}`,
    ).toBe(false);
    await assertCommonShellGeometry(page, vw, `SCR-07 404 OutOfRange ${project}`);

    if (project === "mobile-360") {
      await captureQaScreenshot(page, "scr-07-outofrange-360.jpg");
    }

    expect(guards.hydrationErrors).toEqual([]);
    expect(guards.consoleErrors.filter((e) => !isExpectedHttpStatusConsoleNoise(e))).toEqual([]);
    expect(guards.pageErrors).toEqual([]);
  });

  test("SCR-00 Mobile Drawer (< 1024px): Drawer opens cleanly with 5 MVP + 2 support items, touch targets >= 44px, no overflow", async ({
    page,
  }, testInfo) => {
    const vw = getViewportWidth(testInfo);
    const project = testInfo.project.name;

    test.skip(vw >= 1024, "MobileNavDrawer only renders below 1024px");

    const guards = attachNetworkAndConsoleGuards(page);
    const res = await page.goto("/", { waitUntil: "networkidle" });
    expect(res?.status()).toBe(200);

    const trigger = page.locator("#lv-mobile-menu-trigger");
    await expect(trigger).toBeVisible();
    await trigger.click();

    const drawer = page.locator("#lv-mobile-drawer");
    await expect(drawer).toBeVisible();

    const drawerLinks = drawer.locator(".lv-drawer__link");
    await expect(drawerLinks).toHaveCount(7);

    // Drawer fits within viewport and every link meets touch target >= 44px
    const drawerMetrics = await drawer.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const links = Array.from(el.querySelectorAll<HTMLElement>(".lv-drawer__link")).map((a) => ({
        text: a.innerText.trim(),
        height: Math.round(a.getBoundingClientRect().height),
      }));
      return {
        width: rect.width,
        right: rect.right,
        vw: window.innerWidth,
        links,
      };
    });

    expect(drawerMetrics.width).toBeLessThanOrEqual(drawerMetrics.vw);
    expect(drawerMetrics.right).toBeLessThanOrEqual(drawerMetrics.vw + 1);
    for (const link of drawerMetrics.links) {
      expect(
        link.height,
        `Drawer link "${link.text}" height must be >= 44px at ${project}`,
      ).toBeGreaterThanOrEqual(44);
    }

    await assertNoSiblingOverlap(
      page,
      "#lv-mobile-drawer",
      ".lv-drawer__link",
      `SCR-00 drawer ${project}`,
    );

    if (project === "mobile-360") {
      await captureQaScreenshot(page, "scr-00-drawer-360.jpg", { fullPage: false });
    } else if (project === "mobile-390") {
      await captureQaScreenshot(page, "scr-00-drawer-390.jpg", { fullPage: false });
    }

    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);

    expect(guards.hydrationErrors).toEqual([]);
    expect(guards.consoleErrors).toEqual([]);
    expect(guards.pageErrors).toEqual([]);
  });

  test("Zoom 200% (Text-only 32px root & Viewport Reflow 640px/720px): zero horizontal overflow, no clipping or overlap", async ({
    browser,
  }, testInfo) => {
    // Run the Zoom 200% suite once under desktop-1440 to avoid 5x duplicate execution
    test.skip(testInfo.project.name !== "desktop-1440", "Zoom 200% runs under desktop-1440");

    const routes = [
      {
        path: "/",
        label: "SCR-01 Home",
        textShot: "zoom-200-text-home-1440.jpg",
        reflowShot: "zoom-200-reflow-home-720.jpg",
      },
      { path: "/lich-ngay/2026-02-17", label: "SCR-02 Day Tet" },
      {
        path: "/lich-thang/2026/03",
        label: "SCR-03 Month",
        textShot: "zoom-200-text-month-1440.jpg",
        reflowShot: "zoom-200-reflow-month-640.jpg",
      },
      { path: "/lich-nam/2026", label: "SCR-04 Year" },
      { path: "/doi-ngay-am-duong", label: "SCR-05 Converter" },
      { path: "/ngay-le/2026", label: "SCR-06 Holidays" },
      { path: "/gioi-thieu", label: "SCR-07 About" },
    ] as const;

    // Part A: Text-only Zoom 200% (root font-size: 32px at 1440×900)
    const textZoomCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      locale: "vi-VN",
      timezoneId: "Asia/Ho_Chi_Minh",
    });
    const textPage = await textZoomCtx.newPage();
    const textGuards = attachNetworkAndConsoleGuards(textPage);

    try {
      for (const route of routes) {
        const res = await textPage.goto(route.path, { waitUntil: "networkidle" });
        expect(res?.status()).toBe(200);
        await textPage.addStyleTag({ content: "html { font-size: 200% !important; }" });
        await assertNoHorizontalOverflow(textPage, `Text-200% ${route.label}`);
        // DEF-Q05-02 regression: DateNavigator trigger label remains visible and unclipped at 200% text zoom
        const triggerLabelHidden = await textPage.evaluate(() => {
          const label = document.querySelector<HTMLElement>(".lv-date-nav__trigger-label");
          if (!label) {
            return false;
          }
          const rect = label.getBoundingClientRect();
          return rect.width < 60 || label.scrollWidth > label.clientWidth + 1;
        });
        expect(
          triggerLabelHidden,
          `DateNavigator label crushed/truncated at Text-200% ${route.label}`,
        ).toBe(false);
        await assertNoClippedPrimaryElements(textPage, `Text-200% ${route.label}`, [
          "header a",
          "main h1",
          "main .lv-btn",
          "footer a",
        ]);
        await assertNoSiblingOverlap(
          textPage,
          ".lv-footer__nav",
          ".lv-footer__link",
          `Text-200% footer ${route.label}`,
        );
        if ("textShot" in route && route.textShot) {
          await captureQaScreenshot(textPage, route.textShot);
        }
      }
      expect(textGuards.hydrationErrors).toEqual([]);
      expect(textGuards.consoleErrors).toEqual([]);
      expect(textGuards.pageErrors).toEqual([]);
    } finally {
      await textZoomCtx.close();
    }

    // Part B: Viewport Reflow Zoom 200% (1440×900 @ 200% => 720×450; 1280×720 @ 200% => 640×360)
    for (const reflowVp of [
      { width: 720, height: 900, tag: "720px (1440@200%)" },
      { width: 640, height: 720, tag: "640px (1280@200%)" },
    ] as const) {
      const reflowCtx = await browser.newContext({
        viewport: { width: reflowVp.width, height: reflowVp.height },
        locale: "vi-VN",
        timezoneId: "Asia/Ho_Chi_Minh",
      });
      const reflowPage = await reflowCtx.newPage();
      const reflowGuards = attachNetworkAndConsoleGuards(reflowPage);

      try {
        for (const route of routes) {
          const res = await reflowPage.goto(route.path, { waitUntil: "networkidle" });
          expect(res?.status()).toBe(200);
          // Mobile/tablet drawer header must be active below 1024px
          await expect(reflowPage.locator("#lv-mobile-menu-trigger")).toBeVisible();
          await assertNoHorizontalOverflow(reflowPage, `Reflow-${reflowVp.tag} ${route.label}`);
          await assertCommonShellGeometry(
            reflowPage,
            reflowVp.width,
            `Reflow-${reflowVp.tag} ${route.label}`,
          );
          if (reflowVp.width === 720 && route.path === "/") {
            await captureQaScreenshot(reflowPage, "zoom-200-reflow-home-720.jpg");
          }
          if (reflowVp.width === 640 && route.path === "/lich-thang/2026/03") {
            await captureQaScreenshot(reflowPage, "zoom-200-reflow-month-640.jpg");
          }
        }
        expect(reflowGuards.hydrationErrors).toEqual([]);
        expect(reflowGuards.consoleErrors).toEqual([]);
        expect(reflowGuards.pageErrors).toEqual([]);
      } finally {
        await reflowCtx.close();
      }
    }
  });
});
