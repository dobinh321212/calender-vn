import fs from "node:fs";
import path from "node:path";
import { createCalendarEngine, type CalendarEngine } from "@lich-viet/calendar-engine";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  CalendarCell,
  CalendarLegend,
  CompactMonthGrid,
  getNextGridFocusIndex,
  GRID_WEEKDAY_HEADERS,
  MiniMonthCalendar,
  MonthGrid,
  resolveInitialGridFocusIndex,
} from "@/components/calendar/grid";
import {
  buildCalendarCellAriaLabel,
  formatLunarCellLabel,
  getCellHolidayMarkerMeta,
  resolveCalendarCellVisualState,
  type HolidayOccurrenceDto,
  type MonthGridDto,
} from "@/lib/calendar";
import { createCalendarService } from "@/server/calendar";
import { FileRuleRepository, resolveDefaultCalendarDataDir } from "@/server/db";

const WEB_ROOT = path.resolve(__dirname, "..");

async function loadEngine(version: "v2026.1" | "v2026.2" = "v2026.2"): Promise<CalendarEngine> {
  const repo = new FileRuleRepository(resolveDefaultCalendarDataDir());
  const snapshotRes = await repo.getSnapshotByVersion(version);
  expect(snapshotRes.ok).toBe(true);
  if (!snapshotRes.ok) {
    throw new Error(`Failed to load snapshot ${version}`);
  }
  const engineRes = createCalendarEngine(snapshotRes.data);
  expect(engineRes.ok).toBe(true);
  if (!engineRes.ok) {
    throw new Error(`Failed to create engine ${version}`);
  }
  return engineRes.data;
}

function getRealMonthGrid(engine: CalendarEngine, year: number, month: number): MonthGridDto {
  const res = engine.getMonthGrid(year, month);
  expect(res.ok).toBe(true);
  if (!res.ok) {
    throw new Error(`Failed getMonthGrid(${year}, ${month})`);
  }
  return res.data;
}

describe("Pure Grid Helpers (@/lib/calendar)", () => {
  it("formats lunar cell labels with 1/MM and 1/MM N for leap months (forbidding month = 13)", () => {
    expect(formatLunarCellLabel(null)).toBe("");
    expect(formatLunarCellLabel({ year: 2026, month: 1, day: 1, isLeapMonth: false })).toBe("1/01");
    expect(formatLunarCellLabel({ year: 2026, month: 12, day: 1, isLeapMonth: false })).toBe(
      "1/12",
    );
    expect(formatLunarCellLabel({ year: 2025, month: 6, day: 1, isLeapMonth: true })).toBe(
      "1/06 N",
    );
    expect(formatLunarCellLabel({ year: 2033, month: 11, day: 1, isLeapMonth: true })).toBe(
      "1/11 N",
    );
    expect(formatLunarCellLabel({ year: 2025, month: 6, day: 15, isLeapMonth: true })).toBe("15");
    expect(() =>
      formatLunarCellLabel({ year: 2033, month: 13, day: 1, isLeapMonth: false }),
    ).toThrow(RangeError);
    expect(() =>
      formatLunarCellLabel({ year: 2033, month: 0, day: 1, isLeapMonth: false }),
    ).toThrow(RangeError);
  });

  it("classifies cell holiday markers separating isOfficialDayOff vs annotate-swap vs other events", () => {
    expect(getCellHolidayMarkerMeta([])).toBeNull();

    const swapOnly: HolidayOccurrenceDto = {
      id: "occ-swap",
      ruleKey: "swap-2026",
      title: "Làm việc bù ngày 31/08",
      solarDate: { year: 2026, month: 8, day: 22 },
      lunarDate: { year: 2026, month: 7, day: 10, isLeapMonth: false },
      category: "public-holiday",
      dateBasis: "official-announcement",
      significance: "standard",
      isOfficialDayOff: false,
      isLeapMonthOccurrence: false,
      sourceIds: ["src-1"],
      rulesVersion: "v2026.2",
    };

    const swapMeta = getCellHolidayMarkerMeta([swapOnly]);
    expect(swapMeta).not.toBeNull();
    expect(swapMeta?.variant).toBe("annotate-swap");
    expect(swapMeta?.badgeLabel).toBe("Ngày làm việc (Hoán đổi)");
    expect(swapMeta?.hasOfficialDayOff).toBe(false);
    expect(swapMeta?.hasAnnotateSwap).toBe(true);

    const official: HolidayOccurrenceDto = {
      ...swapOnly,
      id: "occ-off",
      ruleKey: "quoc-te-lao-dong",
      title: "Ngày Quốc tế Lao động",
      isOfficialDayOff: true,
    };
    const monthly: HolidayOccurrenceDto = {
      ...swapOnly,
      id: "occ-ram",
      ruleKey: "ngay-ram",
      title: "Ngày Rằm âm lịch",
      category: "tradition",
      dateBasis: "lunar",
      significance: "monthly-observance",
    };

    const combined = getCellHolidayMarkerMeta([monthly, official]);
    expect(combined?.variant).toBe("official-day-off");
    expect(combined?.totalCount).toBe(2);
    expect(combined?.extraCount).toBe(1);
    expect(combined?.compactText).toBe("Ngày Quốc tế Lao động (+1)");
    expect(combined?.ariaSummary).toContain("Ngày Rằm âm lịch (Ngày âm lịch)");
    expect(combined?.ariaSummary).toContain("Ngày Quốc tế Lao động (Ngày lễ · Nghỉ lễ)");
    expect(combined?.hasOfficialDayOff).toBe(true);
  });
});

describe("MonthGrid & CalendarCell with Real CalendarEngine Data (v2026.2)", () => {
  it("renders 42 cells (6 rows × 7 cols) Monday–Sunday, keeping T7 normal text and ONLY CN weekend", async () => {
    const engine = await loadEngine("v2026.2");

    // 2021-02 starts on Monday with 28 days (4 minimal weeks, still padded to 6 rows × 7 = 42 cells)
    for (const [year, month] of [
      [2021, 2],
      [2024, 2],
      [2026, 4],
      [2026, 12],
    ] as const) {
      const grid = getRealMonthGrid(engine, year, month);
      expect(grid.weeks).toHaveLength(6);
      expect(grid.weeks.flat()).toHaveLength(42);

      const html = renderToStaticMarkup(
        <MonthGrid
          grid={grid}
          selectedDate={{ year, month, day: 15 }}
          todaySolar={{ year: 2026, month: 12, day: 18 }}
        />,
      );

      expect(html).toContain('role="grid"');
      expect(html).toContain('aria-colcount="7"');
      expect(html).toContain('aria-rowcount="6"');
      expect(html.match(/role="row"/g)).toHaveLength(7); // 1 header row + 6 week rows
      expect(html.match(/role="columnheader"/g)).toHaveLength(7);
      expect(html.match(/role="gridcell"/g)).toHaveLength(42);

      // Weekday header order T2..CN, ONLY CN has weekend class
      expect(GRID_WEEKDAY_HEADERS.map((h) => h.shortLabel)).toEqual([
        "T2",
        "T3",
        "T4",
        "T5",
        "T6",
        "T7",
        "CN",
      ]);
      const weekendHeaders = html.match(/lv-grid__weekday--weekend/g) ?? [];
      expect(weekendHeaders).toHaveLength(1);
      expect(html).toMatch(/aria-label="Thứ Bảy" class="lv-grid__weekday">/);
      expect(html).toMatch(
        /aria-label="Chủ Nhật" class="lv-grid__weekday lv-grid__weekday--weekend">/,
      );
    }
  });

  it("distinguishes all 9 CalendarCell visual states including simultaneous Today + Selected and outside-month", async () => {
    const engine = await loadEngine("v2026.2");
    const grid = getRealMonthGrid(engine, 2026, 12);

    // Case 1: Today + Selected on 2026-12-18
    const sameHtml = renderToStaticMarkup(
      <MonthGrid
        grid={grid}
        selectedDate={{ year: 2026, month: 12, day: 18 }}
        todaySolar={{ year: 2026, month: 12, day: 18 }}
      />,
    );
    expect(sameHtml).toContain('data-lv-cell-state="today-selected"');
    expect(sameHtml).toContain("lv-cell--today-selected");
    expect(sameHtml).toContain('aria-current="date"');
    expect(sameHtml).toContain('aria-selected="true"');
    expect(sameHtml).toContain("Hôm nay, Đang chọn");

    // Case 2: Separate Today (18) and Selected (25)
    const separateHtml = renderToStaticMarkup(
      <MonthGrid
        grid={grid}
        selectedDate={{ year: 2026, month: 12, day: 25 }}
        todaySolar={{ year: 2026, month: 12, day: 18 }}
      />,
    );
    expect(separateHtml).not.toContain('data-lv-cell-state="today-selected"');
    expect(separateHtml).toContain('data-lv-cell-state="today"');
    expect(separateHtml).toContain('data-lv-cell-state="selected"');
    expect(separateHtml).toContain('data-lv-cell-state="outside-month"');

    // Saturday 19/12/2026 must NEVER be outside-month or weekend-red
    const dec19 = grid.weeks.flat().find((c) => c.solar.month === 12 && c.solar.day === 19)!;
    expect(dec19.weekday).toBe(6);
    expect(dec19.isCurrentMonth).toBe(true);
    expect(resolveCalendarCellVisualState(dec19)).toBe("default");
    const dec19Html = renderToStaticMarkup(<CalendarCell cell={dec19} />);
    expect(dec19Html).not.toContain("lv-cell--outside-month");
    expect(dec19Html).not.toContain("lv-cell__solar--weekend");

    // Sunday 20/12/2026 gets weekend solar color
    const dec20 = grid.weeks.flat().find((c) => c.solar.month === 12 && c.solar.day === 20)!;
    expect(dec20.weekday).toBe(7);
    const dec20Html = renderToStaticMarkup(<CalendarCell cell={dec20} />);
    expect(dec20Html).toContain("lv-cell__solar--weekend");
  });

  it("renders leap months (2025-07 / 2033-11 leap) with Nhuận badge and 1/MM N label (never month = 13)", async () => {
    const engine = await loadEngine("v2026.2");

    // 2025-07 contains lunar 2025-06-01 leap (on 2025-07-25)
    const grid2025 = getRealMonthGrid(engine, 2025, 7);
    const leapStart2025 = grid2025.weeks
      .flat()
      .find((c) => c.solar.month === 7 && c.solar.day === 25)!;
    expect(leapStart2025.lunar).toEqual({ year: 2025, month: 6, day: 1, isLeapMonth: true });

    const html2025 = renderToStaticMarkup(<MonthGrid grid={grid2025} />);
    expect(html2025).toContain(">1/06 N</span>");
    expect(html2025).toContain(">Nhuận</span>");
    expect(html2025).toContain("tháng 06 nhuận năm 2025");
    expect(html2025).not.toContain("1/13");
    expect(html2025).not.toContain("tháng 13");

    // 2033-12 contains lunar 2033-11-01 leap (on 2033-12-22)
    const grid2033 = getRealMonthGrid(engine, 2033, 12);
    const leapStart2033 = grid2033.weeks
      .flat()
      .find((c) => c.solar.month === 12 && c.solar.day === 22)!;
    expect(leapStart2033.lunar).toEqual({ year: 2033, month: 11, day: 1, isLeapMonth: true });

    const html2033 = renderToStaticMarkup(<MonthGrid grid={grid2033} />);
    expect(html2033).toContain(">1/11 N</span>");
    expect(html2033).toContain("tháng 11 nhuận năm 2033");
    expect(html2033).not.toContain("1/13");
  });

  it("renders out-of-range adjacent cells in 1901-01 as boundary-disabled (lunar: null, no link, aria-disabled)", async () => {
    const engine = await loadEngine("v2026.2");
    const grid1901 = getRealMonthGrid(engine, 1901, 1);

    const dec31Cell = grid1901.weeks
      .flat()
      .find((c) => c.solar.year === 1900 && c.solar.month === 12 && c.solar.day === 31)!;
    expect(dec31Cell.lunar).toBeNull();
    expect(dec31Cell.isBoundaryDisabled).toBe(true);
    expect(dec31Cell.isInSupportedRange).toBe(false);
    expect(resolveCalendarCellVisualState(dec31Cell)).toBe("boundary-disabled");
    expect(buildCalendarCellAriaLabel(dec31Cell)).toContain("Ngoài phạm vi hỗ trợ");

    const html = renderToStaticMarkup(
      <MonthGrid grid={grid1901} selectedDate={{ year: 1901, month: 1, day: 1 }} />,
    );
    expect(html).toContain('data-lv-cell-state="boundary-disabled"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).not.toContain("/lich-thang/1900/12");
    // Only 1 focusable cell in roving tabindex
    expect(html.match(/tabIndex="0"|tabindex="0"/g)).toHaveLength(1);
  });

  it("separates official-day-off vs annotate-swap holiday markers with icons, text, and aria-label", async () => {
    const engine = await loadEngine("v2026.2");

    // 2026-08 has 2026-08-22 (annotate-swap) and 2026-08-27 (Vu Lan)
    const aug2026 = getRealMonthGrid(engine, 2026, 8);
    const swapCell = aug2026.weeks.flat().find((c) => c.solar.month === 8 && c.solar.day === 22)!;
    expect(swapCell.hasHoliday).toBe(true);

    const augHtml = renderToStaticMarkup(<MonthGrid grid={aug2026} />);
    expect(augHtml).toContain('data-holiday-variant="annotate-swap"');
    expect(augHtml).toContain("lv-cell__holiday--swap");
    expect(augHtml).toContain("Ngày làm việc (Hoán đổi)");
    expect(augHtml).toContain("lv-cell__holiday-icon");
    expect(augHtml).toContain("lv-cell__holiday-dot");

    // 2026-09 has 2026-09-02 Quốc khánh (official-day-off)
    const sep2026 = getRealMonthGrid(engine, 2026, 9);
    const sepHtml = renderToStaticMarkup(<MonthGrid grid={sep2026} />);
    expect(sepHtml).toContain('data-holiday-variant="official-day-off"');
    expect(sepHtml).toContain("lv-cell__holiday--official");
    expect(sepHtml).toContain("Ngày lễ · Nghỉ lễ");
  });
});

describe("Keyboard Navigation & Roving Tabindex (grid-keyboard.ts)", () => {
  it("navigates ArrowLeft/Right/Up/Down, Home/End, PageUp/PageDown and skips boundary-disabled cells", async () => {
    const engine = await loadEngine("v2026.2");
    const grid1901 = getRealMonthGrid(engine, 1901, 1);
    const cells = grid1901.weeks.flat();

    // 1901-01-01 is Tuesday -> index 1 (index 0 is 1900-12-31 disabled)
    const jan1Idx = cells.findIndex((c) => c.solar.year === 1901 && c.solar.day === 1);
    expect(jan1Idx).toBe(1);

    // ArrowLeft from jan1Idx should NOT land on index 0 (1900-12-31 disabled); triggers prev-month
    expect(getNextGridFocusIndex(cells, jan1Idx, "ArrowLeft")).toEqual({
      nextIndex: jan1Idx,
      boundaryAction: "prev-month",
      handled: true,
    });

    // ArrowRight moves to index 2 (1901-01-02)
    expect(getNextGridFocusIndex(cells, jan1Idx, "ArrowRight")).toEqual({
      nextIndex: 2,
      boundaryAction: null,
      handled: true,
    });

    // ArrowDown moves +7 to index 8 (1901-01-08)
    expect(getNextGridFocusIndex(cells, jan1Idx, "ArrowDown")).toEqual({
      nextIndex: 8,
      boundaryAction: null,
      handled: true,
    });

    // ArrowUp from index 8 returns to index 1
    expect(getNextGridFocusIndex(cells, 8, "ArrowUp")).toEqual({
      nextIndex: 1,
      boundaryAction: null,
      handled: true,
    });

    // ArrowUp from row 0 triggers prev-month
    expect(getNextGridFocusIndex(cells, jan1Idx, "ArrowUp")).toEqual({
      nextIndex: jan1Idx,
      boundaryAction: "prev-month",
      handled: true,
    });

    // Home on row 0 skips disabled index 0 and lands on index 1
    expect(getNextGridFocusIndex(cells, 5, "Home")).toEqual({
      nextIndex: 1,
      boundaryAction: null,
      handled: true,
    });

    // End on row 0 lands on index 6 (Sunday)
    expect(getNextGridFocusIndex(cells, 1, "End")).toEqual({
      nextIndex: 6,
      boundaryAction: null,
      handled: true,
    });

    // PageUp / PageDown
    expect(getNextGridFocusIndex(cells, 10, "PageUp").boundaryAction).toBe("prev-month");
    expect(getNextGridFocusIndex(cells, 10, "PageDown").boundaryAction).toBe("next-month");

    // ArrowDown from bottom row triggers next-month
    expect(getNextGridFocusIndex(cells, 38, "ArrowDown").boundaryAction).toBe("next-month");

    // Unrelated key is not handled
    expect(getNextGridFocusIndex(cells, 10, "Tab").handled).toBe(false);

    // resolveInitialGridFocusIndex falls back cleanly
    expect(resolveInitialGridFocusIndex(cells, { year: 1900, month: 12, day: 31 }, null)).toBe(1);
    expect(resolveInitialGridFocusIndex(cells, { year: 1901, month: 1, day: 15 })).toBe(15);
  });

  it("skips trailing boundary-disabled cells in 2100-12", async () => {
    const engine = await loadEngine("v2026.2");
    const grid2100 = getRealMonthGrid(engine, 2100, 12);
    const cells = grid2100.weeks.flat();

    const dec31Idx = cells.findIndex(
      (c) => c.solar.year === 2100 && c.solar.month === 12 && c.solar.day === 31,
    );
    expect(dec31Idx).toBeGreaterThan(-1);

    // ArrowRight from 2100-12-31 skips 2101-01-01..disabled and reports next-month
    expect(getNextGridFocusIndex(cells, dec31Idx, "ArrowRight")).toEqual({
      nextIndex: dec31Idx,
      boundaryAction: "next-month",
      handled: true,
    });

    // End on the week containing 2100-12-31 stops at dec31Idx (skipping disabled 2101 days)
    const rowStart = Math.floor(dec31Idx / 7) * 7;
    expect(getNextGridFocusIndex(cells, rowStart, "End").nextIndex).toBe(dec31Idx);
  });
});

describe("CompactMonthGrid, CalendarLegend & MiniMonthCalendar", () => {
  it("renders CompactMonthGrid for SCR-01 with independent month nav, lunar cell labels, and day links", async () => {
    const service = createCalendarService({
      repository: new FileRuleRepository(resolveDefaultCalendarDataDir()),
      nowProvider: () => new Date("2026-12-18T10:00:00.000Z"),
    });
    const gridRes = await service.getMonthGridBySolar(2026, 12);
    expect(gridRes.ok).toBe(true);
    if (!gridRes.ok) return;

    const html = renderToStaticMarkup(
      <CompactMonthGrid
        initialGrid={gridRes.data.data}
        todaySolar={gridRes.data.data.todaySolar}
      />,
    );

    expect(html).toContain("Tháng 12 năm 2026");
    expect(html).toContain('aria-label="Tháng trước"');
    expect(html).toContain('aria-label="Tháng sau"');
    expect(html).toContain('href="/lich-ngay/2026-12-18"');
    expect(html).toContain('href="/lich-thang/2026/12"');
    expect(html).toContain("Xem lịch tháng");
    expect(html).toContain("Chú giải:");
    expect(html).toContain("Ngày liền kề");
    expect(html).toContain("Tháng nhuận");
    expect(html).not.toContain('lv-grid__weekday--weekend" aria-label="Thứ Bảy"');

    // Boundary disabled prev button at 1901-01 and next button at 2100-12
    const engine = await loadEngine("v2026.2");
    const grid1901 = getRealMonthGrid(engine, 1901, 1);
    const minHtml = renderToStaticMarkup(<CompactMonthGrid initialGrid={grid1901} />);
    expect(minHtml).toMatch(
      /<button[^>]*disabled=""[^>]*aria-disabled="true"[^>]*aria-label="Tháng trước"/,
    );

    const grid2100 = getRealMonthGrid(engine, 2100, 12);
    const maxHtml = renderToStaticMarkup(<CompactMonthGrid initialGrid={grid2100} />);
    expect(maxHtml).toMatch(
      /<button[^>]*disabled=""[^>]*aria-disabled="true"[^>]*aria-label="Tháng sau"/,
    );

    // CalendarCell without href renders accessible button with aria-pressed
    const sampleCell = gridRes.data.data.weeks[2]![0]!;
    const btnHtml = renderToStaticMarkup(
      <CalendarCell cell={sampleCell} isSelected tabIndex={0} />,
    );
    expect(btnHtml).toContain("<button");
    expect(btnHtml).toContain('aria-pressed="true"');
    expect(btnHtml).toContain('tabindex="0"');
  });

  it("renders CalendarLegend across full, compact, and mini-year variants", () => {
    const full = renderToStaticMarkup(<CalendarLegend variant="full" />);
    expect(full).toContain("Hôm nay");
    expect(full).toContain("Đang chọn");
    expect(full).toContain("Hôm nay &amp; đang chọn");
    expect(full).toContain("Ngày liền kề");
    expect(full).toContain("Ngày lễ / Sự kiện");
    expect(full).toContain("Tháng nhuận");

    const compact = renderToStaticMarkup(<CalendarLegend variant="compact" />);
    expect(compact).toContain("Hôm nay");
    expect(compact).not.toContain("Đang chọn");

    const mini = renderToStaticMarkup(<CalendarLegend variant="mini-year" />);
    expect(mini).toContain("Hôm nay");
    expect(mini).toContain("Tháng hiện tại");
    expect(mini).toContain("Ngày lễ / Sự kiện");
  });

  it("renders MiniMonthCalendar for SCR-04 with 0 day buttons/links, 1 month link, 6 rows, leap Feb 29, and T7 normal text", async () => {
    const engine = await loadEngine("v2026.2");
    const leapYearOverview = engine.getYearOverview(2024);
    expect(leapYearOverview.ok).toBe(true);
    if (!leapYearOverview.ok) return;

    const feb2024 = leapYearOverview.data.months[1]!;
    expect(feb2024.month).toBe(2);
    expect(feb2024.daysInMonth).toBe(29);

    const febHtml = renderToStaticMarkup(
      <MiniMonthCalendar
        year={2024}
        monthSummary={feb2024}
        todaySolar={{ year: 2024, month: 2, day: 10 }}
      />,
    );

    // Exactly 1 <a> link (month title) and 0 <button> elements
    expect(febHtml.match(/<a /g)).toHaveLength(1);
    expect(febHtml).not.toContain("<button");
    expect(febHtml).toContain('href="/lich-thang/2024/02"');
    expect(febHtml).toContain("Tháng 2");
    expect(febHtml).toContain("Tháng này");
    expect(febHtml).toContain(">29<");
    expect(febHtml).toContain("(Hôm nay");
    expect(febHtml).toContain("(Có ngày lễ)");
    expect(febHtml).toContain("lv-mini-month__holiday-dot");

    // 42 day slots (empty + days + trailing empty = 42)
    expect(febHtml.match(/class="lv-mini-month__day\b/g)).toHaveLength(42);

    // Only CN has weekend class in mini-month weekdays
    expect(febHtml.match(/lv-mini-month__weekday--weekend/g)).toHaveLength(1);
    expect(febHtml).toContain('<span class="lv-mini-month__weekday">T7</span>');

    // Non-leap year 2026 Feb has 28 days
    const overview2026 = engine.getYearOverview(2026);
    expect(overview2026.ok).toBe(true);
    if (!overview2026.ok) return;
    const feb2026Html = renderToStaticMarkup(
      <MiniMonthCalendar year={2026} monthSummary={overview2026.data.months[1]!} />,
    );
    expect(feb2026Html).toContain(">28<");
    expect(feb2026Html).not.toContain(">29<");
    expect(feb2026Html.match(/class="lv-mini-month__day\b/g)).toHaveLength(42);
  });
});

describe("W05 Responsive & Accessibility CSS Contract (360–1440px)", () => {
  it("enforces 7-column repeat(7, minmax(0, 1fr)), 6-row mini-month, >=44px touch targets, and today-selected double border in globals.css", () => {
    const globalsCss = fs.readFileSync(path.join(WEB_ROOT, "src/styles/globals.css"), "utf8");

    expect(globalsCss).toMatch(
      /\.lv-grid__weekdays,\s*\.lv-grid__week\s*\{[^}]*grid-template-columns:\s*repeat\(7,\s*minmax\(0,\s*1fr\)\);/s,
    );
    expect(globalsCss).toMatch(
      /\.lv-mini-month__weekdays,\s*\.lv-mini-month__days\s*\{[^}]*grid-template-columns:\s*repeat\(7,\s*minmax\(0,\s*1fr\)\);/s,
    );
    expect(globalsCss).toMatch(
      /\.lv-mini-month__days\s*\{[^}]*grid-template-rows:\s*repeat\(6,\s*minmax\(22px,\s*1fr\)\);/s,
    );
    expect(globalsCss).toMatch(/\.lv-cell--compact\s*\{[^}]*min-height:\s*var\(--lv-touch-min\);/s);
    expect(globalsCss).toMatch(
      /\.lv-mini-month__link\s*\{[^}]*min-height:\s*var\(--lv-touch-min\);/s,
    );
    expect(globalsCss).toMatch(
      /\.lv-cell--today-selected\s*\{[^}]*box-shadow:\s*inset 0 0 0 2px var\(--lv-color-surface\);/s,
    );
    expect(globalsCss).toMatch(/\.lv-cell\s*\{[^}]*width:\s*100%;[^}]*min-width:\s*0;/s);
  });
});
