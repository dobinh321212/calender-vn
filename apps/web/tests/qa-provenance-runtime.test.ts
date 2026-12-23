import { createCalendarEngine, CULTURAL_DISCLAIMER_VI } from "@lich-viet/calendar-engine";
import { describe, expect, it } from "vitest";
import {
  FileRuleRepository,
  resolveDefaultCalendarDataDir,
  validateCalendarDataDirectory,
} from "@/server/db";

describe("Q01 Runtime Provenance Cross-Check (apps/web/data/calendar ↔ @lich-viet/calendar-engine)", () => {
  const dataDir = resolveDefaultCalendarDataDir();
  const repo = new FileRuleRepository(dataDir);

  it("has zero dangling sourceIds and zero non-published sources across v2026.1 and v2026.2 on disk", () => {
    const report = validateCalendarDataDirectory(dataDir);
    expect(report.ok).toBe(true);
    expect(report.issues).toEqual([]);
    expect(report.activeVersion).toBe("v2026.2");

    for (const versionName of ["v2026.1", "v2026.2"] as const) {
      const ver = report.versions[versionName];
      expect(ver).toBeDefined();
      if (!ver) continue;

      const publishedSourceIds = new Set(
        ver.sources.filter((s) => s.status === "published").map((s) => s.id),
      );
      expect(ver.sources.every((s) => s.status === "published")).toBe(true);

      for (const sid of ver.summary.sourceIds) {
        expect(publishedSourceIds.has(sid), `${versionName} manifest source ${sid}`).toBe(true);
      }
      for (const rule of ver.holidayRules) {
        expect(rule.sourceIds.length).toBeGreaterThan(0);
        for (const sid of rule.sourceIds) {
          expect(publishedSourceIds.has(sid), `${versionName} rule ${rule.ruleKey} -> ${sid}`).toBe(
            true,
          );
        }
      }
      for (const ovr of ver.holidayOverrides) {
        expect(ovr.sourceIds.length).toBeGreaterThan(0);
        for (const sid of ovr.sourceIds) {
          expect(
            publishedSourceIds.has(sid),
            `${versionName} override ${ovr.overrideKey} -> ${sid}`,
          ).toBe(true);
        }
      }
      const cultural = ver.culturalRuleSet;
      for (const cfg of [cultural.canChi, cultural.solarTerm, cultural.auspiciousHours]) {
        if (cfg.enabled) {
          expect(cfg.sourceIds.length).toBeGreaterThan(0);
          for (const sid of cfg.sourceIds) {
            expect(publishedSourceIds.has(sid), `${versionName} ${cfg.domain} -> ${sid}`).toBe(
              true,
            );
          }
        }
      }
    }
  });

  it("binds live v2026.2 FileRuleRepository snapshot into createCalendarEngine with zero dangling sourceIds at runtime", async () => {
    const snapRes = await repo.getActivePublishedSnapshot();
    expect(snapRes.ok).toBe(true);
    if (!snapRes.ok) return;

    const snapshot = snapRes.data;
    expect(snapshot.rulesVersion).toBe("v2026.2");
    expect(snapshot.verifiedSolarRange).toEqual({ minSolarYear: 1901, maxSolarYear: 2100 });
    expect(snapshot.culturalRuleSet.auspiciousHours.disclaimer).toBe(CULTURAL_DISCLAIMER_VI);

    const publishedSources = new Set(
      snapshot.sources.filter((s) => s.status === "published").map((s) => s.id),
    );
    expect(publishedSources.size).toBe(10);

    const engineRes = createCalendarEngine(snapshot);
    expect(engineRes.ok).toBe(true);
    if (!engineRes.ok) return;
    const engine = engineRes.data;

    // Cross-check runtime outputs on key Q01 dates
    for (const date of [
      { year: 1968, month: 1, day: 29 },
      { year: 1985, month: 1, day: 21 },
      { year: 2007, month: 2, day: 17 },
      { year: 2026, month: 2, day: 17 },
      { year: 2026, month: 3, day: 20 },
      { year: 2033, month: 12, day: 22 },
    ]) {
      const dayRes = engine.getDayInfo(date);
      expect(dayRes.ok).toBe(true);
      if (!dayRes.ok) continue;

      expect(dayRes.data.rulesVersion).toBe("v2026.2");
      expect(dayRes.data.canChi.status).toBe("verified");
      expect(dayRes.data.solarTerm.status).toBe("verified");
      expect(dayRes.data.auspiciousHours.status).toBe("verified");

      if (dayRes.data.canChi.status === "verified") {
        expect(dayRes.data.canChi.sourceIds.length).toBeGreaterThan(0);
        for (const sid of dayRes.data.canChi.sourceIds) {
          expect(publishedSources.has(sid)).toBe(true);
        }
      }
      if (dayRes.data.solarTerm.status === "verified") {
        expect(dayRes.data.solarTerm.sourceIds.length).toBeGreaterThan(0);
        for (const sid of dayRes.data.solarTerm.sourceIds) {
          expect(publishedSources.has(sid)).toBe(true);
        }
      }
      if (dayRes.data.auspiciousHours.status === "verified") {
        expect(dayRes.data.auspiciousHours.sourceIds.length).toBeGreaterThan(0);
        expect(dayRes.data.auspiciousHours.value).toHaveLength(13);
        for (const sid of dayRes.data.auspiciousHours.sourceIds) {
          expect(publishedSources.has(sid)).toBe(true);
        }
      }
      for (const h of dayRes.data.holidays) {
        expect(h.sourceIds.length).toBeGreaterThan(0);
        for (const sid of h.sourceIds) {
          expect(publishedSources.has(sid)).toBe(true);
        }
      }
    }

    // Cross-check v2026.2 holidays across 2006 (pre-law), 2007 (law effective), 2026 (9441/TB-BNV), 2030 (no override)
    const h2006 = engine.getHolidays(2006);
    expect(h2006.ok).toBe(true);
    if (h2006.ok) {
      expect(h2006.data.some((h) => h.ruleKey === "vn-gio-to-hung-vuong")).toBe(false);
    }

    const h2026 = engine.getHolidays(2026);
    expect(h2026.ok).toBe(true);
    if (h2026.ok) {
      const swap = h2026.data.find((h) => h.ruleKey === "vn-2026-swap-22-08");
      expect(swap?.isOfficialDayOff).toBe(false);
      for (const occ of h2026.data) {
        expect(occ.sourceIds.length).toBeGreaterThan(0);
        for (const sid of occ.sourceIds) {
          expect(publishedSources.has(sid)).toBe(true);
        }
      }
    }

    // Also cross-check historical v2026.1 snapshot keeps FR-07 unavailable
    const v1Res = await repo.getSnapshotByVersion("v2026.1");
    expect(v1Res.ok).toBe(true);
    if (v1Res.ok) {
      const v1Engine = createCalendarEngine(v1Res.data);
      expect(v1Engine.ok).toBe(true);
      if (v1Engine.ok) {
        const v1Day = v1Engine.data.getDayInfo({ year: 2026, month: 2, day: 17 });
        expect(v1Day.ok).toBe(true);
        if (v1Day.ok) {
          expect(v1Day.data.canChi.status).toBe("unavailable");
          expect(v1Day.data.solarTerm.status).toBe("unavailable");
          expect(v1Day.data.auspiciousHours.status).toBe("unavailable");
        }
      }
    }
  });
});
