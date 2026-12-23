import fs from "node:fs";
import path from "node:path";
import { expect, test, type APIRequestContext, type Page, type TestInfo } from "@playwright/test";

interface SolarDateDto {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

interface LunarDateDto {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly isLeapMonth: boolean;
}

interface TodayApiPayload {
  readonly data: {
    readonly solar: SolarDateDto;
    readonly lunar: LunarDateDto;
    readonly weekday: number;
    readonly isToday: boolean;
    readonly rulesVersion: string;
  };
  readonly meta: {
    readonly rulesVersion: string;
    readonly engineVersion: string;
    readonly timezone: string;
    readonly requestId: string;
  };
}

interface ClockRolloverFixture {
  readonly id: string;
  readonly input: {
    readonly utcInstantIso: string;
    readonly hostTimezones: readonly string[];
  };
  readonly expected: {
    readonly ok: true;
    readonly data: SolarDateDto;
  };
  readonly sourceIds: readonly string[];
  readonly status: string;
}

interface FetchObservation {
  readonly url: string;
  readonly cache: string | null;
}

const CLOCK_FIXTURE_PATH = path.resolve(
  __dirname,
  "../../../../packages/calendar-engine/tests/fixtures/grid-year-clock.json",
);

const BROWSER_TIMEZONES = ["Asia/Ho_Chi_Minh", "UTC", "America/Los_Angeles", "Asia/Tokyo"] as const;

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function formatSolarIso(solar: SolarDateDto): string {
  return `${String(solar.year).padStart(4, "0")}-${pad2(solar.month)}-${pad2(solar.day)}`;
}

function formatSolarDdMmYyyy(solar: SolarDateDto): string {
  return `${pad2(solar.day)}/${pad2(solar.month)}/${String(solar.year).padStart(4, "0")}`;
}

function formatLunarDayMonthLabel(lunar: LunarDateDto): string {
  const leapSuffix = lunar.isLeapMonth ? " nhuận" : "";
  return `Ngày ${pad2(lunar.day)} tháng ${pad2(lunar.month)}${leapSuffix}`;
}

function addSolarDaysSimple(solar: SolarDateDto, deltaDays: number): SolarDateDto {
  const dt = new Date(Date.UTC(solar.year, solar.month - 1, solar.day + deltaDays));
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
  };
}

/**
 * Computes the exact UTC epoch millisecond of the next `00:00:00 Asia/Ho_Chi_Minh`
 * following `vnToday` (`UTC+7`, no DST => `vnToday` at `17:00:00Z`).
 */
function computeNextVnMidnightUtcMs(vnToday: SolarDateDto): number {
  return Date.UTC(vnToday.year, vnToday.month - 1, vnToday.day, 17, 0, 0);
}

function resolveVnSolarFromUtcInstant(utcIso: string): SolarDateDto {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const [yStr, mStr, dStr] = formatter.format(new Date(utcIso)).split("-");
  return {
    year: Number(yStr),
    month: Number(mStr),
    day: Number(dStr),
  };
}

function loadIndependentClockRolloverFixtures(): readonly ClockRolloverFixture[] {
  const raw = fs.readFileSync(CLOCK_FIXTURE_PATH, "utf8");
  const parsed = JSON.parse(raw) as { cases: readonly unknown[] };
  const requiredIds = new Set([
    "FIX-CLOCK-ROLLOVER-BEFORE",
    "FIX-CLOCK-ROLLOVER-AFTER",
    "FIX-CLOCK-ROLLOVER-NEWYEAR",
  ]);
  const fixtures = parsed.cases.filter(
    (entry): entry is ClockRolloverFixture =>
      typeof entry === "object" &&
      entry !== null &&
      "id" in entry &&
      typeof (entry as { id?: unknown }).id === "string" &&
      requiredIds.has((entry as { id: string }).id),
  );
  if (fixtures.length !== 3) {
    throw new Error(`Expected 3 clock rollover fixtures, found ${fixtures.length}`);
  }
  return fixtures;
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

function attachRuntimeGuards(page: Page): {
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

async function assertNoHorizontalOverflow(page: Page): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Horizontal overflow detected: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`,
  ).toBeLessThanOrEqual(metrics.innerWidth);
}

async function installFetchObserver(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __lvFetchLog?: Array<{ url: string; cache: string | null }> };
    w.__lvFetchLog = [];
    const originalFetch = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const url =
        typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      w.__lvFetchLog?.push({
        url,
        cache: init?.cache ?? null,
      });
      return originalFetch(input, init);
    };
  });
}

async function readTodayFetchObservations(page: Page): Promise<readonly FetchObservation[]> {
  return page.evaluate(() => {
    const w = window as unknown as { __lvFetchLog?: Array<{ url: string; cache: string | null }> };
    return (w.__lvFetchLog ?? []).filter((entry) => entry.url.includes("/api/v1/calendar/today"));
  });
}

function parseCacheControlDirectives(headerValue: string | null): Map<string, string | true> {
  const map = new Map<string, string | true>();
  if (!headerValue) {
    return map;
  }
  for (const part of headerValue.split(",")) {
    const trimmed = part.trim().toLowerCase();
    if (!trimmed) {
      continue;
    }
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) {
      map.set(trimmed, true);
    } else {
      map.set(trimmed.slice(0, eqIndex).trim(), trimmed.slice(eqIndex + 1).trim());
    }
  }
  return map;
}

function assertNotCachedPastMidnight(cacheControl: string | null, maxAllowedEdgeTtl: number): void {
  expect(cacheControl, "Cache-Control header must be present").toBeTruthy();
  const directives = parseCacheControlDirectives(cacheControl);

  if (directives.has("no-store")) {
    return;
  }

  const sMaxAgeRaw = directives.get("s-maxage");
  const maxAgeRaw = directives.get("max-age");
  expect(typeof sMaxAgeRaw).toBe("string");
  expect(typeof maxAgeRaw).toBe("string");

  const sMaxAge = Number(sMaxAgeRaw);
  const maxAge = Number(maxAgeRaw);
  expect(Number.isFinite(sMaxAge)).toBe(true);
  expect(Number.isFinite(maxAge)).toBe(true);
  expect(sMaxAge).toBeGreaterThanOrEqual(0);
  expect(sMaxAge).toBeLessThanOrEqual(maxAllowedEdgeTtl);
  expect(maxAge).toBeGreaterThanOrEqual(0);
  expect(maxAge).toBeLessThanOrEqual(sMaxAge);
}

async function fetchLiveTodayApi(request: APIRequestContext): Promise<{
  readonly payload: TodayApiPayload;
  readonly cacheControl: string | null;
  readonly robotsTag: string | null;
  readonly requestId: string | null;
}> {
  const res = await request.get("/api/v1/calendar/today");
  expect(res.status()).toBe(200);
  const payload = (await res.json()) as TodayApiPayload;
  return {
    payload,
    cacheControl: res.headers()["cache-control"] ?? null,
    robotsTag: res.headers()["x-robots-tag"] ?? null,
    requestId: res.headers()["x-request-id"] ?? null,
  };
}

function resolveEffectiveRevalidateToken(): string | null {
  const raw = process.env.INTERNAL_REVALIDATE_TOKEN?.trim();
  if (!raw || raw.length < 16) {
    return null;
  }
  if (process.env.APP_ENV !== "local" && raw.startsWith("CHANGE_ME")) {
    return null;
  }
  return raw;
}

test.describe("Q04 — Timezone, Midnight Rollover & Cache Matrix (TC-001, TC-021)", () => {
  test("TC-001: Home (/) and /api/v1/calendar/today match identically across 4 browser timezones with 0 hydration errors", async ({
    browser,
    request,
  }, testInfo) => {
    const baseOptions = buildProjectContextOptions(testInfo);
    const liveToday = await fetchLiveTodayApi(request);
    const expectedSolar = liveToday.payload.data.solar;
    const expectedLunar = liveToday.payload.data.lunar;
    const expectedIso = formatSolarIso(expectedSolar);
    const expectedDdMmYyyy = formatSolarDdMmYyyy(expectedSolar);
    const expectedLunarPrefix = formatLunarDayMonthLabel(expectedLunar);
    const expectedRulesVersion = liveToday.payload.meta.rulesVersion;

    // /api/v1/calendar/today must never be cached beyond 300s or past Vietnam midnight
    assertNotCachedPastMidnight(liveToday.cacheControl, 300);
    expect(liveToday.robotsTag).toBe("noindex, nofollow");
    expect(liveToday.requestId).toMatch(/^req-/);

    const contexts = await Promise.all(
      BROWSER_TIMEZONES.map((tz) =>
        browser.newContext({
          ...baseOptions,
          timezoneId: tz,
        }),
      ),
    );

    try {
      const results = await Promise.all(
        contexts.map(async (context, index) => {
          const tz = BROWSER_TIMEZONES[index]!;
          const page = await context.newPage();
          const guards = attachRuntimeGuards(page);

          const response = await page.goto("/", { waitUntil: "networkidle" });
          expect(response, `SSR response for ${tz}`).not.toBeNull();
          expect(response?.status()).toBe(200);

          const homeCacheControl = response?.headers()["cache-control"] ?? null;
          expect(homeCacheControl, `Home Cache-Control for ${tz}`).toBeTruthy();
          expect(homeCacheControl).toMatch(/no-store|no-cache|max-age=0/i);

          // Verify SSR & hydrated DOM show exact same Vietnam civil & lunar date
          const heroHeading = page.locator(".lv-day-hero__heading");
          await expect(heroHeading).toContainText(expectedDdMmYyyy);
          await expect(page.locator("[data-lv-screen='SCR-01']")).toContainText(
            expectedLunarPrefix,
          );
          await expect(page.locator(`a[href='/lich-ngay/${expectedIso}']`).first()).toBeVisible();
          await expect(page.locator(".lv-home-source-note")).toContainText(
            `Phiên bản quy tắc: ${expectedRulesVersion}`,
          );

          // Verify browser-context /api/v1/calendar/today matches SSR 100%
          const apiInBrowser = await page.evaluate(async () => {
            const res = await fetch("/api/v1/calendar/today", { cache: "no-store" });
            return {
              status: res.status,
              cacheControl: res.headers.get("cache-control"),
              body: (await res.json()) as TodayApiPayload,
            };
          });
          expect(apiInBrowser.status).toBe(200);
          expect(apiInBrowser.body.data.solar).toEqual(expectedSolar);
          expect(apiInBrowser.body.data.lunar).toEqual(expectedLunar);
          expect(apiInBrowser.body.meta.rulesVersion).toBe(expectedRulesVersion);
          assertNotCachedPastMidnight(apiInBrowser.cacheControl, 300);

          await assertNoHorizontalOverflow(page);

          return {
            tz,
            heroText: (await heroHeading.textContent())?.trim() ?? "",
            guards,
          };
        }),
      );

      // All 4 browser timezones must produce identical hero date strings and 0 runtime/hydration errors
      const uniqueHeroTexts = new Set(results.map((r) => r.heroText));
      expect(uniqueHeroTexts.size).toBe(1);
      for (const item of results) {
        expect(item.guards.hydrationErrors, `Hydration errors in ${item.tz}`).toEqual([]);
        expect(item.guards.consoleErrors, `Console errors in ${item.tz}`).toEqual([]);
        expect(item.guards.pageErrors, `Page errors in ${item.tz}`).toEqual([]);
      }
    } finally {
      await Promise.all(contexts.map((ctx) => ctx.close()));
    }
  });

  test("TC-021: HomeMidnightSync rolls over after 00:00:00 VN across non-VN browser TZs and matches independent clock fixtures", async ({
    browser,
    request,
  }, testInfo) => {
    // 1. Verify all 3 independent rollover fixtures from packages/calendar-engine/tests/fixtures/grid-year-clock.json
    const clockFixtures = loadIndependentClockRolloverFixtures();
    for (const fixture of clockFixtures) {
      expect(fixture.status).toBe("verified");
      expect(resolveVnSolarFromUtcInstant(fixture.input.utcInstantIso)).toEqual(
        fixture.expected.data,
      );

      const iso = formatSolarIso(fixture.expected.data);
      const dayRes = await request.get(`/api/v1/calendar/days/${iso}`);
      expect(dayRes.status()).toBe(200);
      const dayJson = (await dayRes.json()) as {
        data: { solar: SolarDateDto; lunar: LunarDateDto };
      };
      expect(dayJson.data.solar).toEqual(fixture.expected.data);
      expect(dayJson.data.lunar.month).toBeGreaterThanOrEqual(1);
      expect(dayJson.data.lunar.month).toBeLessThanOrEqual(12);
    }

    // 2. Simulate 23:59:50 VN -> 00:00:05 VN in America/Los_Angeles and UTC browser contexts
    const liveToday = await fetchLiveTodayApi(request);
    const todaySolar = liveToday.payload.data.solar;
    const todayDdMmYyyy = formatSolarDdMmYyyy(todaySolar);
    const tomorrowSolar = addSolarDaysSimple(todaySolar, 1);
    const nextVnMidnightUtcMs = computeNextVnMidnightUtcMs(todaySolar);
    const baseOptions = buildProjectContextOptions(testInfo);

    for (const tz of ["America/Los_Angeles", "UTC"] as const) {
      const context = await browser.newContext({
        ...baseOptions,
        timezoneId: tz,
      });

      try {
        const page = await context.newPage();
        const guards = attachRuntimeGuards(page);
        await installFetchObserver(page);

        let todayApiHits = 0;
        const rscRefreshResponses: number[] = [];

        await page.route("**/api/v1/calendar/today", async (route) => {
          todayApiHits += 1;
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            headers: {
              "Cache-Control": "public, max-age=0, s-maxage=300, must-revalidate",
              "X-Robots-Tag": "noindex, nofollow",
            },
            body: JSON.stringify({
              data: {
                ...liveToday.payload.data,
                solar: tomorrowSolar,
                isToday: true,
              },
              meta: liveToday.payload.meta,
            }),
          });
        });

        page.on("response", (res) => {
          const req = res.request();
          const url = new URL(req.url());
          if (url.pathname === "/" && req.headers()["rsc"] === "1") {
            rscRefreshResponses.push(res.status());
          }
        });

        // Freeze initial clock at 23:59:50 Asia/Ho_Chi_Minh (10s before VN midnight)
        await page.clock.install({ time: nextVnMidnightUtcMs - 10_000 });
        await page.goto("/", { waitUntil: "networkidle" });

        await expect(page.locator(".lv-day-hero__heading")).toContainText(todayDdMmYyyy);
        expect(todayApiHits, `Before midnight (${tz}) should not call /today`).toBe(0);

        // Advance to 23:59:55 VN and trigger focus/visibilitychange -> still before midnight => 0 calls
        await page.clock.fastForward(5_000);
        await page.evaluate(() => {
          window.dispatchEvent(new Event("focus"));
          document.dispatchEvent(new Event("visibilitychange"));
        });
        expect(todayApiHits, `At 23:59:55 VN (${tz}) should not refresh prematurely`).toBe(0);
        expect(rscRefreshResponses).toHaveLength(0);

        // Cross 00:00:00 VN -> 00:00:05 VN (past 1.5s + max 2s jitter)
        await page.clock.fastForward(10_000);

        await expect
          .poll(() => todayApiHits, {
            message: `HomeMidnightSync should poll /api/v1/calendar/today after 00:00:00 VN in ${tz}`,
          })
          .toBeGreaterThanOrEqual(1);

        const fetchObs = await readTodayFetchObservations(page);
        expect(fetchObs.length).toBeGreaterThanOrEqual(1);
        expect(fetchObs[0]?.cache).toBe("no-store");

        await expect
          .poll(() => rscRefreshResponses.length, {
            message: `HomeMidnightSync should trigger router.refresh() RSC request in ${tz}`,
          })
          .toBeGreaterThanOrEqual(1);
        expect(rscRefreshResponses[0]).toBe(200);

        expect(guards.hydrationErrors).toEqual([]);
        expect(guards.consoleErrors).toEqual([]);
        expect(guards.pageErrors).toEqual([]);
      } finally {
        await context.close();
      }
    }
  });

  test("TC-021: HomeMidnightSync handles 503 & same-day skew with bounded retries and recovers via online/focus without blanking UI", async ({
    browser,
    request,
  }, testInfo) => {
    const liveToday = await fetchLiveTodayApi(request);
    const todaySolar = liveToday.payload.data.solar;
    const todayDdMmYyyy = formatSolarDdMmYyyy(todaySolar);
    const tomorrowSolar = addSolarDaysSimple(todaySolar, 1);
    const nextVnMidnightUtcMs = computeNextVnMidnightUtcMs(todaySolar);
    const baseOptions = buildProjectContextOptions(testInfo);

    const context = await browser.newContext({
      ...baseOptions,
      timezoneId: "America/Los_Angeles",
    });

    try {
      const page = await context.newPage();
      const guards = attachRuntimeGuards(page);
      await installFetchObserver(page);

      let apiCalls = 0;
      let allowTomorrow = false;
      const rscRefreshResponses: number[] = [];

      await page.route("**/api/v1/calendar/today", async (route) => {
        apiCalls += 1;

        if (!allowTomorrow) {
          // Call 2 simulates clock skew (same-day 200); calls 1, 3, 4 simulate 503 outage
          if (apiCalls === 2) {
            await route.fulfill({
              status: 200,
              contentType: "application/json",
              body: JSON.stringify(liveToday.payload),
            });
            return;
          }

          await route.fulfill({
            status: 503,
            contentType: "application/json",
            headers: { "Cache-Control": "no-store, must-revalidate" },
            body: JSON.stringify({
              error: {
                code: "DATA_UNAVAILABLE",
                message: "Dữ liệu quy tắc lịch tạm thời chưa sẵn sàng.",
              },
              meta: { requestId: `req-q04-retry-${apiCalls}` },
            }),
          });
          return;
        }

        await route.fulfill({
          status: 200,
          contentType: "application/json",
          headers: { "Cache-Control": "no-store, must-revalidate" },
          body: JSON.stringify({
            data: {
              ...liveToday.payload.data,
              solar: tomorrowSolar,
              isToday: true,
            },
            meta: liveToday.payload.meta,
          }),
        });
      });

      page.on("response", (res) => {
        const req = res.request();
        const url = new URL(req.url());
        if (url.pathname === "/" && req.headers()["rsc"] === "1") {
          rscRefreshResponses.push(res.status());
        }
      });

      await page.clock.install({ time: nextVnMidnightUtcMs - 10_000 });
      await page.goto("/", { waitUntil: "networkidle" });
      await expect(page.locator(".lv-day-hero__heading")).toContainText(todayDdMmYyyy);

      // 1. Cross midnight -> Call 1 (503)
      await page.clock.fastForward(15_000);
      await expect.poll(() => apiCalls).toBe(1);
      await expect(page.locator(".lv-day-hero__heading")).toContainText(todayDdMmYyyy);
      expect(rscRefreshResponses).toHaveLength(0);

      // 2. Retry #1 after 15s -> Call 2 (same-day 200)
      await page.clock.fastForward(15_000);
      await expect.poll(() => apiCalls).toBe(2);
      await expect(page.locator(".lv-day-hero__heading")).toContainText(todayDdMmYyyy);
      expect(rscRefreshResponses).toHaveLength(0);

      // 3. Retry #2 after 30s -> Call 3 (503)
      await page.clock.fastForward(30_000);
      await expect.poll(() => apiCalls).toBe(3);

      // 4. Retry #3 after 60s -> Call 4 (503) — MAX_MIDNIGHT_AUTO_RETRIES=3 reached
      await page.clock.fastForward(60_000);
      await expect.poll(() => apiCalls).toBe(4);

      // 5. Advance another 120s -> verify bounded retry stops (still 4 calls, UI content intact)
      await page.clock.fastForward(120_000);
      expect(apiCalls).toBe(4);
      await expect(page.locator(".lv-day-hero__heading")).toContainText(todayDdMmYyyy);
      expect(rscRefreshResponses).toHaveLength(0);

      // 6. Recover via online event -> Call 5 succeeds with tomorrowSolar and triggers router.refresh()
      allowTomorrow = true;
      await page.evaluate(() => {
        window.dispatchEvent(new Event("online"));
      });

      await expect.poll(() => apiCalls).toBe(5);
      await expect.poll(() => rscRefreshResponses.length).toBeGreaterThanOrEqual(1);
      expect(rscRefreshResponses[0]).toBe(200);

      const fetchObs = await readTodayFetchObservations(page);
      expect(fetchObs).toHaveLength(5);
      for (const obs of fetchObs) {
        expect(obs.cache).toBe("no-store");
      }

      // Page must never crash or suffer hydration mismatch
      expect(guards.hydrationErrors).toEqual([]);
      expect(guards.pageErrors).toEqual([]);
    } finally {
      await context.close();
    }
  });

  test("Fixed dates invariance: Day, Month, and Year routes stay pinned across VN midnight in non-VN timezones", async ({
    browser,
    request,
  }, testInfo) => {
    const liveToday = await fetchLiveTodayApi(request);
    const nextVnMidnightUtcMs = computeNextVnMidnightUtcMs(liveToday.payload.data.solar);
    const baseOptions = buildProjectContextOptions(testInfo);

    for (const tz of ["America/Los_Angeles", "Asia/Ho_Chi_Minh"] as const) {
      const context = await browser.newContext({
        ...baseOptions,
        timezoneId: tz,
      });

      try {
        const page = await context.newPage();
        const guards = attachRuntimeGuards(page);

        await page.clock.install({ time: nextVnMidnightUtcMs - 10_000 });

        // Fixed Day route: /lich-ngay/2026-02-17
        await page.goto("/lich-ngay/2026-02-17", { waitUntil: "networkidle" });
        await expect(page.locator("h1")).toContainText("17/02/2026");
        await page.clock.fastForward(20_000);
        await page.reload({ waitUntil: "networkidle" });
        expect(new URL(page.url()).pathname).toBe("/lich-ngay/2026-02-17");
        await expect(page.locator("h1")).toContainText("17/02/2026");
        await expect(page.locator("[data-lv-screen='SCR-02']")).toContainText(
          "Ngày 01 tháng 01 năm 2026",
        );
        await assertNoHorizontalOverflow(page);

        // Fixed Month route: /lich-thang/2026/02
        await page.goto("/lich-thang/2026/02", { waitUntil: "networkidle" });
        await expect(page.locator("h1")).toContainText("Lịch tháng 02 năm 2026");
        await page.clock.fastForward(20_000);
        await page.reload({ waitUntil: "networkidle" });
        expect(new URL(page.url()).pathname).toBe("/lich-thang/2026/02");
        await expect(page.locator("h1")).toContainText("Lịch tháng 02 năm 2026");
        await assertNoHorizontalOverflow(page);

        // Fixed Year route: /lich-nam/2026
        await page.goto("/lich-nam/2026", { waitUntil: "networkidle" });
        await expect(page.locator("h1")).toContainText("Lịch năm 2026");
        await page.clock.fastForward(20_000);
        await page.reload({ waitUntil: "networkidle" });
        expect(new URL(page.url()).pathname).toBe("/lich-nam/2026");
        await expect(page.locator("h1")).toContainText("Lịch năm 2026");
        await assertNoHorizontalOverflow(page);

        expect(guards.hydrationErrors, `Hydration errors in ${tz}`).toEqual([]);
        expect(guards.consoleErrors, `Console errors in ${tz}`).toEqual([]);
        expect(guards.pageErrors, `Page errors in ${tz}`).toEqual([]);
      } finally {
        await context.close();
      }
    }
  });

  test("Warm vs Cold cache consistency, Cache-Control matrix (S13/W14), and POST /api/internal/revalidate guard", async ({
    request,
  }) => {
    const liveToday = await fetchLiveTodayApi(request);
    const activeRulesVersion = liveToday.payload.meta.rulesVersion;
    expect(activeRulesVersion).toBe("v2026.2");

    // 1. SSR HTML routes: Cache-Control, X-Robots-Tag (non-prod), and rulesVersion consistency across cold/warm hits
    const ssrRoutes = [
      "/",
      "/lich-ngay/2026-02-17",
      "/lich-thang/2026/02",
      "/lich-nam/2026",
      "/ngay-le/2026",
    ] as const;

    for (const routePath of ssrRoutes) {
      const coldRes = await request.get(routePath);
      const warmRes = await request.get(routePath);
      expect(coldRes.status(), `Cold ${routePath}`).toBe(200);
      expect(warmRes.status(), `Warm ${routePath}`).toBe(200);

      for (const res of [coldRes, warmRes]) {
        const cc = res.headers()["cache-control"] ?? "";
        expect(cc, `Cache-Control on ${routePath}`).toMatch(/no-store|no-cache|max-age=0/i);
        if (process.env.APP_ENV !== "production" || process.env.ALLOW_INDEXING !== "true") {
          expect(res.headers()["x-robots-tag"]).toBe("noindex, nofollow");
        }
        const html = (await res.text()).replace(/<!--[\s\S]*?-->/g, "");
        expect(html).toContain(activeRulesVersion);
        if (routePath === "/" || routePath === "/lich-ngay/2026-02-17") {
          expect(html).toContain(`Phiên bản quy tắc: ${activeRulesVersion}`);
        }
      }
    }

    // 2. API & Healthz Cache-Control, X-Robots-Tag, X-Request-Id matrix
    const historicalApiRoutes = [
      "/api/v1/calendar/days/2026-02-17",
      "/api/v1/calendar/months/2026/02",
      "/api/v1/calendar/meta",
    ] as const;

    for (const apiPath of historicalApiRoutes) {
      const cold = await request.get(apiPath);
      const warm = await request.get(apiPath);
      expect(cold.status(), apiPath).toBe(200);
      expect(warm.status(), apiPath).toBe(200);

      for (const res of [cold, warm]) {
        expect(res.headers()["cache-control"]).toBe(
          "public, max-age=300, s-maxage=3600, stale-while-revalidate=60",
        );
        expect(res.headers()["x-robots-tag"]).toBe("noindex, nofollow");
        expect(res.headers()["x-request-id"]).toMatch(/^req-/);

        const json = (await res.json()) as { meta: { rulesVersion: string } };
        expect(json.meta.rulesVersion).toBe(activeRulesVersion);
      }
    }

    // Future-period endpoints must NEVER receive historical max-age=300 / unbounded s-maxage=3600 across midnight
    const nextYear = liveToday.payload.data.solar.year + 1;
    const futureApiRoutes = [
      `/api/v1/calendar/days/${nextYear}-01-01`,
      `/api/v1/calendar/months/${nextYear}/01`,
      `/api/v1/calendar/month?year=${nextYear}&month=1`,
      `/api/v1/calendar/years/${nextYear}`,
      `/api/v1/calendar/holidays/${nextYear}`,
    ] as const;

    for (const futurePath of futureApiRoutes) {
      const res = await request.get(futurePath);
      expect(res.status(), futurePath).toBe(200);
      const cc = res.headers()["cache-control"] ?? null;
      assertNotCachedPastMidnight(cc, 3600);
      const directives = parseCacheControlDirectives(cc);
      if (!directives.has("no-store")) {
        expect(Number(directives.get("max-age"))).toBeLessThanOrEqual(60);
      }
      expect(res.headers()["x-robots-tag"]).toBe("noindex, nofollow");
      expect(res.headers()["x-request-id"]).toMatch(/^req-/);
    }

    // /healthz
    const healthRes = await request.get("/healthz");
    expect(healthRes.status()).toBe(200);
    expect(healthRes.headers()["cache-control"]).toBe("no-store");
    expect(healthRes.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    const healthJson = (await healthRes.json()) as {
      status: string;
      rulesVersion?: string;
      checks: { engine: string; repository: string };
    };
    expect(healthJson.status).toBe("ok");
    expect(healthJson.rulesVersion).toBe(activeRulesVersion);
    expect(healthJson.checks).toEqual({ engine: "up", repository: "up" });

    // 3. POST /api/internal/revalidate auth & cache-invalidation contract
    const configuredToken = resolveEffectiveRevalidateToken();
    const unauthRes = await request.post("/api/internal/revalidate");
    expect(unauthRes.headers()["cache-control"]).toBe("no-store, must-revalidate");
    expect(unauthRes.headers()["x-robots-tag"]).toBe("noindex, nofollow");

    if (!configuredToken) {
      expect(unauthRes.status()).toBe(503);
      const unauthBody = (await unauthRes.json()) as {
        ok: boolean;
        error: { code: string };
      };
      expect(unauthBody.ok).toBe(false);
      expect(unauthBody.error.code).toBe("REVALIDATE_NOT_CONFIGURED");
    } else {
      expect(unauthRes.status()).toBe(401);
      const unauthBody = (await unauthRes.json()) as {
        ok: boolean;
        error: { code: string };
      };
      expect(unauthBody.ok).toBe(false);
      expect(unauthBody.error.code).toBe("UNAUTHORIZED");

      const wrongTokenRes = await request.post("/api/internal/revalidate", {
        headers: { Authorization: "Bearer invalid-token-must-fail-000000" },
      });
      expect(wrongTokenRes.status()).toBe(401);
      expect(wrongTokenRes.headers()["cache-control"]).toBe("no-store, must-revalidate");
      expect(wrongTokenRes.headers()["x-robots-tag"]).toBe("noindex, nofollow");

      const okBearerRes = await request.post("/api/internal/revalidate", {
        headers: { Authorization: `Bearer ${configuredToken}` },
      });
      expect(okBearerRes.status()).toBe(200);
      expect(okBearerRes.headers()["cache-control"]).toBe("no-store, must-revalidate");
      expect(okBearerRes.headers()["x-robots-tag"]).toBe("noindex, nofollow");
      const okBearerJson = (await okBearerRes.json()) as { ok: boolean; invalidatedAt: string };
      expect(okBearerJson.ok).toBe(true);
      expect(Number.isNaN(Date.parse(okBearerJson.invalidatedAt))).toBe(false);

      const okHeaderRes = await request.post("/api/internal/revalidate", {
        headers: { "x-revalidate-token": configuredToken },
      });
      expect(okHeaderRes.status()).toBe(200);

      // Post-revalidation consistency check: /healthz and /api/v1/calendar/meta stay coherent on v2026.2
      const [postHealthRes, postMetaRes] = await Promise.all([
        request.get("/healthz"),
        request.get("/api/v1/calendar/meta"),
      ]);
      expect(postHealthRes.status()).toBe(200);
      expect(postMetaRes.status()).toBe(200);
      const postHealth = (await postHealthRes.json()) as { status: string; rulesVersion: string };
      const postMeta = (await postMetaRes.json()) as { meta: { rulesVersion: string } };
      expect(postHealth.status).toBe("ok");
      expect(postHealth.rulesVersion).toBe(activeRulesVersion);
      expect(postMeta.meta.rulesVersion).toBe(activeRulesVersion);
    }
  });
});
