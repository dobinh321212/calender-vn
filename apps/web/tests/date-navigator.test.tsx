import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  DateNavigator,
  handlePickerKeyDown,
  PICKER_MONTH_OPTIONS,
  resolveDateNavigatorState,
  validateDayPickerInput,
  validateMonthPickerInput,
  validateYearPickerInput,
} from "@/components/calendar/DateNavigator";
import { DEFAULT_SOLAR_YEAR_BOUNDS, type SolarYearBounds } from "@/lib/date";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const WEB_ROOT = path.resolve(__dirname, "..");
const VN_TODAY = { year: 2026, month: 12, day: 18 };

describe("DateNavigator SSR & 4 Modes (day, month, year, holidays)", () => {
  it("renders day mode with Prev, Picker trigger, Next, and active Hôm nay link", () => {
    const html = renderToStaticMarkup(
      <DateNavigator mode="day" selectedDate={VN_TODAY} vnToday={VN_TODAY} />,
    );

    expect(html).toContain('aria-label="Điều hướng thời gian"');
    expect(html).toContain('href="/lich-ngay/2026-12-17"');
    expect(html).toContain('aria-label="Ngày trước"');
    expect(html).toContain('href="/lich-ngay/2026-12-19"');
    expect(html).toContain('aria-label="Ngày sau"');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain(">18/12/2026</span>");
    expect(html).toContain('href="/"');
    expect(html).toContain('aria-current="date"');
    expect(html).toContain(">Hôm nay</a>");
    expect(html).not.toContain('href="#"');
  });

  it("handles month transition, leap year Feb 29, and year rollover links in day mode", () => {
    const feb28NonLeap = renderToStaticMarkup(
      <DateNavigator
        mode="day"
        selectedDate={{ year: 2026, month: 2, day: 28 }}
        vnToday={VN_TODAY}
      />,
    );
    expect(feb28NonLeap).toContain('href="/lich-ngay/2026-02-27"');
    expect(feb28NonLeap).toContain('href="/lich-ngay/2026-03-01"');

    const feb28Leap = renderToStaticMarkup(
      <DateNavigator
        mode="day"
        selectedDate={{ year: 2024, month: 2, day: 28 }}
        vnToday={VN_TODAY}
      />,
    );
    expect(feb28Leap).toContain('href="/lich-ngay/2024-02-29"');

    const feb29Leap = renderToStaticMarkup(
      <DateNavigator
        mode="day"
        selectedDate={{ year: 2024, month: 2, day: 29 }}
        vnToday={VN_TODAY}
      />,
    );
    expect(feb29Leap).toContain('href="/lich-ngay/2024-02-28"');
    expect(feb29Leap).toContain('href="/lich-ngay/2024-03-01"');

    const dec31 = renderToStaticMarkup(
      <DateNavigator
        mode="day"
        selectedDate={{ year: 2026, month: 12, day: 31 }}
        vnToday={VN_TODAY}
      />,
    );
    expect(dec31).toContain('href="/lich-ngay/2026-12-30"');
    expect(dec31).toContain('href="/lich-ngay/2027-01-01"');
  });

  it("renders month mode (full & compact) with canonical links and non-today state", () => {
    const fullMonthHtml = renderToStaticMarkup(
      <DateNavigator mode="month" year={2026} month={2} vnToday={VN_TODAY} />,
    );

    expect(fullMonthHtml).toContain('href="/lich-thang/2026/01"');
    expect(fullMonthHtml).toContain('aria-label="Tháng trước"');
    expect(fullMonthHtml).toContain('href="/lich-thang/2026/03"');
    expect(fullMonthHtml).toContain('aria-label="Tháng sau"');
    expect(fullMonthHtml).toContain(">Tháng 2 năm 2026</span>");
    expect(fullMonthHtml).toContain('href="/lich-thang/2026/12?day=18"');
    expect(fullMonthHtml).not.toContain('aria-current="date"');

    const compactHtml = renderToStaticMarkup(
      <DateNavigator
        mode="month"
        year={2026}
        month={12}
        vnToday={VN_TODAY}
        compact
        todayButtonLabel="Tháng này"
      />,
    );

    expect(compactHtml).toContain("lv-date-nav--compact");
    expect(compactHtml).toContain(">Tháng 12/2026</span>");
    expect(compactHtml).toContain('class="lv-sr-only">Tháng trước</span>');
    expect(compactHtml).toContain('href="/lich-thang/2026/12"');
    expect(compactHtml).toContain('aria-current="date"');
    expect(compactHtml).toContain(">Tháng này</a>");
  });

  it("renders year mode (/lich-nam/{YYYY}) and holidays mode (/ngay-le/{YYYY})", () => {
    const yearHtml = renderToStaticMarkup(
      <DateNavigator mode="year" year={2025} vnToday={VN_TODAY} />,
    );
    expect(yearHtml).toContain('href="/lich-nam/2024"');
    expect(yearHtml).toContain('href="/lich-nam/2026"');
    expect(yearHtml).toContain('aria-label="Năm trước"');
    expect(yearHtml).toContain('aria-label="Năm sau"');
    expect(yearHtml).toContain(">Năm 2025</span>");
    expect(yearHtml).toContain('href="/lich-nam/2026"');
    expect(yearHtml).toContain(">Năm nay</a>");

    const holidaysHtml = renderToStaticMarkup(
      <DateNavigator mode="holidays" year={2026} vnToday={VN_TODAY} />,
    );
    expect(holidaysHtml).toContain('href="/ngay-le/2025"');
    expect(holidaysHtml).toContain('href="/ngay-le/2027"');
    expect(holidaysHtml).toContain('href="/ngay-le/2026"');
    expect(holidaysHtml).toContain('aria-current="date"');
    expect(holidaysHtml).toContain(">Năm nay</a>");
  });

  it("disables boundary controls cleanly at minSolarYear (1901) and maxSolarYear (2100) without out-of-range hrefs", () => {
    // Day lower & upper boundaries
    const minDayHtml = renderToStaticMarkup(
      <DateNavigator
        mode="day"
        selectedDate={{ year: 1901, month: 1, day: 1 }}
        vnToday={VN_TODAY}
      />,
    );
    expect(minDayHtml).toMatch(
      /<button[^>]*disabled=""[^>]*aria-disabled="true"[^>]*aria-label="Ngày trước"/,
    );
    expect(minDayHtml).not.toContain("1900-12-31");
    expect(minDayHtml).toContain('href="/lich-ngay/1901-01-02"');

    const maxDayHtml = renderToStaticMarkup(
      <DateNavigator
        mode="day"
        selectedDate={{ year: 2100, month: 12, day: 31 }}
        vnToday={VN_TODAY}
      />,
    );
    expect(maxDayHtml).toMatch(
      /<button[^>]*disabled=""[^>]*aria-disabled="true"[^>]*aria-label="Ngày sau"/,
    );
    expect(maxDayHtml).not.toContain("2101-01-01");
    expect(maxDayHtml).toContain('href="/lich-ngay/2100-12-30"');

    // Month lower & upper boundaries
    const minMonthHtml = renderToStaticMarkup(
      <DateNavigator mode="month" year={1901} month={1} vnToday={VN_TODAY} />,
    );
    expect(minMonthHtml).toMatch(
      /<button[^>]*disabled=""[^>]*aria-disabled="true"[^>]*aria-label="Tháng trước"/,
    );
    expect(minMonthHtml).not.toContain("/1900/12");

    const maxMonthHtml = renderToStaticMarkup(
      <DateNavigator mode="month" year={2100} month={12} vnToday={VN_TODAY} />,
    );
    expect(maxMonthHtml).toMatch(
      /<button[^>]*disabled=""[^>]*aria-disabled="true"[^>]*aria-label="Tháng sau"/,
    );
    expect(maxMonthHtml).not.toContain("/2101/01");

    // Year & Holidays lower & upper boundaries
    const minYearHtml = renderToStaticMarkup(
      <DateNavigator mode="year" year={1901} vnToday={VN_TODAY} />,
    );
    expect(minYearHtml).toMatch(
      /<button[^>]*disabled=""[^>]*aria-disabled="true"[^>]*aria-label="Năm trước"/,
    );
    expect(minYearHtml).not.toContain("/lich-nam/1900");

    const maxHolidaysHtml = renderToStaticMarkup(
      <DateNavigator mode="holidays" year={2100} vnToday={VN_TODAY} />,
    );
    expect(maxHolidaysHtml).toMatch(
      /<button[^>]*disabled=""[^>]*aria-disabled="true"[^>]*aria-label="Năm sau"/,
    );
    expect(maxHolidaysHtml).not.toContain("/ngay-le/2101");
  });

  it("renders accessible picker dialog with labeled fields (no month 13) when open", () => {
    const dayDialogHtml = renderToStaticMarkup(
      <DateNavigator mode="day" selectedDate={VN_TODAY} vnToday={VN_TODAY} defaultPickerOpen />,
    );

    expect(dayDialogHtml).toContain('aria-expanded="true"');
    expect(dayDialogHtml).toContain('role="dialog"');
    expect(dayDialogHtml).toContain('noValidate=""');
    expect(dayDialogHtml).toContain(">Chọn ngày dương lịch</h2>");
    expect(dayDialogHtml).toContain(">Ngày</label>");
    expect(dayDialogHtml).toContain(">Tháng</label>");
    expect(dayDialogHtml).toContain(">Năm (1901–2100)</label>");
    expect(dayDialogHtml).toContain(">Đi tới ngày</button>");
    expect(dayDialogHtml).toContain('aria-label="Đóng bảng chọn"');
    expect(dayDialogHtml).not.toContain('value="13"');

    const monthDialogHtml = renderToStaticMarkup(
      <DateNavigator mode="month" year={2026} month={12} vnToday={VN_TODAY} defaultPickerOpen />,
    );
    expect(monthDialogHtml).toContain(">Chọn tháng &amp; năm</h2>");
    expect(monthDialogHtml).toContain(">Đi tới tháng</button>");
    expect(monthDialogHtml).not.toContain('name="day"');

    const yearDialogHtml = renderToStaticMarkup(
      <DateNavigator mode="holidays" year={2026} vnToday={VN_TODAY} defaultPickerOpen />,
    );
    expect(yearDialogHtml).toContain(">Chọn năm dương lịch</h2>");
    expect(yearDialogHtml).toContain(">Đi tới năm</button>");
    expect(yearDialogHtml).not.toContain('name="month"');
  });
});

describe("DatePicker Validation & Escape Focus Behavior", () => {
  it("lists exactly 12 solar months and never month 13", () => {
    expect(PICKER_MONTH_OPTIONS).toHaveLength(12);
    expect(PICKER_MONTH_OPTIONS[0]).toEqual({ value: 1, label: "Tháng 1" });
    expect(PICKER_MONTH_OPTIONS[11]).toEqual({ value: 12, label: "Tháng 12" });
  });

  it("rejects impossible Gregorian dates (29/02/2026, 31/02/2026, 31/04/2026, 29/02/1900, 29/02/2100) without normalizing", () => {
    const cases: ReadonlyArray<readonly [string, string, string, SolarYearBounds?]> = [
      ["29", "2", "2026"],
      ["31", "2", "2026"],
      ["31", "4", "2026"],
      ["29", "2", "1900", { minSolarYear: 1900, maxSolarYear: 2100 }],
      ["29", "2", "2100"],
      ["0", "5", "2026"],
      ["abc", "5", "2026"],
    ];

    for (const [d, m, y, bounds] of cases) {
      const result = validateDayPickerInput(d, m, y, bounds ?? DEFAULT_SOLAR_YEAR_BOUNDS);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.field).toBe("day");
        expect(result.message.length).toBeGreaterThan(10);
      }
    }

    // Valid leap day 29/02/2024
    expect(validateDayPickerInput("29", "2", "2024")).toEqual({
      ok: true,
      target: {
        mode: "day",
        date: { year: 2024, month: 2, day: 29 },
        href: "/lich-ngay/2024-02-29",
      },
    });
  });

  it("rejects out-of-range years (1900, 2101) across day, month, year, and holidays pickers", () => {
    for (const badYear of ["1900", "2101", "", "abcd"]) {
      const dayRes = validateDayPickerInput("15", "6", badYear);
      expect(dayRes.ok).toBe(false);
      if (!dayRes.ok) {
        expect(dayRes.field).toBe("year");
      }

      const monthRes = validateMonthPickerInput("6", badYear);
      expect(monthRes.ok).toBe(false);
      if (!monthRes.ok) {
        expect(monthRes.field).toBe("year");
      }

      const yearRes = validateYearPickerInput(badYear, "year");
      expect(yearRes.ok).toBe(false);
      if (!yearRes.ok) {
        expect(yearRes.field).toBe("year");
      }

      const holidaysRes = validateYearPickerInput(badYear, "holidays");
      expect(holidaysRes.ok).toBe(false);
      if (!holidaysRes.ok) {
        expect(holidaysRes.field).toBe("year");
      }
    }

    expect(validateMonthPickerInput("12", "2026")).toEqual({
      ok: true,
      target: { mode: "month", year: 2026, month: 12, href: "/lich-thang/2026/12" },
    });
    expect(validateYearPickerInput("2026", "holidays")).toEqual({
      ok: true,
      target: { mode: "holidays", year: 2026, href: "/ngay-le/2026" },
    });
  });

  it("supports custom buildHref overrides and resolves navigation state cleanly", () => {
    const customState = resolveDateNavigatorState({
      mode: "year",
      year: 2026,
      vnToday: VN_TODAY,
      buildHref: ({ year }) => `/ngay-le/${year}`,
    });
    expect(customState.prevHref).toBe("/ngay-le/2025");
    expect(customState.nextHref).toBe("/ngay-le/2027");
    expect(customState.todayHref).toBe("/ngay-le/2026");

    const customPicker = validateDayPickerInput(
      "5",
      "2",
      "2026",
      DEFAULT_SOLAR_YEAR_BOUNDS,
      (i) => `/custom/${i.year}-${i.month}-${i.day}`,
    );
    expect(customPicker).toEqual({
      ok: true,
      target: {
        mode: "day",
        date: { year: 2026, month: 2, day: 5 },
        href: "/custom/2026-2-5",
      },
    });
  });

  it("closes picker on Escape key and ignores unrelated keys", () => {
    const onClose = vi.fn();
    const escPrevent = vi.fn();

    expect(handlePickerKeyDown({ key: "Escape", preventDefault: escPrevent }, onClose)).toBe(true);
    expect(escPrevent).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);

    const enterPrevent = vi.fn();
    expect(handlePickerKeyDown({ key: "Enter", preventDefault: enterPrevent }, onClose)).toBe(
      false,
    );
    expect(enterPrevent).not.toHaveBeenCalled();
  });
});

describe("DateNavigator Responsive & Touch Target CSS Contract (360–1440px)", () => {
  it("defines 2-row mobile / 1-row desktop layout, min-width: 0 overflow guards, and >=44px touch targets", () => {
    const globalsCss = fs.readFileSync(path.join(WEB_ROOT, "src/styles/globals.css"), "utf8");

    expect(globalsCss).toMatch(/\.lv-date-nav\s*\{[^}]*min-width:\s*0;/s);
    expect(globalsCss).toMatch(/\.lv-date-nav__bar\s*\{[^}]*flex-direction:\s*column;/s);
    expect(globalsCss).toMatch(
      /@media\s*\(min-width:\s*640px\)\s*\{\s*\.lv-date-nav__bar\s*\{[^}]*flex-direction:\s*row;/s,
    );
    expect(globalsCss).toMatch(
      /\.lv-date-nav__btn\s*\{[^}]*min-width:\s*var\(--lv-touch-min\);[^}]*min-height:\s*var\(--lv-touch-min\);/s,
    );
    expect(globalsCss).toMatch(
      /\.lv-date-nav__trigger\s*\{[^}]*min-width:\s*0;[^}]*min-height:\s*var\(--lv-touch-min\);/s,
    );
    expect(globalsCss).toMatch(
      /\.lv-date-nav__today\s*\{[^}]*min-height:\s*var\(--lv-touch-min\);/s,
    );
    expect(globalsCss).toMatch(
      /\.lv-date-picker__popover\s*\{[^}]*max-width:\s*min\(400px,\s*100%\);[^}]*min-width:\s*0;/s,
    );
    expect(globalsCss).toMatch(
      /\.lv-date-picker__close\s*\{[^}]*min-width:\s*var\(--lv-touch-min\);[^}]*min-height:\s*var\(--lv-touch-min\);/s,
    );
    expect(globalsCss).toMatch(
      /\.lv-date-picker__submit\s*\{[^}]*min-height:\s*var\(--lv-touch-min\);/s,
    );
  });
});
