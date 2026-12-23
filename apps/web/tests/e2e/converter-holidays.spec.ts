import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

interface SolarDateFixture {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

interface LunarDateFixture {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly isLeapMonth: boolean;
}

interface FixtureCase {
  readonly id: string;
  readonly group: string;
  readonly operation: string;
  readonly input: Record<string, unknown>;
  readonly expected: Record<string, unknown>;
}

interface FixtureFile {
  readonly cases: readonly FixtureCase[];
}

const FIXTURES_DIR = path.resolve(__dirname, "../../../../packages/calendar-engine/tests/fixtures");

function loadFixtureMap(filename: string): ReadonlyMap<string, FixtureCase> {
  const raw = fs.readFileSync(path.join(FIXTURES_DIR, filename), "utf8");
  const parsed = JSON.parse(raw) as FixtureFile;
  return new Map(parsed.cases.map((c) => [c.id, c]));
}

const SOLAR_BOUNDARY_CASES = loadFixtureMap("solar-boundary.json");
const LUNAR_BOUNDARY_CASES = loadFixtureMap("lunar-boundary.json");
const LUNAR_VNCN_CASES = loadFixtureMap("lunar-vn-vs-cn.json");
const LUNAR_LEAP_CASES = loadFixtureMap("lunar-leap-months.json");
const FR07_UNAVAIL_CASES = loadFixtureMap("fr07-unavailable.json");
const QA_REG_CASES = loadFixtureMap("qa-regression-q01.json");

function getFixtureCase(map: ReadonlyMap<string, FixtureCase>, id: string): FixtureCase {
  const found = map.get(id);
  if (!found) {
    throw new Error(`Missing required independent fixture case: ${id}`);
  }
  return found;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function formatDdMmYyyy(date: SolarDateFixture | LunarDateFixture): string {
  return `${pad2(date.day)}/${pad2(date.month)}/${String(date.year).padStart(4, "0")}`;
}

function formatIso(date: SolarDateFixture): string {
  return `${String(date.year).padStart(4, "0")}-${pad2(date.month)}-${pad2(date.day)}`;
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

function isApiNoiseError(err: string): boolean {
  return /Failed to load resource: the server responded with a status of (422|503)/.test(err);
}

async function assertNoHorizontalOverflow(page: Page, contextLabel: string): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow, `Expected 0 horizontal overflow at ${contextLabel}`).toBe(false);
}

async function fillSolarInputsAndSubmit(
  page: Page,
  input: { readonly day: string; readonly month: string; readonly year: string },
): Promise<void> {
  await page.locator('input[name="day"]').fill(input.day);
  await page.locator('select[name="month"]').selectOption(input.month);
  await page.locator('input[name="year"]').fill(input.year);
  await page.locator('button[type="submit"]').click();
}

function buildContextOptions(testInfo: TestInfo) {
  const projectUse = testInfo.project.use;
  return {
    locale: "vi-VN",
    timezoneId: "Asia/Ho_Chi_Minh",
    viewport: projectUse.viewport,
    isMobile: projectUse.isMobile,
    hasTouch: projectUse.hasTouch,
  };
}

test.describe("Q03 Converter & Holidays E2E Suite (TC-008..TC-012)", () => {
  test("TC-008 (FR-05 Solar -> Lunar): converts independent fixtures, verifies API 200, CTA /lich-ngay link, and clipboard copy + fallback", async ({
    browser,
  }, testInfo) => {
    const baseOptions = buildContextOptions(testInfo);
    const context = await browser.newContext(baseOptions);
    await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {
      // Some browser engines do not expose clipboard-write permission; fallback path is verified below
    });
    const page = await context.newPage();
    const { consoleErrors, pageErrors, hydrationErrors } = attachConsoleGuards(page);

    try {
      const case1901Min = getFixtureCase(LUNAR_BOUNDARY_CASES, "FIX-LUN-BND-SOLMIN");
      const case1985 = getFixtureCase(LUNAR_VNCN_CASES, "FIX-VNCN-1985-TET");
      const case2007 = getFixtureCase(LUNAR_VNCN_CASES, "FIX-VNCN-2007-TET");
      const case2100Max = getFixtureCase(LUNAR_BOUNDARY_CASES, "FIX-LUN-BND-SOLMAX");
      const case2033 = getFixtureCase(LUNAR_LEAP_CASES, "FIX-LEAP-2033-M11-LEAP-START");

      const fixtures = [case1901Min, case1985, case2007, case2100Max, case2033] as const;

      const response = await page.goto("/doi-ngay-am-duong", { waitUntil: "networkidle" });
      expect(response?.status()).toBe(200);
      await expect(page.locator("[data-lv-screen='SCR-05']").first()).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Đổi ngày âm dương");
      await expect(page.getByRole("tab", { name: "Dương → Âm" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await expect(page.locator("[data-lv-converter-result]")).toHaveAttribute(
        "data-lv-converter-result",
        "empty",
      );
      await assertNoHorizontalOverflow(page, "TC-008 initial /doi-ngay-am-duong");

      for (const fix of fixtures) {
        const solarIn = fix.input as unknown as SolarDateFixture;
        const lunarExp = (fix.expected as { readonly data: LunarDateFixture }).data;
        const expectedIso = formatIso(solarIn);
        const expectedLunarNumeric = formatDdMmYyyy(lunarExp);
        const expectedDetailPath = `/lich-ngay/${expectedIso}`;

        const apiPromise = page.waitForResponse(
          (res) =>
            res.url().includes("/api/v1/calendar/convert/solar-to-lunar") &&
            res.url().includes(`date=${expectedIso}`),
        );

        await fillSolarInputsAndSubmit(page, {
          day: String(solarIn.day),
          month: String(solarIn.month),
          year: String(solarIn.year),
        });

        const apiRes = await apiPromise;
        expect(apiRes.status(), `API status for ${fix.id}`).toBe(200);
        const apiBody = (await apiRes.json()) as {
          data: { lunar: LunarDateFixture; dayDetailPath: string };
        };
        expect(apiBody.data.lunar).toEqual(lunarExp);
        expect(apiBody.data.dayDetailPath).toBe(expectedDetailPath);

        const resultCard = page.locator("[data-lv-converter-result]");
        await expect(resultCard).toHaveAttribute("data-lv-converter-result", "success");
        await expect(resultCard.locator(".lv-converter-result__primary-date")).toHaveText(
          expectedLunarNumeric,
        );
        await expect(resultCard).toContainText(
          `Ngày ${pad2(lunarExp.day)} Tháng ${lunarExp.month}${lunarExp.isLeapMonth ? " nhuận" : ""} năm ${lunarExp.year}`,
        );

        if (lunarExp.isLeapMonth) {
          await expect(resultCard.locator(".lv-leap-badge")).toContainText("Tháng nhuận");
        } else {
          await expect(resultCard.locator(".lv-leap-badge")).toHaveCount(0);
        }

        const detailCta = resultCard.getByRole("link", { name: "Xem lịch ngày" });
        await expect(detailCta).toHaveAttribute("href", expectedDetailPath);
        await assertNoHorizontalOverflow(page, `TC-008 result ${expectedIso}`);
      }

      // Verify COPY-01 (clipboard write succeeds) on 2033-12-22 (currently displayed)
      const copyBtn = page.getByRole("button", { name: "Sao chép kết quả" });
      await expect(copyBtn).toBeEnabled();
      await copyBtn.click();

      const copyLive = page.locator(".lv-converter-result__copy-live");
      const copiedBadge = copyLive.getByText("Đã sao chép kết quả");
      const fallbackInput = copyLive.locator('input[aria-label="Kết quả chuyển đổi cần sao chép"]');

      await expect(copiedBadge.or(fallbackInput)).toBeVisible();

      if (await copiedBadge.isVisible()) {
        const clipboardText = await page.evaluate(async () => navigator.clipboard.readText());
        expect(clipboardText).toContain("01/11/2033");
        expect(clipboardText).toContain("Tháng nhuận");
        expect(clipboardText).toContain("/lich-ngay/2033-12-22");
      } else {
        await expect(fallbackInput).toBeVisible();
        await expect(fallbackInput).toHaveValue(
          /01\/11\/2033.*Tháng nhuận.*\/lich-ngay\/2033-12-22/,
        );
      }

      // Verify CTA navigation to /lich-ngay/2033-12-22
      await page
        .locator("[data-lv-converter-result]")
        .getByRole("link", { name: "Xem lịch ngày" })
        .click();
      await expect(page).toHaveURL(/\/lich-ngay\/2033-12-22$/);
      await expect(page.getByRole("heading", { level: 1 })).toContainText("22/12/2033");

      // Verify COPY-02 fallback explicitly when navigator.clipboard.writeText rejects
      await page.goto("/doi-ngay-am-duong", { waitUntil: "networkidle" });
      await page.evaluate(() => {
        Object.defineProperty(navigator, "clipboard", {
          configurable: true,
          value: {
            writeText: () => Promise.reject(new DOMException("Blocked", "NotAllowedError")),
          },
        });
      });

      const solar1985 = case1985.input as unknown as SolarDateFixture;
      await fillSolarInputsAndSubmit(page, {
        day: String(solar1985.day),
        month: String(solar1985.month),
        year: String(solar1985.year),
      });
      await expect(page.locator("[data-lv-converter-result]")).toHaveAttribute(
        "data-lv-converter-result",
        "success",
      );
      await page.getByRole("button", { name: "Sao chép kết quả" }).click();
      await expect(page.locator(".lv-converter-result__copy-live")).toContainText(
        "Không thể sao chép tự động. Bạn có thể sao chép kết quả bên dưới:",
      );
      const copyFallbackInput = page.locator('input[aria-label="Kết quả chuyển đổi cần sao chép"]');
      await expect(copyFallbackInput).toBeVisible();
      await expect(copyFallbackInput).toHaveValue(/01\/01\/1985.*\/lich-ngay\/1985-01-21/);

      expect(hydrationErrors).toEqual([]);
      expect(consoleErrors.filter((e) => !isApiNoiseError(e))).toEqual([]);
      expect(pageErrors).toEqual([]);
    } finally {
      await context.close();
    }
  });

  test("TC-009 (FR-05 Lunar -> Solar & Leap Months): loads lunar-months API, forbids month=13, distinguishes regular vs leap in 2033, 2023 & 2025", async ({
    page,
  }) => {
    const { consoleErrors, pageErrors, hydrationErrors } = attachConsoleGuards(page);

    const fix2033Reg = getFixtureCase(LUNAR_LEAP_CASES, "FIX-LEAP-2033-M11-REG-START");
    const fix2033Leap = getFixtureCase(LUNAR_LEAP_CASES, "FIX-LEAP-2033-M11-LEAP-START-REV");
    const fix2023Reg = getFixtureCase(LUNAR_LEAP_CASES, "FIX-LEAP-2023-M02-REG");
    const fix2023Leap = getFixtureCase(LUNAR_LEAP_CASES, "FIX-LEAP-2023-M02-LEAP");
    const fix2025Reg = getFixtureCase(LUNAR_LEAP_CASES, "FIX-LEAP-2025-M06-REG");
    const fix2025Leap = getFixtureCase(LUNAR_LEAP_CASES, "FIX-LEAP-2025-M06-LEAP");

    const exp2033RegSolar = fix2033Reg.input as unknown as SolarDateFixture;
    const exp2033LeapSolar = (fix2033Leap.expected as { readonly data: SolarDateFixture }).data;
    expect(formatIso(exp2033RegSolar)).not.toBe(formatIso(exp2033LeapSolar));

    await page.goto("/doi-ngay-am-duong", { waitUntil: "networkidle" });
    await page.getByRole("tab", { name: "Âm → Dương" }).click();
    await expect(page.getByRole("tab", { name: "Âm → Dương" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    // Year 2033: loads /api/v1/calendar/lunar-months/2033
    const months2033Promise = page.waitForResponse(
      (res) => res.url().includes("/api/v1/calendar/lunar-months/2033") && res.status() === 200,
    );
    await page.locator('input[name="year"]').fill("2033");
    const months2033Res = await months2033Promise;
    const months2033Body = (await months2033Res.json()) as {
      data: {
        lunarYear: number;
        months: readonly { month: number; isLeapMonth: boolean; label: string }[];
      };
    };

    expect(months2033Body.data.lunarYear).toBe(2033);
    expect(months2033Body.data.months.some((m) => m.month === 13)).toBe(false);
    expect(
      months2033Body.data.months.some(
        (m) => m.month === 11 && !m.isLeapMonth && m.label === "Tháng 11",
      ),
    ).toBe(true);
    expect(
      months2033Body.data.months.some(
        (m) => m.month === 11 && m.isLeapMonth && m.label === "Tháng 11 nhuận",
      ),
    ).toBe(true);

    // Verify dropdown & radio labels never show "Tháng 13" and expose month 11 leap clearly
    const monthOptionsText = await page.locator('select[name="month"] option').allInnerTexts();
    expect(monthOptionsText.join(" | ")).not.toContain("Tháng 13");
    expect(
      monthOptionsText.some((t) => t.includes("Tháng 11") && t.includes("có tháng nhuận")),
    ).toBe(true);
    await expect(page.locator(".lv-converter__leap-fieldset")).toContainText(
      "Năm 2033 có tháng 11 nhuận.",
    );

    // 1. Convert 01/11 regular 2033 -> 2033-11-22
    await page.locator('input[name="day"]').fill("1");
    await page.locator('select[name="month"]').selectOption("11");
    await page.locator('input[type="radio"][value="regular"]').check();

    const convertReg2033Promise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/calendar/convert/lunar-to-solar") &&
        res.url().includes("year=2033") &&
        res.url().includes("month=11") &&
        res.url().includes("day=1") &&
        res.url().includes("isLeapMonth=0"),
    );
    await page.locator('button[type="submit"]').click();
    expect((await convertReg2033Promise).status()).toBe(200);

    const resultCard = page.locator("[data-lv-converter-result]");
    await expect(resultCard).toHaveAttribute("data-lv-converter-result", "success");
    await expect(resultCard.locator(".lv-converter-result__primary-date")).toHaveText(
      formatDdMmYyyy(exp2033RegSolar),
    );
    await expect(resultCard.getByRole("link", { name: "Xem lịch ngày" })).toHaveAttribute(
      "href",
      `/lich-ngay/${formatIso(exp2033RegSolar)}`,
    );
    await expect(resultCard.locator(".lv-leap-badge")).toHaveCount(0);

    // 2. Convert 01/11 leap 2033 -> 2033-12-22
    await page.locator('input[type="radio"][value="leap"]').check();
    const convertLeap2033Promise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/calendar/convert/lunar-to-solar") &&
        res.url().includes("year=2033") &&
        res.url().includes("month=11") &&
        res.url().includes("day=1") &&
        res.url().includes("isLeapMonth=1"),
    );
    await page.locator('button[type="submit"]').click();
    expect((await convertLeap2033Promise).status()).toBe(200);

    await expect(resultCard).toHaveAttribute("data-lv-converter-result", "success");
    await expect(resultCard.locator(".lv-converter-result__primary-date")).toHaveText(
      formatDdMmYyyy(exp2033LeapSolar),
    );
    await expect(resultCard.locator(".lv-leap-badge")).toContainText("Tháng nhuận");
    await expect(resultCard.getByRole("link", { name: "Xem lịch ngày" })).toHaveAttribute(
      "href",
      `/lich-ngay/${formatIso(exp2033LeapSolar)}`,
    );

    // 3. Verify two additional leap years from independent fixtures (2023 M02 & 2025 M06)
    const extraLeapChecks = [
      {
        year: "2023",
        month: "2",
        regSolar: (fix2023Reg.expected as { readonly data: SolarDateFixture }).data,
        leapSolar: (fix2023Leap.expected as { readonly data: SolarDateFixture }).data,
      },
      {
        year: "2025",
        month: "6",
        regSolar: (fix2025Reg.expected as { readonly data: SolarDateFixture }).data,
        leapSolar: (fix2025Leap.expected as { readonly data: SolarDateFixture }).data,
      },
    ] as const;

    for (const check of extraLeapChecks) {
      const monthsPromise = page.waitForResponse(
        (res) =>
          res.url().includes(`/api/v1/calendar/lunar-months/${check.year}`) && res.status() === 200,
      );
      await page.locator('input[name="year"]').fill(check.year);
      await monthsPromise;
      await page.locator('input[name="day"]').fill("1");
      await page.locator('select[name="month"]').selectOption(check.month);

      await page.locator('input[type="radio"][value="regular"]').check();
      await page.locator('button[type="submit"]').click();
      await expect(resultCard.locator(".lv-converter-result__primary-date")).toHaveText(
        formatDdMmYyyy(check.regSolar),
      );
      await expect(resultCard.getByRole("link", { name: "Xem lịch ngày" })).toHaveAttribute(
        "href",
        `/lich-ngay/${formatIso(check.regSolar)}`,
      );

      await page.locator('input[type="radio"][value="leap"]').check();
      await page.locator('button[type="submit"]').click();
      await expect(resultCard.locator(".lv-converter-result__primary-date")).toHaveText(
        formatDdMmYyyy(check.leapSolar),
      );
      await expect(resultCard.locator(".lv-leap-badge")).toContainText("Tháng nhuận");
      await expect(resultCard.getByRole("link", { name: "Xem lịch ngày" })).toHaveAttribute(
        "href",
        `/lich-ngay/${formatIso(check.leapSolar)}`,
      );
    }

    await assertNoHorizontalOverflow(page, "TC-009 lunar->solar leap result");
    expect(hydrationErrors).toEqual([]);
    expect(consoleErrors.filter((e) => !isApiNoiseError(e))).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("TC-010 (FR-05 Validation, Out-of-Range, Stale Clearing, Race & API Error): rejects invalid dates with 422, focuses error field, prevents silent normalization, and handles 503/races", async ({
    page,
    request,
  }) => {
    const { consoleErrors, pageErrors, hydrationErrors } = attachConsoleGuards(page);

    // Confirm independent fixture expectations used below
    expect(getFixtureCase(SOLAR_BOUNDARY_CASES, "FIX-SOL-INV-FEB31").expected.code).toBe(
      "INVALID_DATE",
    );
    expect(getFixtureCase(SOLAR_BOUNDARY_CASES, "FIX-SOL-LEAP-1900").expected.code).toBe(
      "INVALID_DATE",
    );
    expect(getFixtureCase(SOLAR_BOUNDARY_CASES, "FIX-SOL-RNG-BELOW").expected.code).toBe(
      "OUT_OF_SUPPORTED_RANGE",
    );
    expect(getFixtureCase(SOLAR_BOUNDARY_CASES, "FIX-SOL-RNG-ABOVE").expected.code).toBe(
      "OUT_OF_SUPPORTED_RANGE",
    );
    expect(getFixtureCase(LUNAR_BOUNDARY_CASES, "FIX-LUN-BND-OOR-YEAR-LOW").expected.code).toBe(
      "OUT_OF_SUPPORTED_RANGE",
    );
    expect(getFixtureCase(LUNAR_BOUNDARY_CASES, "FIX-LUN-BND-OOR-YEAR-HIGH").expected.code).toBe(
      "OUT_OF_SUPPORTED_RANGE",
    );
    expect(getFixtureCase(LUNAR_LEAP_CASES, "FIX-LEAP-2033-M11-LEAP-DAY30-INV").expected.code).toBe(
      "INVALID_LUNAR_DAY",
    );
    expect(getFixtureCase(QA_REG_CASES, "QA-LEAP-INV-2026-M06").expected.code).toBe(
      "INVALID_LEAP_MONTH",
    );
    expect(getFixtureCase(QA_REG_CASES, "QA-LEAP-REJECT-MONTH13").expected.code).toBe(
      "INVALID_DATE",
    );

    // 1. Direct API contract verification (422 error codes + no silent normalization)
    const api422Cases = [
      {
        url: "/api/v1/calendar/convert/solar-to-lunar?date=2026-02-31",
        expectedCode: "INVALID_DATE",
        forbiddenText: "2026-03-03",
      },
      {
        url: "/api/v1/calendar/convert/solar-to-lunar?date=1900-02-29",
        expectedCode: "INVALID_DATE",
      },
      {
        url: "/api/v1/calendar/convert/solar-to-lunar?date=1900-12-31",
        expectedCode: "OUT_OF_SUPPORTED_RANGE",
      },
      {
        url: "/api/v1/calendar/convert/solar-to-lunar?date=2101-01-01",
        expectedCode: "OUT_OF_SUPPORTED_RANGE",
      },
      {
        url: "/api/v1/calendar/convert/solar-to-lunar?date=1850-01-15",
        expectedCode: "OUT_OF_SUPPORTED_RANGE",
      },
      {
        url: "/api/v1/calendar/convert/lunar-to-solar?year=2033&month=11&day=30&isLeapMonth=1",
        expectedCode: "INVALID_LUNAR_DAY",
      },
      {
        url: "/api/v1/calendar/convert/lunar-to-solar?year=2026&month=6&day=1&isLeapMonth=1",
        expectedCode: "INVALID_LEAP_MONTH",
      },
      {
        url: "/api/v1/calendar/convert/lunar-to-solar?year=2033&month=11&day=1",
        expectedCode: "INVALID_LEAP_MONTH",
      },
      {
        url: "/api/v1/calendar/convert/lunar-to-solar?year=2033&month=13&day=1&isLeapMonth=0",
        expectedCode: "INVALID_DATE",
      },
    ] as const;

    for (const c of api422Cases) {
      const res = await request.get(c.url);
      expect(res.status(), `Expected 422 for ${c.url}`).toBe(422);
      const rawText = await res.text();
      if ("forbiddenText" in c && c.forbiddenText) {
        expect(rawText).not.toContain(c.forbiddenText);
      }
      const body = JSON.parse(rawText) as { error: { code: string; message: string } };
      expect(body.error.code, `Code for ${c.url}`).toBe(c.expectedCode);
    }

    // 2. UI validation: 31/02/2026 & 29/02/1900 & 15/01/1850
    await page.goto("/doi-ngay-am-duong", { waitUntil: "networkidle" });

    // 2a. 31/02/2026 -> inline error on day, day input keeps "31", focused, NO 03/03/2026
    await fillSolarInputsAndSubmit(page, { day: "31", month: "2", year: "2026" });
    await expect(page.locator("[data-lv-converter-state='validation-error']")).toBeVisible();
    await expect(page.locator('input[name="day"]')).toHaveValue("31");
    await expect(page.locator('input[name="day"]')).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator('input[name="day"]')).toBeFocused();
    await expect(page.locator("main")).toContainText(
      "Ngày 31 không tồn tại trong tháng 2 năm 2026",
    );
    await expect(page.locator("main")).not.toContainText("03/03/2026");

    // 2b. 29/02/1900 -> keeps 29/02/1900, day error + focus
    await fillSolarInputsAndSubmit(page, { day: "29", month: "2", year: "1900" });
    await expect(page.locator('input[name="day"]')).toHaveValue("29");
    await expect(page.locator('input[name="year"]')).toHaveValue("1900");
    await expect(page.locator('input[name="day"]')).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator('input[name="day"]')).toBeFocused();

    // 2c. Exact out-of-range years 1900 & 2101 -> keeps input, year focused, states 1901–2100
    for (const oor of [
      { day: "31", month: "12", year: "1900" },
      { day: "1", month: "1", year: "2101" },
    ] as const) {
      await fillSolarInputsAndSubmit(page, oor);
      await expect(page.locator("[data-lv-converter-state='out-of-range']")).toBeVisible();
      await expect(page.locator('input[name="year"]')).toHaveValue(oor.year);
      await expect(page.locator('input[name="year"]')).toHaveAttribute("aria-invalid", "true");
      await expect(page.locator('input[name="year"]')).toBeFocused();
      await expect(page.locator("[data-lv-converter-result='out-of-range']")).toContainText(
        "1901–2100",
      );
    }

    // 3. Stale clearing (CONV-01): edit input, switch tab, Reset
    await fillSolarInputsAndSubmit(page, { day: "21", month: "1", year: "1985" });
    const resultCard = page.locator("[data-lv-converter-result]");
    await expect(resultCard).toHaveAttribute("data-lv-converter-result", "success");
    await expect(resultCard.locator(".lv-converter-result__primary-date")).toHaveText("01/01/1985");
    await expect(resultCard.getByRole("link", { name: "Xem lịch ngày" })).toBeVisible();

    // Edit day immediately clears stale result & disables actions
    await page.locator('input[name="day"]').fill("22");
    await expect(resultCard).toHaveAttribute("data-lv-converter-result", "empty");
    await expect(resultCard).toContainText("Chưa có kết quả");
    await expect(resultCard.getByRole("link", { name: "Xem lịch ngày" })).toHaveCount(0);
    await expect(resultCard.getByRole("button", { name: "Sao chép kết quả" })).toBeDisabled();

    // Re-submit valid 1985-01-22 -> success, then Reset clears inputs and result
    await page.locator('button[type="submit"]').click();
    await expect(resultCard).toHaveAttribute("data-lv-converter-result", "success");
    await expect(resultCard.locator(".lv-converter-result__primary-date")).toHaveText("02/01/1985");
    await page.getByRole("button", { name: "Đặt lại" }).click();
    await expect(page.locator('input[name="day"]')).toHaveValue("");
    await expect(page.locator('input[name="year"]')).toHaveValue("");
    await expect(resultCard).toHaveAttribute("data-lv-converter-result", "empty");

    // 4. Lunar -> Solar validation: 30/11 nhuận/2033 & losing leap month when changing 2033 -> 2026
    await page.getByRole("tab", { name: "Âm → Dương" }).click();
    const months2033Promise = page.waitForResponse(
      (res) => res.url().includes("/api/v1/calendar/lunar-months/2033") && res.status() === 200,
    );
    await page.locator('input[name="year"]').fill("2033");
    await months2033Promise;
    await page.locator('input[name="day"]').fill("30");
    await page.locator('select[name="month"]').selectOption("11");
    await page.locator('input[type="radio"][value="leap"]').check();
    await page.locator('button[type="submit"]').click();

    await expect(page.locator('input[name="day"]')).toHaveValue("30");
    await expect(page.locator('input[name="day"]')).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator('input[name="day"]')).toBeFocused();
    await expect(page.locator("main")).toContainText("chỉ có 29 ngày");

    // Change day to 1, keep month=11 & leap, then change year 2033 -> 2026 (no leap month 11; 2026 may already be cached from SSR)
    await page.locator('input[name="day"]').fill("1");
    await page.locator('input[name="year"]').fill("2026");

    await expect(page.locator('input[type="radio"][value="regular"]')).not.toBeChecked();
    await expect(page.locator('input[type="radio"][value="leap"]')).not.toBeChecked();
    await expect(page.locator('input[type="radio"][value="leap"]')).toBeDisabled();
    await expect(page.locator(".lv-converter__leap-fieldset")).toContainText(
      "Năm âm lịch 2026 không có tháng 11 nhuận",
    );

    // Submitting without re-selecting Loại tháng focuses regular radio & refuses conversion
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('input[type="radio"][value="regular"]')).toBeFocused();
    await expect(resultCard).toHaveAttribute("data-lv-converter-result", "validation-error");

    // Switching back to Dương -> Âm clears stale error state
    await page.getByRole("tab", { name: "Dương → Âm" }).click();
    await expect(resultCard).toHaveAttribute("data-lv-converter-result", "empty");

    // 5. API error (503) preserves inputs + Retry recovers
    let failOnce = true;
    await page.route("**/api/v1/calendar/convert/solar-to-lunar*", async (route) => {
      if (failOnce) {
        failOnce = false;
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({
            error: {
              code: "DATA_UNAVAILABLE",
              message: "Dữ liệu quy tắc lịch tạm thời chưa sẵn sàng.",
            },
            meta: { requestId: "req-test-503" },
          }),
        });
        return;
      }
      await route.fallback();
    });

    await fillSolarInputsAndSubmit(page, { day: "21", month: "1", year: "1985" });
    await expect(resultCard).toHaveAttribute("data-lv-converter-result", "api-error");
    await expect(page.locator('input[name="day"]')).toHaveValue("21");
    await expect(page.locator('input[name="year"]')).toHaveValue("1985");
    const retryBtn = resultCard.getByRole("button", { name: "Thử lại" });
    await expect(retryBtn).toBeVisible();
    await retryBtn.click();
    await expect(resultCard).toHaveAttribute("data-lv-converter-result", "success");
    await expect(resultCard.locator(".lv-converter-result__primary-date")).toHaveText("01/01/1985");
    await page.unroute("**/api/v1/calendar/convert/solar-to-lunar*");

    // 6. Request race guard: delayed request #1 must not overwrite faster request #2
    await page.route("**/api/v1/calendar/convert/solar-to-lunar*", async (route) => {
      const url = route.request().url();
      if (url.includes("date=1985-01-21")) {
        await new Promise((resolve) => setTimeout(resolve, 450));
      }
      await route.fallback();
    });

    await fillSolarInputsAndSubmit(page, { day: "21", month: "1", year: "1985" });
    await page.waitForTimeout(60);
    await fillSolarInputsAndSubmit(page, { day: "17", month: "2", year: "2007" });

    await expect(resultCard).toHaveAttribute("data-lv-converter-result", "success");
    await expect(resultCard.locator(".lv-converter-result__primary-date")).toHaveText("01/01/2007");
    await page.waitForTimeout(500);
    await expect(resultCard.locator(".lv-converter-result__primary-date")).toHaveText("01/01/2007");
    await page.unroute("**/api/v1/calendar/convert/solar-to-lunar*");

    expect(hydrationErrors).toEqual([]);
    expect(consoleErrors.filter((e) => !isApiNoiseError(e))).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("TC-011 (FR-06 Holidays Page /ngay-le): verifies 2026 overrides (9441/TB-BNV & 22/08 swap), 1995 pre-2007 Gio To, 2030 no-override warning, filters, invalid query, empty state & day link", async ({
    page,
  }) => {
    const { consoleErrors, pageErrors, hydrationErrors } = attachConsoleGuards(page);

    const fixTet2026 = getFixtureCase(QA_REG_CASES, "QA-HOL-TET-2026-9441").expected as {
      readonly tetOfficialDayOffDates: readonly string[];
      readonly announcementRef: string;
    };
    const fixSwap2026 = getFixtureCase(QA_REG_CASES, "QA-HOL-SWAP-2026-08-22").expected as {
      readonly swapRuleKey: string;
      readonly swapSolarDate: SolarDateFixture;
      readonly swapIsOfficialDayOff: boolean;
      readonly announcementRef: string;
    };
    const fixGioTo2007 = getFixtureCase(QA_REG_CASES, "QA-HOL-GIOTO-2007-LAW").expected as {
      readonly gioToSolarDate: SolarDateFixture;
    };
    expect(fixSwap2026.swapIsOfficialDayOff).toBe(false);

    // 1. /ngay-le/2026
    const res2026 = await page.goto("/ngay-le/2026", { waitUntil: "networkidle" });
    expect(res2026?.status()).toBe(200);
    await expect(page.locator("[data-lv-screen='SCR-06']")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Ngày lễ & Sự kiện năm 2026",
    );
    await expect(page.locator("[data-lv-holidays-banner='official-overrides']")).toBeVisible();
    await assertNoHorizontalOverflow(page, "TC-011 /ngay-le/2026");

    // Check Tet 2026 dates per 9441/TB-BNV & Quoc khanh 02/09/2026
    for (const tetIso of fixTet2026.tetOfficialDayOffDates) {
      const tetLink = page.locator(`a.lv-holidays-item-card[href="/lich-ngay/${tetIso}"]`);
      await expect(tetLink.first()).toBeVisible();
      await expect(tetLink.first()).toContainText(fixTet2026.announcementRef);
      await expect(
        tetLink.first().locator("[data-holiday-variant='official-day-off']"),
      ).toBeVisible();
    }
    const tetMung1 = page.locator(
      `a.lv-holidays-item-card[data-lv-holiday-rule="vn-tet-nguyen-dan"][href="/lich-ngay/2026-02-17"]`,
    );
    await expect(tetMung1).toBeVisible();
    await expect(tetMung1).toContainText("17/02/2026");
    await expect(tetMung1).toContainText("01/01 Âm lịch");

    const quocKhanh = page.locator(
      `a.lv-holidays-item-card[data-lv-holiday-rule="vn-quoc-khanh"][href="/lich-ngay/2026-09-02"]`,
    );
    await expect(quocKhanh).toBeVisible();
    await expect(quocKhanh).toContainText("02/09/2026");
    await expect(quocKhanh.locator("[data-holiday-variant='official-day-off']")).toBeVisible();

    // Check swap workday 22/08/2026 (isOfficialDayOff: false -> Ngày làm việc (Hoán đổi))
    const swapCard = page.locator(`[data-lv-holiday-rule="${fixSwap2026.swapRuleKey}"]`);
    await expect(swapCard).toHaveAttribute(
      "href",
      `/lich-ngay/${formatIso(fixSwap2026.swapSolarDate)}`,
    );
    await expect(swapCard).toContainText("22/08/2026");
    await expect(swapCard.locator("[data-holiday-variant='annotate-swap']")).toHaveText(
      "Ngày làm việc (Hoán đổi)",
    );
    await expect(swapCard.locator("[data-holiday-variant='official-day-off']")).toHaveCount(0);

    // 2. Test all 4 filter pills & includeMonthly toggle + URL persistence across reload
    await page.locator("[data-lv-filter-category='public-holiday']").click();
    await expect(page).toHaveURL(/\/ngay-le\/2026\?category=public-holiday$/);
    await expect(page.locator("[data-holiday-variant='commemoration']")).toHaveCount(0);
    await expect(page.locator("[data-holiday-variant='tradition']")).toHaveCount(0);
    await expect(swapCard).toBeVisible();

    await page.locator("[data-lv-filter-category='commemoration']").click();
    await expect(page).toHaveURL(/\/ngay-le\/2026\?category=commemoration$/);
    expect(await page.locator("[data-holiday-variant='commemoration']").count()).toBeGreaterThan(0);
    await expect(page.locator("[data-holiday-variant='official-day-off']")).toHaveCount(0);
    await expect(page.locator("[data-holiday-variant='tradition']")).toHaveCount(0);

    await page.locator("[data-lv-filter-category='tradition']").click();
    await expect(page).toHaveURL(/\/ngay-le\/2026\?category=tradition$/);
    expect(await page.locator("[data-holiday-variant='tradition']").count()).toBeGreaterThan(0);
    await expect(page.locator("[data-holiday-variant='monthly-observance']")).toHaveCount(0);

    const monthlyApiPromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/calendar/holidays/2026") &&
        res.url().includes("includeMonthly=1") &&
        res.status() === 200,
    );
    await page.locator("[data-lv-holidays-toggle='include-monthly']").check();
    await monthlyApiPromise;
    await expect(page).toHaveURL(/\/ngay-le\/2026\?category=tradition&includeMonthly=1$/);
    await expect(page.locator("[data-holiday-variant='monthly-observance']").first()).toBeVisible();
    expect(
      await page.locator("[data-holiday-variant='monthly-observance']").count(),
    ).toBeGreaterThan(0);

    // Reload preserves filter state
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("[data-lv-filter-category='tradition']")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.locator("[data-lv-holidays-toggle='include-monthly']")).toBeChecked();

    await page.locator("[data-lv-filter-category='all']").click();
    await expect(page).toHaveURL(/\/ngay-le\/2026\?includeMonthly=1$/);

    // Click an event card -> opens /lich-ngay/2026-08-22
    await swapCard.click();
    await expect(page).toHaveURL(/\/lich-ngay\/2026-08-22$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("22/08/2026");

    // 3. /ngay-le/1995: pre-2007 Gio To Hung Vuong MUST NOT be marked official-day-off, and no-override warning shows
    const res1995 = await page.goto("/ngay-le/1995", { waitUntil: "networkidle" });
    expect(res1995?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("1995");
    await expect(page.locator("[data-lv-holidays-banner='no-official-overrides']")).toBeVisible();
    await expect(page.locator("[data-lv-holiday-rule='vn-gio-to-hung-vuong']")).toHaveCount(0);
    const holidayGroups1995 = await page.locator(".lv-holidays-groups").innerText();
    expect(holidayGroups1995).not.toContain("Giỗ Tổ Hùng Vương");

    // Contrast with 2007 (effectiveFromYear: 2007 & Tet 2007 VN-vs-CN 2007-02-17)
    const res2007 = await page.goto("/ngay-le/2007", { waitUntil: "networkidle" });
    expect(res2007?.status()).toBe(200);
    const tet2007 = page.locator(
      `a.lv-holidays-item-card[data-lv-holiday-rule="vn-tet-nguyen-dan"][href="/lich-ngay/2007-02-17"]`,
    );
    await expect(tet2007).toBeVisible();
    await expect(tet2007).toContainText("17/02/2007");
    const gioTo2007 = page.locator("[data-lv-holiday-rule='vn-gio-to-hung-vuong']");
    await expect(gioTo2007).toHaveAttribute(
      "href",
      `/lich-ngay/${formatIso(fixGioTo2007.gioToSolarDate)}`,
    );
    await expect(gioTo2007.locator("[data-holiday-variant='official-day-off']")).toBeVisible();

    // 4. /ngay-le/2030: warning banner for missing official overrides, zero fabricated swaps
    const fixNoOvr2030 = getFixtureCase(QA_REG_CASES, "QA-HOL-NO-OVR-2030").expected as {
      readonly hasOfficialOverridesForYear: boolean;
    };
    expect(fixNoOvr2030.hasOfficialOverridesForYear).toBe(false);
    const res2030 = await page.goto("/ngay-le/2030", { waitUntil: "networkidle" });
    expect(res2030?.status()).toBe(200);
    await expect(page.locator("[data-lv-holidays-banner='no-official-overrides']")).toBeVisible();
    await expect(page.locator("[data-lv-holidays-banner='no-official-overrides']")).toContainText(
      "Chưa có thông báo chính thức về lịch nghỉ bù / hoán đổi của cơ quan Nhà nước cho năm 2030; hệ thống không tự suy đoán lịch nghỉ.",
    );
    await expect(page.locator("[data-holiday-variant='annotate-swap']")).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText("9441/TB-BNV");

    // 5. ?category=invalid returns 200 OK with info banner + fallback to "all"
    const invalidCatRes = await page.goto("/ngay-le/2026?category=invalid", {
      waitUntil: "networkidle",
    });
    expect(invalidCatRes?.status()).toBe(200);
    await expect(page.locator("[data-lv-holidays-banner='invalid-filter-query']")).toBeVisible();
    await expect(page.locator("[data-lv-filter-category='all']")).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // 6. Empty state + reset button when 0 matching occurrences are returned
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
              requestId: "req-empty-filter",
            },
          }),
        });
        return;
      }
      await route.fallback();
    });

    await page.locator("[data-lv-holidays-toggle='include-monthly']").check();
    await expect(page.locator("[data-lv-holidays-state='empty']")).toBeVisible();
    await expect(page.locator("[data-lv-holidays-state='empty']")).toContainText(
      "Không có sự kiện thuộc nhóm này trong năm 2026.",
    );
    await page.getByRole("link", { name: "Xem tất cả sự kiện" }).click();
    await expect(page).toHaveURL(/\/ngay-le\/2026$/);
    await expect(page.locator("[data-lv-filter-category='all']")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(
      page.locator(`a.lv-holidays-item-card[href="/lich-ngay/2026-02-17"]`),
    ).toBeVisible();
    await page.unroute("**/api/v1/calendar/holidays/2026*");

    expect(hydrationErrors).toEqual([]);
    expect(consoleErrors.filter((e) => !isApiNoiseError(e))).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("TC-012 (FR-07 Verified on v2026.2 + Unavailable & Partial Verified Isolation): verifies v2026.2 SourceNote & disclaimer, and keeps DATA-CORE 200 OK intact when unavailable without touching shared DB", async ({
    page,
  }) => {
    const { consoleErrors, pageErrors, hydrationErrors } = attachConsoleGuards(page);

    const fr07VerifiedTet2026 = getFixtureCase(QA_REG_CASES, "QA-FR07-V2026-2-TET-2026");
    const verifiedExp = fr07VerifiedTet2026.expected as {
      readonly canChi: { readonly year: string; readonly month: string; readonly day: string };
      readonly solarTerm: { readonly name: string; readonly startedOn: SolarDateFixture };
      readonly auspiciousHoursSegmentCount: number;
      readonly disclaimer: string;
    };
    const fr07UnavailV1 = getFixtureCase(QA_REG_CASES, "QA-FR07-V2026-1-UNAVAILABLE");
    expect(
      (fr07UnavailV1.expected as { readonly culturalStatus: Record<string, string> })
        .culturalStatus,
    ).toEqual({
      canChi: "unavailable",
      solarTerm: "unavailable",
      auspiciousHours: "unavailable",
    });

    const fr07Unavail = getFixtureCase(FR07_UNAVAIL_CASES, "FIX-FR07-UNAVAIL-DEFAULT");
    const coreExp = fr07Unavail.expected.core as {
      readonly solar: SolarDateFixture;
      readonly lunar: LunarDateFixture;
      readonly weekday: number;
    };
    const coreIso = formatIso(coreExp.solar);

    // 0. Real active v2026.2 SSR page (/lich-ngay/2026-02-17): verified FR-07 + SourceNote + disclaimer
    const verifiedDayRes = await page.goto(`/lich-ngay/${coreIso}`, { waitUntil: "networkidle" });
    expect(verifiedDayRes?.status()).toBe(200);
    await expect(page.locator("[data-lv-screen='SCR-02']")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("17/02/2026");
    const dayCard = page.locator(".lv-day-card");
    await expect(dayCard).toContainText("Ngày 01 tháng 01 năm 2026");
    await expect(dayCard).toContainText(verifiedExp.canChi.year);
    await expect(dayCard).toContainText(verifiedExp.canChi.month);
    await expect(dayCard).toContainText(verifiedExp.canChi.day);
    await expect(dayCard).toContainText(verifiedExp.solarTerm.name);
    await expect(dayCard).toContainText(formatDdMmYyyy(verifiedExp.solarTerm.startedOn));

    const hourTable = page.locator(".lv-hour-table");
    await expect(hourTable).toBeVisible();
    await expect(hourTable.locator("tbody tr")).toHaveCount(
      verifiedExp.auspiciousHoursSegmentCount,
    );
    await expect(hourTable).toContainText("00:00–01:00");
    await expect(hourTable).toContainText("23:00–24:00");

    const sourceNote = page.locator(".lv-source-note");
    await expect(sourceNote).toContainText("v2026.2");
    await expect(sourceNote).toContainText(verifiedExp.disclaimer);
    await expect(sourceNote.locator(".lv-source-note__item").first()).toBeVisible();

    const verifiedBodyText = await page.locator("main").innerText();
    expect(verifiedBodyText).not.toContain("Việc nên làm");
    expect(verifiedBodyText).not.toContain("Việc kiêng kỵ");
    await assertNoHorizontalOverflow(page, "TC-012 verified /lich-ngay/2026-02-17");

    // 1. Month view (/lich-thang/2026/02) isolating API responses for 2026-02-17 (All Unavailable) and 2026-02-18 (Partial Verified)
    await page.route("**/api/v1/calendar/days/2026-02-17", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            solar: coreExp.solar,
            lunar: coreExp.lunar,
            weekday: coreExp.weekday,
            isToday: false,
            canChi: {
              status: "unavailable",
              reason: "Thông tin này đang được xác minh.",
            },
            solarTerm: {
              status: "unavailable",
              reason: "Thông tin này đang được xác minh.",
            },
            auspiciousHours: {
              status: "unavailable",
              reason: "Thông tin này đang được xác minh.",
            },
            holidays: [
              {
                id: "occ-2026-vn-2026-tet-mung-1-2026-02-17",
                ruleKey: "vn-2026-tet-mung-1",
                title: "Nghỉ Tết Âm lịch Bính Ngọ (Mùng 1 Tết)",
                solarDate: coreExp.solar,
                lunarDate: coreExp.lunar,
                category: "public-holiday",
                dateBasis: "official-announcement",
                significance: "major",
                isOfficialDayOff: true,
                appliesTo: "public-sector",
                announcementRef: "Thông báo 9441/TB-BNV",
                isLeapMonthOccurrence: false,
                sourceIds: ["src-vn-bnv-2026-9441"],
                rulesVersion: "v2026.1",
              },
            ],
            rulesVersion: "v2026.1",
          },
          meta: {
            rulesVersion: "v2026.1",
            engineVersion: "1.0.0",
            timezone: "Asia/Ho_Chi_Minh",
            supportedRange: { minSolarYear: 1901, maxSolarYear: 2100 },
            verifiedRange: { minSolarYear: 1901, maxSolarYear: 2100 },
            requestId: "req-tc012-all-unavail",
          },
        }),
      });
    });

    await page.route("**/api/v1/calendar/days/2026-02-18", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            solar: { year: 2026, month: 2, day: 18 },
            lunar: { year: 2026, month: 1, day: 2, isLeapMonth: false },
            weekday: 3,
            isToday: false,
            canChi: {
              status: "unavailable",
              reason: "Thông tin này đang được xác minh.",
            },
            solarTerm: {
              status: "verified",
              value: {
                index: 2,
                name: "Lập xuân",
                longitudeDeg: 315,
                isTransitionDay: false,
                startedOn: { year: 2026, month: 2, day: 4 },
              },
              sourceIds: ["src-astronomy-engine"],
              rulesVersion: "v2026.2-partial",
            },
            auspiciousHours: {
              status: "unavailable",
              reason: "Thông tin này đang được xác minh.",
            },
            holidays: [],
            rulesVersion: "v2026.2-partial",
          },
          meta: {
            rulesVersion: "v2026.2-partial",
            engineVersion: "1.0.0",
            timezone: "Asia/Ho_Chi_Minh",
            supportedRange: { minSolarYear: 1901, maxSolarYear: 2100 },
            verifiedRange: { minSolarYear: 1901, maxSolarYear: 2100 },
            requestId: "req-tc012-partial",
          },
        }),
      });
    });

    const monthRes = await page.goto("/lich-thang/2026/02", { waitUntil: "networkidle" });
    expect(monthRes?.status()).toBe(200);

    // Select 2026-02-17 (All Unavailable)
    await page.locator(`[data-lv-date="${coreIso}"]`).first().click();
    const detailPanel = page.locator("[data-lv-month-section='detail-panel']");
    await expect(detailPanel).toHaveAttribute("data-lv-selected-iso", coreIso);
    await expect(detailPanel).toContainText("17/02/2026");
    await expect(detailPanel).toContainText("Thứ Ba");
    await expect(detailPanel).toContainText("Ngày 01 tháng 01 năm 2026");
    await expect(detailPanel).toContainText("Nghỉ Tết Âm lịch Bính Ngọ");

    const unavailBlocks = detailPanel.locator("[data-lv-cultural-status='unavailable']");
    await expect(unavailBlocks).toHaveCount(2);
    await expect(unavailBlocks.nth(0)).toContainText("Chưa xác minh");
    await expect(unavailBlocks.nth(0)).toContainText("Thông tin này đang được xác minh.");
    await expect(unavailBlocks.nth(0).locator("a[href='/gioi-thieu#van-hoa']")).toBeVisible();
    await expect(detailPanel).not.toContainText("Nhâm Tuất");
    await expect(detailPanel).not.toContainText("Lập xuân");

    // Select 2026-02-18 (Partial Verified: solarTerm verified, canChi unavailable)
    await page.locator("[data-lv-date='2026-02-18']").first().click();
    await expect(detailPanel).toHaveAttribute("data-lv-selected-iso", "2026-02-18");
    await expect(detailPanel).toContainText("18/02/2026");
    await expect(detailPanel).toContainText("Ngày 02 tháng 01 năm 2026");
    await expect(detailPanel).toContainText("Lập xuân");
    await expect(detailPanel).toContainText("04/02/2026");
    await expect(detailPanel.locator("[data-lv-cultural-status='unavailable']")).toHaveCount(1);
    await expect(detailPanel.locator("[data-lv-cultural-status='unavailable']")).toContainText(
      "Thông tin này đang được xác minh.",
    );

    // Follow /gioi-thieu#van-hoa link from unavailable block
    await detailPanel
      .locator("[data-lv-cultural-status='unavailable'] a[href='/gioi-thieu#van-hoa']")
      .click();
    await expect(page).toHaveURL(/\/gioi-thieu#van-hoa$/);
    await expect(page.locator("#van-hoa")).toBeVisible();

    await page.unroute("**/api/v1/calendar/days/2026-02-17");
    await page.unroute("**/api/v1/calendar/days/2026-02-18");

    // 2. Converter (/doi-ngay-am-duong) when canChi is unavailable
    const case1985 = getFixtureCase(LUNAR_VNCN_CASES, "FIX-VNCN-1985-TET");
    const solar1985 = case1985.input as unknown as SolarDateFixture;
    const lunar1985 = (case1985.expected as { readonly data: LunarDateFixture }).data;

    await page.route("**/api/v1/calendar/convert/solar-to-lunar*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            solar: solar1985,
            lunar: lunar1985,
            weekday: 1,
            lunarLabelVi: "Ngày 01 tháng 01 năm 1985",
            canChi: {
              status: "unavailable",
              reason: "Thông tin này đang được xác minh.",
            },
            holidays: [],
            dayDetailPath: "/lich-ngay/1985-01-21",
            rulesVersion: "v2026.1",
          },
          meta: {
            rulesVersion: "v2026.1",
            engineVersion: "1.0.0",
            timezone: "Asia/Ho_Chi_Minh",
            supportedRange: { minSolarYear: 1901, maxSolarYear: 2100 },
            verifiedRange: { minSolarYear: 1901, maxSolarYear: 2100 },
            requestId: "req-tc012-converter",
          },
        }),
      });
    });

    await page.goto("/doi-ngay-am-duong", { waitUntil: "networkidle" });
    await fillSolarInputsAndSubmit(page, {
      day: String(solar1985.day),
      month: String(solar1985.month),
      year: String(solar1985.year),
    });

    const resultCard = page.locator("[data-lv-converter-result]");
    await expect(resultCard).toHaveAttribute("data-lv-converter-result", "success");
    await expect(resultCard.locator(".lv-converter-result__primary-date")).toHaveText("01/01/1985");
    await expect(resultCard.getByRole("link", { name: "Xem lịch ngày" })).toHaveAttribute(
      "href",
      "/lich-ngay/1985-01-21",
    );
    await expect(resultCard.locator("[data-lv-cultural-status='unavailable']")).toContainText(
      "Thông tin Can Chi đang được xác minh.",
    );
    await expect(
      resultCard.locator("[data-lv-cultural-status='unavailable'] a[href='/gioi-thieu#van-hoa']"),
    ).toBeVisible();
    await page.unroute("**/api/v1/calendar/convert/solar-to-lunar*");

    expect(hydrationErrors).toEqual([]);
    expect(consoleErrors.filter((e) => !isApiNoiseError(e))).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
