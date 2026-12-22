import fs from "node:fs";
import path from "node:path";
import {
  createCalendarEngine,
  type CalendarEngine,
  type DayInfo,
  type RuleSnapshot,
} from "@lich-viet/calendar-engine";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  CopyLinkButton,
  CulturalUnavailableBlock,
  DayHero,
  DayInfoCard,
  HolidayBadge,
  HolidayList,
  HourTable,
  SourceNote,
} from "@/components/calendar/day";
import {
  CULTURAL_DISCLAIMER_TEXT,
  formatHourInterval,
  formatLunarSubtitleVi,
  formatMinuteOfDay,
  formatSolarDateDdMmYyyy,
  formatSolarDateIso,
  formatTransitionTimeUtc7,
  getHolidayBadgeMeta,
  getWeekdayLabelVi,
  resolveUsedSources,
  type DayInfoDto,
  type HolidayOccurrenceDto,
} from "@/lib/calendar";
import { createCalendarService } from "@/server/calendar";
import { FileRuleRepository, resolveDefaultCalendarDataDir } from "@/server/db";

const WEB_ROOT = path.resolve(__dirname, "..");

async function loadEngineForVersion(version: "v2026.1" | "v2026.2") {
  const repo = new FileRuleRepository(resolveDefaultCalendarDataDir());
  const snapshotRes = await repo.getSnapshotByVersion(version);
  expect(snapshotRes.ok).toBe(true);
  if (!snapshotRes.ok) {
    throw new Error(`Failed to load snapshot ${version}`);
  }
  const engineRes = createCalendarEngine(snapshotRes.data);
  expect(engineRes.ok).toBe(true);
  if (!engineRes.ok) {
    throw new Error(`Failed to create engine for ${version}`);
  }
  return { snapshot: snapshotRes.data, engine: engineRes.data };
}

function getRealDayInfo(
  engine: Readonly<CalendarEngine>,
  year: number,
  month: number,
  day: number,
  isToday = false,
): DayInfo {
  const res = engine.getDayInfo({ year, month, day });
  expect(res.ok).toBe(true);
  if (!res.ok) {
    throw new Error(`Failed getDayInfo for ${year}-${month}-${day}`);
  }
  return { ...res.data, isToday };
}

describe("Pure UI Calendar Helpers & DTO Compatibility (@/lib/calendar)", () => {
  it("formats weekdays, solar dates, lunar subtitles, minutes, and UTC+7 transitions cleanly", () => {
    expect(getWeekdayLabelVi(1)).toBe("Thứ Hai");
    expect(getWeekdayLabelVi(7)).toBe("Chủ Nhật");
    expect(formatSolarDateDdMmYyyy({ year: 2026, month: 2, day: 5 })).toBe("05/02/2026");
    expect(formatSolarDateIso({ year: 2026, month: 2, day: 5 })).toBe("2026-02-05");
    expect(formatLunarSubtitleVi({ year: 2026, month: 1, day: 1, isLeapMonth: false })).toBe(
      "Ngày 01 tháng 01 năm 2026",
    );
    expect(formatLunarSubtitleVi({ year: 2033, month: 11, day: 1, isLeapMonth: true })).toBe(
      "Ngày 01 tháng 11 nhuận năm 2033",
    );
    expect(() =>
      formatLunarSubtitleVi({ year: 2033, month: 13, day: 1, isLeapMonth: false }),
    ).toThrow(RangeError);
    expect(formatMinuteOfDay(0)).toBe("00:00");
    expect(formatMinuteOfDay(1440)).toBe("24:00");
    expect(formatHourInterval(0, 60)).toBe("00:00–01:00");
    expect(formatHourInterval(1380, 1440)).toBe("23:00–24:00");
    expect(formatTransitionTimeUtc7("2026-12-22T03:03:00+07:00")).toBe("03:03 (UTC+7)");
  });

  it("maps all 6 holiday badge variants including annotate-swap (DEF-G02-05)", () => {
    expect(
      getHolidayBadgeMeta({
        category: "public-holiday",
        dateBasis: "official-announcement",
        significance: "major",
        isOfficialDayOff: true,
      }).label,
    ).toBe("Ngày lễ · Nghỉ lễ");

    expect(
      getHolidayBadgeMeta({
        category: "public-holiday",
        dateBasis: "official-announcement",
        significance: "standard",
        isOfficialDayOff: false,
      }),
    ).toMatchObject({
      variant: "annotate-swap",
      label: "Ngày làm việc (Hoán đổi)",
    });

    expect(
      getHolidayBadgeMeta({
        category: "public-holiday",
        dateBasis: "lunar",
        significance: "major",
        isOfficialDayOff: false,
      }).label,
    ).toBe("Ngày lễ");

    expect(
      getHolidayBadgeMeta({
        category: "commemoration",
        dateBasis: "solar",
        significance: "standard",
        isOfficialDayOff: false,
      }).label,
    ).toBe("Kỷ niệm");

    expect(
      getHolidayBadgeMeta({
        category: "tradition",
        dateBasis: "lunar",
        significance: "monthly-observance",
        isOfficialDayOff: false,
      }).label,
    ).toBe("Ngày âm lịch");

    expect(
      getHolidayBadgeMeta({
        category: "tradition",
        dateBasis: "lunar",
        significance: "major",
        isOfficialDayOff: false,
      }).label,
    ).toBe("Truyền thống");
  });
});

describe("DayHero, DayInfoCard, HourTable & SourceNote with Real Engine Data (v2026.2 vs v2026.1)", () => {
  it("accepts real DayInfo directly from CalendarEngine v2026.2 (FR-07 verified) and renders complete DayHero + DayInfoCard + 13-segment HourTable + SourceNote", async () => {
    const { snapshot, engine } = await loadEngineForVersion("v2026.2");

    // 2026-12-22 is Đông chí transition day in UTC+7
    const dayInfo: DayInfo = getRealDayInfo(engine, 2026, 12, 22, true);
    const dtoCheck: DayInfoDto = dayInfo;
    expect(dtoCheck.solar).toEqual({ year: 2026, month: 12, day: 22 });
    expect(dayInfo.canChi.status).toBe("verified");
    expect(dayInfo.solarTerm.status).toBe("verified");
    expect(dayInfo.auspiciousHours.status).toBe("verified");

    const heroHtml = renderToStaticMarkup(
      <DayHero
        dayInfo={dayInfo}
        variant="home"
        detailHref="/lich-ngay/2026-12-22"
        monthHref="/lich-thang/2026/12?day=22"
        canonicalUrl="/lich-ngay/2026-12-22"
      />,
    );

    expect(heroHtml).toContain("Hôm nay — Thứ Ba, 22/12/2026");
    expect(heroHtml).toContain(">Hôm nay</span>");
    expect(heroHtml).toContain(">22</span>");
    expect(heroHtml).toContain("Tháng 12 năm 2026");
    expect(heroHtml).toContain("22/12/2026 (Dương lịch)");
    expect(heroHtml).toContain("Âm lịch");
    expect(heroHtml).toContain(formatLunarSubtitleVi(dayInfo.lunar));
    expect(heroHtml).toContain('href="/lich-ngay/2026-12-22"');
    expect(heroHtml).toContain("Xem chi tiết ngày");
    expect(heroHtml).toContain('href="/lich-thang/2026/12?day=22"');
    expect(heroHtml).toContain("Xem lịch tháng");
    expect(heroHtml).toContain("Sao chép liên kết");
    expect(heroHtml).toContain('class="lv-motif lv-day-hero__motif"');
    expect(heroHtml).toContain('aria-hidden="true"');

    const infoHtml = renderToStaticMarkup(<DayInfoCard dayInfo={dayInfo} />);
    expect(infoHtml).toContain("Thông tin ngày");
    expect(infoHtml).toContain("vn-canchi-tet-lunar-v1");
    if (dayInfo.canChi.status === "verified") {
      expect(infoHtml).toContain(dayInfo.canChi.value.year);
      expect(infoHtml).toContain(dayInfo.canChi.value.month);
      expect(infoHtml).toContain(dayInfo.canChi.value.day);
    }
    if (dayInfo.solarTerm.status === "verified") {
      expect(infoHtml).toContain(dayInfo.solarTerm.value.name);
      if (dayInfo.solarTerm.value.isTransitionDay && dayInfo.solarTerm.value.previousTermName) {
        expect(infoHtml).toContain("Giờ chuyển tiết");
        expect(infoHtml).toContain(dayInfo.solarTerm.value.previousTermName);
      }
    }
    expect(infoHtml).toContain('href="/gioi-thieu#nguon-du-lieu"');

    const hourHtml = renderToStaticMarkup(<HourTable auspiciousHours={dayInfo.auspiciousHours} />);
    const rowMatches = hourHtml.match(/class="lv-hour-table__row /g) ?? [];
    expect(rowMatches).toHaveLength(13);
    expect(hourHtml).toContain("00:00–01:00");
    expect(hourHtml).toContain("23:00–24:00");
    expect(hourHtml).toContain("Đầu ngày · sau nửa đêm");
    expect(hourHtml).toContain("Cuối ngày · nối sang hôm sau");
    expect(hourHtml).toContain("Hoàng đạo");
    expect(hourHtml).toContain("Hắc đạo");
    expect(hourHtml).toContain("H1-civil-day");
    expect(hourHtml).toContain(CULTURAL_DISCLAIMER_TEXT);

    const sourceHtml = renderToStaticMarkup(
      <SourceNote
        rulesVersion={dayInfo.rulesVersion}
        sources={snapshot.sources}
        dayInfo={dayInfo}
      />,
    );
    expect(sourceHtml).toContain("Phiên bản quy tắc: v2026.2");
    expect(sourceHtml).toContain(CULTURAL_DISCLAIMER_TEXT);
    expect(sourceHtml).toContain('href="/gioi-thieu#nguon-du-lieu"');
    expect(sourceHtml).toContain('href="/gioi-thieu#van-hoa"');
    // Only sources actually used by verified cultural fields / holidays on 2026-12-22 appear
    const usedSources = resolveUsedSources(dayInfo, snapshot.sources);
    expect(usedSources.length).toBeGreaterThan(0);
    const decodedSourceHtml = sourceHtml.replaceAll("&amp;", "&");
    for (const src of usedSources) {
      expect(decodedSourceHtml).toContain(src.title);
    }
    expect(decodedSourceHtml).not.toContain("9441/TB-BNV");
  });

  it("renders v2026.1 (FR-07 unavailable) cleanly without breaking core solar, lunar, or holidays", async () => {
    const { snapshot, engine } = await loadEngineForVersion("v2026.1");

    // 2026-02-17 is Mùng 1 Tết Bính Ngọ (and a Tuesday)
    const tetDay = getRealDayInfo(engine, 2026, 2, 17, false);
    expect(tetDay.canChi.status).toBe("unavailable");
    expect(tetDay.solarTerm.status).toBe("unavailable");
    expect(tetDay.auspiciousHours.status).toBe("unavailable");
    expect(tetDay.holidays.length).toBeGreaterThan(0);

    const heroHtml = renderToStaticMarkup(
      <DayHero dayInfo={tetDay} variant="detail" monthHref="/lich-thang/2026/02?day=17" />,
    );
    expect(heroHtml).toContain("Lịch ngày 17/02/2026 — Thứ Ba");
    expect(heroHtml).toContain("Ngày 01 tháng 01 năm 2026");
    expect(heroHtml).toContain("Nghỉ Tết Âm lịch Bính Ngọ (Mùng 1 Tết)");
    expect(heroHtml).toContain("Ngày lễ · Nghỉ lễ");
    expect(heroHtml).toContain("Chưa xác minh");
    expect(heroHtml).not.toContain(">Hôm nay</span>");

    const infoHtml = renderToStaticMarkup(<DayInfoCard dayInfo={tetDay} />);
    expect(infoHtml).toContain("Ngày 01 tháng 01 năm 2026");
    expect(infoHtml).toContain('data-lv-cultural-status="unavailable"');
    expect(infoHtml).toContain('href="/gioi-thieu#van-hoa"');

    const hourHtml = renderToStaticMarkup(<HourTable auspiciousHours={tetDay.auspiciousHours} />);
    expect(hourHtml).toContain('data-lv-cultural-status="unavailable"');
    expect(hourHtml).toContain(CULTURAL_DISCLAIMER_TEXT);
    expect(hourHtml).not.toContain("<table");
    expect(hourHtml).not.toContain("Hoàng đạo</span>");

    const sourceHtml = renderToStaticMarkup(
      <SourceNote rulesVersion={tetDay.rulesVersion} sources={snapshot.sources} dayInfo={tetDay} />,
    );
    expect(sourceHtml).toContain("Phiên bản quy tắc: v2026.1");
    expect(sourceHtml).toContain("9441/TB-BNV");
  });

  it("isolates individual FR-07 unavailable domains without corrupting verified fields or core data", async () => {
    const { engine } = await loadEngineForVersion("v2026.2");
    const baseDay = getRealDayInfo(engine, 2026, 5, 1, false);

    // Case A: only canChi unavailable; solarTerm & auspiciousHours remain verified
    const canChiOnlyUnavailable: DayInfoDto = {
      ...baseDay,
      canChi: {
        status: "unavailable",
        reason: "Can Chi tạm ẩn để đối chiếu bổ sung.",
      },
    };
    const cardHtmlA = renderToStaticMarkup(<DayInfoCard dayInfo={canChiOnlyUnavailable} />);
    expect(cardHtmlA).toContain("Can Chi tạm ẩn để đối chiếu bổ sung.");
    if (baseDay.solarTerm.status === "verified") {
      expect(cardHtmlA).toContain(baseDay.solarTerm.value.name);
      expect(cardHtmlA).toContain("Bắt đầu từ ngày");
    }

    const hourHtmlA = renderToStaticMarkup(
      <HourTable auspiciousHours={canChiOnlyUnavailable.auspiciousHours} />,
    );
    expect(hourHtmlA.match(/class="lv-hour-table__row /g) ?? []).toHaveLength(13);

    // Case B: only auspiciousHours unavailable; canChi & solarTerm remain verified
    const hoursOnlyUnavailable: DayInfoDto = {
      ...baseDay,
      auspiciousHours: {
        status: "unavailable",
        reason: "Bảng giờ đang kiểm tra quy ước Dạ Tý.",
      },
    };
    const cardHtmlB = renderToStaticMarkup(<DayInfoCard dayInfo={hoursOnlyUnavailable} />);
    expect(cardHtmlB).not.toContain('data-lv-cultural-status="unavailable"');
    const hourHtmlB = renderToStaticMarkup(
      <HourTable auspiciousHours={hoursOnlyUnavailable.auspiciousHours} />,
    );
    expect(hourHtmlB).toContain("Bảng giờ đang kiểm tra quy ước Dạ Tý.");
    expect(hourHtmlB).not.toContain("<table");
  });

  it("renders lunar leap months explicitly with 'nhuận' and badge 'Tháng nhuận' (never month = 13) and Sunday weekend styling", async () => {
    const { engine } = await loadEngineForVersion("v2026.2");

    // 2033-12-22 is lunar 2033-11-01 leap month
    const leapDay = getRealDayInfo(engine, 2033, 12, 22, false);
    expect(leapDay.lunar).toEqual({ year: 2033, month: 11, day: 1, isLeapMonth: true });

    const heroHtml = renderToStaticMarkup(<DayHero dayInfo={leapDay} variant="detail" />);
    expect(heroHtml).toContain("Ngày 01 tháng 11 nhuận năm 2033");
    expect(heroHtml).toContain(">Tháng nhuận</span>");
    expect(heroHtml).not.toContain("tháng 13");
    expect(heroHtml).not.toContain("Tháng 13");

    const infoHtml = renderToStaticMarkup(<DayInfoCard dayInfo={leapDay} />);
    expect(infoHtml).toContain("Ngày 01 tháng 11 nhuận năm 2033");
    expect(infoHtml).toContain(">Tháng nhuận</span>");

    // 2026-02-01 is Sunday (weekday = 7)
    const sunday = getRealDayInfo(engine, 2026, 2, 1, false);
    expect(sunday.weekday).toBe(7);
    const sundayHtml = renderToStaticMarkup(<DayHero dayInfo={sunday} variant="detail" />);
    expect(sundayHtml).toContain("lv-day-hero__solar-day--weekend");
    expect(sundayHtml).toContain("lv-day-hero__weekday--weekend");
    expect(sundayHtml).toContain("Chủ Nhật");
  });

  it("accepts DayViewDto & CalendarMetaDto directly from CalendarService without type adapters", async () => {
    const service = createCalendarService({
      repository: new FileRuleRepository(resolveDefaultCalendarDataDir()),
      nowProvider: () => new Date("2026-12-18T10:00:00.000Z"),
    });
    const [viewRes, metaRes] = await Promise.all([
      service.getDayViewBySolar({ year: 2026, month: 12, day: 18 }),
      service.getCalendarMeta(),
    ]);

    expect(viewRes.ok).toBe(true);
    expect(metaRes.ok).toBe(true);
    if (!viewRes.ok || !metaRes.ok) return;

    const { dayInfo, navigation } = viewRes.data.data;
    const meta = metaRes.data.data;
    expect(dayInfo.isToday).toBe(true);

    const html = renderToStaticMarkup(
      <>
        <DayHero
          dayInfo={dayInfo}
          variant="detail"
          monthHref={navigation.monthPath}
          canonicalUrl="/lich-ngay/2026-12-18"
        />
        <DayInfoCard dayInfo={dayInfo} />
        <HourTable auspiciousHours={dayInfo.auspiciousHours} />
        <SourceNote rulesVersion={meta.rulesVersion} sources={meta.sources} dayInfo={dayInfo} />
      </>,
    );

    expect(html).toContain("Lịch ngày 18/12/2026 — Thứ Sáu");
    expect(html).toContain(">Hôm nay</span>");
    expect(html).toContain('href="/lich-thang/2026/12"');
    expect(html).toContain("Phiên bản quy tắc: v2026.2");
  });
});

describe("HolidayBadge & HolidayList (All 6 Variants + Real 2026 Overrides & Empty State)", () => {
  it("renders all 6 badge variants cleanly with icons, CSS modifiers, and Vietnamese labels", async () => {
    const { engine } = await loadEngineForVersion("v2026.2");

    // 1. Official day off (2026-09-02 Quốc khánh)
    const quocKhanh = getRealDayInfo(engine, 2026, 9, 2);
    // 2. Annotate swap (2026-08-22 làm việc bù cho 31/08)
    const swapDay = getRealDayInfo(engine, 2026, 8, 22);
    // 3. Commemoration (2026-11-20 Ngày Nhà giáo Việt Nam)
    const nhaGiao = getRealDayInfo(engine, 2026, 11, 20);
    // 4. Tradition + monthly-observance (2026-05-01 Mùng 15 tháng 3 -> Rằm; also 01/05 is Quốc tế Lao động)
    const ramDay = getRealDayInfo(engine, 2026, 5, 1);
    // 5. Tradition standard/major (2026-08-27 Rằm tháng 7 -> Lễ Vu Lan + Ngày Rằm)
    const vuLan = getRealDayInfo(engine, 2026, 8, 27);

    const swapOcc = swapDay.holidays.find(
      (h) => h.category === "public-holiday" && !h.isOfficialDayOff,
    );
    expect(swapOcc).toBeDefined();

    const swapHtml = renderToStaticMarkup(<HolidayList holidays={swapDay.holidays} />);
    expect(swapHtml).toContain("Ngày làm việc (Hoán đổi)");
    expect(swapHtml).toContain('data-holiday-variant="annotate-swap"');
    expect(swapHtml).toContain("lv-holiday-badge--swap");
    expect(swapHtml).toContain("Thông báo 9441/TB-BNV");
    expect(swapHtml).toContain("Áp dụng cho cán bộ, công chức, viên chức");

    const officialHtml = renderToStaticMarkup(<HolidayList holidays={quocKhanh.holidays} />);
    expect(officialHtml).toContain("Ngày lễ · Nghỉ lễ");
    expect(officialHtml).toContain('data-holiday-variant="official-day-off"');

    const commHtml = renderToStaticMarkup(<HolidayList holidays={nhaGiao.holidays} />);
    expect(commHtml).toContain("Kỷ niệm");
    expect(commHtml).toContain('data-holiday-variant="commemoration"');

    const ramHtml = renderToStaticMarkup(<HolidayList holidays={ramDay.holidays} />);
    expect(ramHtml).toContain("Ngày âm lịch");
    expect(ramHtml).toContain('data-holiday-variant="monthly-observance"');

    const vuLanHtml = renderToStaticMarkup(<HolidayList holidays={vuLan.holidays} />);
    expect(vuLanHtml).toContain("Truyền thống");
    expect(vuLanHtml).toContain('data-holiday-variant="tradition"');

    // 6. Public holiday with isOfficialDayOff: false and solar/lunar basis (non-swap)
    const nonDayOffPublicHoliday: HolidayOccurrenceDto = {
      id: "occ-non-day-off",
      ruleKey: "sample-public-holiday",
      title: "Ngày lễ mẫu không nghỉ",
      solarDate: { year: 2026, month: 4, day: 10 },
      lunarDate: { year: 2026, month: 2, day: 23, isLeapMonth: false },
      category: "public-holiday",
      dateBasis: "solar",
      significance: "standard",
      isOfficialDayOff: false,
      isLeapMonthOccurrence: false,
      sourceIds: ["src-vn-labor-code-2019"],
      rulesVersion: "v2026.2",
    };
    const nonDayOffHtml = renderToStaticMarkup(
      <HolidayBadge occurrence={nonDayOffPublicHoliday} />,
    );
    expect(nonDayOffHtml).toContain(">Ngày lễ</span>");
    expect(nonDayOffHtml).toContain('data-holiday-variant="public-holiday"');

    // Synthetic occurrence check for leap-month holiday badge + empty state
    const leapHoliday: HolidayOccurrenceDto = {
      id: "occ-2033-mung1-leap",
      ruleKey: "vn-ngay-mung-1-hang-thang",
      title: "Ngày Mùng 1 âm lịch",
      solarDate: { year: 2033, month: 12, day: 22 },
      lunarDate: { year: 2033, month: 11, day: 1, isLeapMonth: true },
      category: "tradition",
      dateBasis: "lunar",
      significance: "monthly-observance",
      isOfficialDayOff: false,
      isLeapMonthOccurrence: true,
      sourceIds: ["src-vn-editorial-commemorations"],
      rulesVersion: "v2026.2",
    };
    const leapHolidayHtml = renderToStaticMarkup(<HolidayList holidays={[leapHoliday]} />);
    expect(leapHolidayHtml).toContain("Tháng nhuận");
    expect(leapHolidayHtml).toContain("Ngày 01 tháng 11 nhuận năm 2033");

    const emptyHtml = renderToStaticMarkup(<HolidayList holidays={[]} showEmpty />);
    expect(emptyHtml).toContain("Không có ngày lễ trong danh sách đã công bố.");
  });
});

describe("CopyLinkButton, CulturalUnavailableBlock & SourceNote Edge Cases", () => {
  it("renders CopyLinkButton with accessible aria-live region and >= 44px button class", () => {
    const html = renderToStaticMarkup(<CopyLinkButton canonicalUrl="/lich-ngay/2026-12-18" />);
    expect(html).toContain('type="button"');
    expect(html).toContain("Sao chép liên kết");
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("lv-btn--secondary");
  });

  it("renders CulturalUnavailableBlock with fallback reason and /gioi-thieu#van-hoa link", () => {
    const html = renderToStaticMarkup(<CulturalUnavailableBlock title="Can Chi" reason="   " />);
    expect(html).toContain("Can Chi");
    expect(html).toContain("Chưa xác minh");
    expect(html).toContain("Thông tin này đang được xác minh theo quy chuẩn kiểm chứng độc lập.");
    expect(html).toContain('href="/gioi-thieu#van-hoa"');
  });

  it("filters out draft/retired sources in resolveUsedSources", () => {
    const sources: RuleSnapshot["sources"] = [
      {
        id: "s1",
        sourceKey: "s1",
        title: "Published Source",
        publisher: "Pub",
        sourceType: "legal-statute",
        version: "1.0",
        license: "Public",
        accessedAt: "2026-12-18",
        status: "published",
      },
      {
        id: "s2",
        sourceKey: "s2",
        title: "Draft Source",
        publisher: "Pub",
        sourceType: "editorial-reference",
        version: "1.0",
        license: "Public",
        accessedAt: "2026-12-18",
        status: "draft",
      },
    ];
    const used = resolveUsedSources(["s1", "s2"], sources);
    expect(used).toHaveLength(1);
    expect(used[0]?.sourceKey).toBe("s1");
  });
});

describe("W04 Responsive & Accessibility CSS Contract (360–1440px)", () => {
  it("defines overflow guards, hidden motif <768px, >=44px touch targets, and mobile-safe HourTable rules in globals.css", () => {
    const globalsCss = fs.readFileSync(path.join(WEB_ROOT, "src/styles/globals.css"), "utf8");

    expect(globalsCss).toMatch(/\.lv-btn\s*\{[^}]*min-height:\s*var\(--lv-touch-min\);/s);
    expect(globalsCss).toMatch(
      /\.lv-holiday-item__link\s*\{[^}]*min-height:\s*var\(--lv-touch-min\);/s,
    );
    expect(globalsCss).toMatch(
      /\.lv-unavailable__link\s*\{[^}]*min-height:\s*var\(--lv-touch-min\);/s,
    );
    expect(globalsCss).toMatch(
      /\.lv-source-note__link\s*\{[^}]*min-height:\s*var\(--lv-touch-min\);/s,
    );
    expect(globalsCss).toMatch(
      /\.lv-copy-link__input\s*\{[^}]*min-width:\s*0;[^}]*min-height:\s*var\(--lv-touch-min\);/s,
    );
    expect(globalsCss).toMatch(/\.lv-day-hero\s*\{[^}]*min-width:\s*0;/s);
    expect(globalsCss).toMatch(/\.lv-hour-table__row\s*\{[^}]*display:\s*grid;/s);
    expect(globalsCss).toContain(".lv-holiday-badge--swap");
    expect(globalsCss).toContain(".lv-holiday-badge--official");
  });
});
