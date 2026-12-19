import type { Result, RuleRepository, RuleSnapshot } from "@lich-viet/calendar-engine";
import { describe, expect, it } from "vitest";
import { createVietnamClockAdapter } from "@/lib/date";
import { createCalendarService, LKG_MAX_AGE_MS } from "@/server/calendar";
import { FileRuleRepository, resolveDefaultCalendarDataDir } from "@/server/db";

function createRealFileRepo(): FileRuleRepository {
  return new FileRuleRepository(resolveDefaultCalendarDataDir());
}

describe("CalendarService (Engine + ClockAdapter + LKG Cache)", () => {
  it("resolves metadata, today, day view, month grid, year overview, holidays, and conversions using v2026.2", async () => {
    const fixedNow = new Date("2026-12-18T16:59:59.000Z"); // 23:59:59+07:00 -> 2026-12-18
    const service = createCalendarService({
      repository: createRealFileRepo(),
      nowProvider: () => fixedNow,
    });

    const metaRes = await service.getCalendarMeta();
    expect(metaRes.ok).toBe(true);
    if (!metaRes.ok) return;
    expect(metaRes.data.data.rulesVersion).toBe("v2026.2");
    expect(metaRes.data.data.verifiedSolarRange).toEqual({
      minSolarYear: 1901,
      maxSolarYear: 2100,
    });
    expect(metaRes.data.data.culturalAvailability.canChi).toBe("verified");
    expect(metaRes.data.data.culturalAvailability.solarTerm).toBe("verified");
    expect(metaRes.data.data.culturalAvailability.auspiciousHours).toBe("verified");
    expect(metaRes.data.meta.degraded).toBe(false);

    const todayRes = await service.getDayInfoForToday();
    expect(todayRes.ok).toBe(true);
    if (!todayRes.ok) return;
    expect(todayRes.data.data.solar).toEqual({ year: 2026, month: 12, day: 18 });
    expect(todayRes.data.data.isToday).toBe(true);

    // Month grid highlights 2026-12-18 as today
    const monthRes = await service.getMonthGridBySolar(2026, 12);
    expect(monthRes.ok).toBe(true);
    if (!monthRes.ok) return;
    expect(monthRes.data.data.todaySolar).toEqual({ year: 2026, month: 12, day: 18 });
    const allCells = monthRes.data.data.weeks.flat();
    const todayCells = allCells.filter((c) => c.isToday);
    expect(todayCells).toHaveLength(1);
    expect(todayCells[0]?.solar).toEqual({ year: 2026, month: 12, day: 18 });

    // Year overview marks current year & zero N+1
    const yearRes = await service.getYearOverviewByYear(2026);
    expect(yearRes.ok).toBe(true);
    if (!yearRes.ok) return;
    expect(yearRes.data.data.isCurrentYear).toBe(true);
    expect(yearRes.data.data.months).toHaveLength(12);

    // Holidays
    const holidaysRes = await service.getHolidaysByYear(2026, {
      category: "public-holiday",
      includeMonthly: false,
    });
    expect(holidaysRes.ok).toBe(true);
    if (!holidaysRes.ok) return;
    expect(holidaysRes.data.data.hasOfficialOverridesForYear).toBe(true);
    expect(holidaysRes.data.data.occurrences.length).toBeGreaterThan(0);

    // Leap month conversion (2033-11 leap -> 2033-12-22)
    const leapMonths = await service.getLunarMonthOptions(2033);
    expect(leapMonths.ok).toBe(true);
    if (!leapMonths.ok) return;
    expect(leapMonths.data.data.months).toHaveLength(13);

    const l2s = await service.convertLunarToSolar({
      year: 2033,
      month: 11,
      day: 1,
      isLeapMonth: true,
    });
    expect(l2s.ok).toBe(true);
    if (!l2s.ok) return;
    expect(l2s.data.data.solar).toEqual({ year: 2033, month: 12, day: 22 });
    expect(l2s.data.data.dayDetailPath).toBe("/lich-ngay/2033-12-22");

    const s2l = await service.convertSolarToLunar({ year: 2033, month: 12, day: 22 });
    expect(s2l.ok).toBe(true);
    if (!s2l.ok) return;
    expect(s2l.data.data.lunar).toEqual({ year: 2033, month: 11, day: 1, isLeapMonth: true });
    expect(s2l.data.data.lunarLabelVi).toContain("nhuận");
  });

  it("keeps fixed solar routes pinned when VN clock crosses midnight while updating isToday & /today", async () => {
    let now = new Date("2026-12-18T16:59:59.000Z"); // 23:59:59+07:00
    const service = createCalendarService({
      repository: createRealFileRepo(),
      clock: createVietnamClockAdapter(() => now),
      nowProvider: () => now,
    });

    const fixedBefore = await service.getDayViewBySolar({ year: 2026, month: 12, day: 18 });
    expect(fixedBefore.ok).toBe(true);
    if (!fixedBefore.ok) return;
    expect(fixedBefore.data.data.dayInfo.solar).toEqual({ year: 2026, month: 12, day: 18 });
    expect(fixedBefore.data.data.dayInfo.isToday).toBe(true);
    expect(fixedBefore.data.data.navigation.prevDate).toEqual({ year: 2026, month: 12, day: 17 });
    expect(fixedBefore.data.data.navigation.nextDate).toEqual({ year: 2026, month: 12, day: 19 });

    // Advance across midnight VN -> 2026-12-19 00:00:00+07:00
    now = new Date("2026-12-18T17:00:00.000Z");

    const todayAfter = await service.getDayInfoForToday();
    expect(todayAfter.ok).toBe(true);
    if (!todayAfter.ok) return;
    expect(todayAfter.data.data.solar).toEqual({ year: 2026, month: 12, day: 19 });
    expect(todayAfter.data.data.isToday).toBe(true);

    // Fixed route for 2026-12-18 MUST remain 2026-12-18 (never redirected/changed)
    const fixedAfter = await service.getDayViewBySolar({ year: 2026, month: 12, day: 18 });
    expect(fixedAfter.ok).toBe(true);
    if (!fixedAfter.ok) return;
    expect(fixedAfter.data.data.dayInfo.solar).toEqual({ year: 2026, month: 12, day: 18 });
    expect(fixedAfter.data.data.dayInfo.isToday).toBe(false);
  });

  it("rejects invalid dates, invalid leap months, and out-of-range dates without fake values", async () => {
    const service = createCalendarService({
      repository: createRealFileRepo(),
      nowProvider: () => new Date("2026-12-18T10:00:00.000Z"),
    });

    const invalidSolar = await service.getDayInfoBySolar({ year: 2026, month: 2, day: 29 });
    expect(invalidSolar).toMatchObject({ ok: false, code: "INVALID_DATE" });

    const outOfRange = await service.getDayInfoBySolar({ year: 1900, month: 12, day: 31 });
    expect(outOfRange).toMatchObject({ ok: false, code: "OUT_OF_SUPPORTED_RANGE" });

    const invalidLeap = await service.convertLunarToSolar({
      year: 2026,
      month: 6,
      day: 15,
      isLeapMonth: true,
    });
    expect(invalidLeap).toMatchObject({ ok: false, code: "INVALID_LEAP_MONTH" });

    // Boundary navigation at min/max solar year
    const firstDay = await service.getDayViewBySolar({ year: 1901, month: 1, day: 1 });
    expect(firstDay.ok).toBe(true);
    if (firstDay.ok) {
      expect(firstDay.data.data.navigation.prevDate).toBeNull();
    }
    const lastDay = await service.getDayViewBySolar({ year: 2100, month: 12, day: 31 });
    expect(lastDay.ok).toBe(true);
    if (lastDay.ok) {
      expect(lastDay.data.data.navigation.nextDate).toBeNull();
    }
  });

  it("serves verified LKG snapshot up to 15 minutes during DB outage and fails with DATA_UNAVAILABLE after expiry", async () => {
    const realRepo = createRealFileRepo();
    let shouldFail = false;
    let currentMs = Date.parse("2026-12-18T10:00:00.000Z");

    const flakyRepo: RuleRepository = {
      async getActivePublishedSnapshot(): Promise<Result<RuleSnapshot>> {
        if (shouldFail) {
          throw new Error("MySQL connection refused");
        }
        return realRepo.getActivePublishedSnapshot();
      },
      getSnapshotByVersion: (v) => realRepo.getSnapshotByVersion(v),
      listPublishedVersions: () => realRepo.listPublishedVersions(),
      async healthCheck() {
        if (shouldFail) {
          return { ok: false, mode: "mysql", errorCode: "DATA_UNAVAILABLE" };
        }
        return { ok: true, mode: "mysql", activeVersion: "v2026.2" };
      },
    };

    const service = createCalendarService({
      repository: flakyRepo,
      nowProvider: () => new Date(currentMs),
      snapshotProbeTtlMs: 30_000,
      lkgMaxAgeMs: LKG_MAX_AGE_MS,
    });

    // Warm up LKG at t = 0
    const initial = await service.getDayInfoForToday();
    expect(initial.ok).toBe(true);
    if (!initial.ok) return;
    expect(initial.data.meta.degraded).toBe(false);
    expect((await service.getHealthStatus()).status).toBe("ok");

    // Outage at t = +10 min (<= 15 min) -> LKG fallback served with degraded: true
    shouldFail = true;
    currentMs += 10 * 60 * 1000;
    const withinLkg = await service.getDayInfoForToday();
    expect(withinLkg.ok).toBe(true);
    if (!withinLkg.ok) return;
    expect(withinLkg.data.meta.degraded).toBe(true);
    expect(withinLkg.data.data.rulesVersion).toBe("v2026.2");
    expect((await service.getHealthStatus()).status).toBe("degraded");

    // Still failing at t = +15 min + 1 ms -> LKG expired -> DATA_UNAVAILABLE
    currentMs += 5 * 60 * 1000 + 1;
    const expired = await service.getDayInfoForToday();
    expect(expired).toMatchObject({ ok: false, code: "DATA_UNAVAILABLE" });
    expect((await service.getHealthStatus()).status).toBe("unavailable");

    // Recovery when repository comes back online
    shouldFail = false;
    const recovered = await service.getDayInfoForToday();
    expect(recovered.ok).toBe(true);
    if (!recovered.ok) return;
    expect(recovered.data.meta.degraded).toBe(false);
    expect((await service.getHealthStatus()).status).toBe("ok");
  });

  it("returns DATA_UNAVAILABLE immediately on cold-start outage (never fabricates fake data)", async () => {
    const failingRepo: RuleRepository = {
      async getActivePublishedSnapshot() {
        return { ok: false, code: "DATA_UNAVAILABLE", message: "DB down" };
      },
      async getSnapshotByVersion() {
        return { ok: false, code: "DATA_UNAVAILABLE", message: "DB down" };
      },
      async listPublishedVersions() {
        return { ok: false, code: "DATA_UNAVAILABLE", message: "DB down" };
      },
      async healthCheck() {
        return { ok: false, mode: "mysql", errorCode: "DATA_UNAVAILABLE" };
      },
    };

    const service = createCalendarService({ repository: failingRepo });
    const res = await service.getDayInfoForToday();
    expect(res).toMatchObject({ ok: false, code: "DATA_UNAVAILABLE" });
    expect((await service.getHealthStatus()).status).toBe("unavailable");
  });
});
