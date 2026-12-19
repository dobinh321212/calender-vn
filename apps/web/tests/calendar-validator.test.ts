import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  computeSha256,
  computeSnapshotChecksum,
  createRuleRepository,
  FileRuleRepository,
  resolveDefaultCalendarDataDir,
  validateCalendarDataDirectory,
} from "@/server/db";

const tempDirs: string[] = [];

function copyCalendarDataToTemp(): string {
  const srcDir = resolveDefaultCalendarDataDir();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lich-viet-cal-test-"));
  fs.cpSync(srcDir, tmpDir, { recursive: true });
  tempDirs.push(tmpDir);
  return tmpDir;
}

function recomputeManifestChecksums(tmpDir: string, version = "v2026.1"): void {
  const manifestPath = path.join(tmpDir, "manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
    versions: Array<{
      version: string;
      checksum: string;
      files: Record<string, string>;
    }>;
  };
  const entry = manifest.versions.find((v) => v.version === version);
  if (!entry) {
    throw new Error(`Missing version ${version} in test manifest`);
  }
  const versionDir = path.join(tmpDir, version);
  for (const rel of Object.keys(entry.files)) {
    const raw = fs.readFileSync(path.join(versionDir, rel));
    entry.files[rel] = computeSha256(raw);
  }
  entry.checksum = computeSnapshotChecksum(entry.files);
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf8");
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("6-step Calendar Data Validator & FileRuleRepository", () => {
  it("validates the real v2026.1 versioned dataset with 0 issues", async () => {
    const dataDir = resolveDefaultCalendarDataDir();
    const report = validateCalendarDataDirectory(dataDir);

    expect(report.ok).toBe(true);
    expect(report.issues).toEqual([]);
    expect(report.activeVersion).toBe("v2026.2");

    const v1 = report.versions["v2026.1"];
    expect(v1).toBeDefined();
    expect(v1?.sources.length).toBe(4);
    expect(v1?.holidayRules.length).toBe(26);
    expect(v1?.holidayOverrides.length).toBe(9);
    expect(v1?.summary.verifiedSolarRange).toBeNull();

    // ADR-014 check: 15-25 commemorations/traditions (excluding 6 public-holiday & 2 monthly-observance)
    const culturalMilestones = (v1?.holidayRules ?? []).filter(
      (r) => r.category !== "public-holiday" && r.significance !== "monthly-observance",
    );
    expect(culturalMilestones.length).toBeGreaterThanOrEqual(15);
    expect(culturalMilestones.length).toBeLessThanOrEqual(25);
    expect(culturalMilestones.every((r) => r.isOfficialDayOff === false)).toBe(true);

    // Historical v2026.1 retained FR-07 disabled/unavailable pre-C12
    expect(v1?.culturalRuleSet.status).toBe("published");
    expect(v1?.culturalRuleSet.canChi.enabled).toBe(false);
    expect(v1?.culturalRuleSet.canChi.availability).toBe("unavailable");
    expect(v1?.culturalRuleSet.solarTerm.enabled).toBe(false);
    expect(v1?.culturalRuleSet.solarTerm.availability).toBe("unavailable");
    expect(v1?.culturalRuleSet.auspiciousHours.enabled).toBe(false);
    expect(v1?.culturalRuleSet.auspiciousHours.availability).toBe("unavailable");

    // Exit Gate C12 approved v2026.2 enables verifiedSolarRange 1901..2100 and all 3 FR-07 components
    const v2 = report.versions["v2026.2"];
    expect(v2).toBeDefined();
    expect(v2?.sources.length).toBe(10);
    expect(v2?.holidayRules.length).toBe(26);
    expect(v2?.holidayOverrides.length).toBe(9);
    expect(v2?.summary.verifiedSolarRange).toEqual({ minSolarYear: 1901, maxSolarYear: 2100 });
    expect(v2?.culturalRuleSet.status).toBe("published");
    expect(v2?.culturalRuleSet.canChi.enabled).toBe(true);
    expect(v2?.culturalRuleSet.canChi.availability).toBe("verified");
    expect(v2?.culturalRuleSet.solarTerm.enabled).toBe(true);
    expect(v2?.culturalRuleSet.solarTerm.availability).toBe("verified");
    expect(v2?.culturalRuleSet.auspiciousHours.enabled).toBe(true);
    expect(v2?.culturalRuleSet.auspiciousHours.availability).toBe("verified");

    // FileRuleRepository offline read via factory
    const repo = createRuleRepository({ mode: "file", dataDir });
    const snapshot = await repo.getActivePublishedSnapshot();
    expect(snapshot.ok).toBe(true);
    if (snapshot.ok) {
      expect(snapshot.data.rulesVersion).toBe("v2026.2");
      expect(snapshot.data.verifiedSolarRange).toEqual({ minSolarYear: 1901, maxSolarYear: 2100 });
      expect(
        snapshot.data.holidayRules.every(
          (r) => r.month === null || (r.month >= 1 && r.month <= 12),
        ),
      ).toBe(true);
    }
    const health = await repo.healthCheck();
    expect(health).toEqual({ ok: true, mode: "file", activeVersion: "v2026.2" });
  });

  it("rejects month = 13 in holiday-rules.json (Step 1 schema + Step 2 domain)", () => {
    const tmpDir = copyCalendarDataToTemp();
    const rulesPath = path.join(tmpDir, "v2026.1/holiday-rules.json");
    const json = JSON.parse(fs.readFileSync(rulesPath, "utf8")) as {
      rules: Array<{ month: number | null }>;
    };
    const firstAnnual = json.rules.find((r) => r.month !== null);
    expect(firstAnnual).toBeDefined();
    if (firstAnnual) {
      firstAnnual.month = 13;
    }
    fs.writeFileSync(rulesPath, JSON.stringify(json, null, 2), "utf8");
    recomputeManifestChecksums(tmpDir);

    const report = validateCalendarDataDirectory(tmpDir);
    expect(report.ok).toBe(false);
    expect(report.issues.some((i) => i.code === "SCHEMA_VALIDATION_FAILED")).toBe(true);
    expect(report.issues.some((i) => i.code === "INVALID_MONTH_DOMAIN")).toBe(true);
  });

  it("rejects missing or unknown sourceIds references (Step 3)", () => {
    const tmpDir = copyCalendarDataToTemp();
    const rulesPath = path.join(tmpDir, "v2026.1/holiday-rules.json");
    const json = JSON.parse(fs.readFileSync(rulesPath, "utf8")) as {
      rules: Array<{ sourceIds: string[] }>;
    };
    const first = json.rules[0];
    expect(first).toBeDefined();
    if (first) {
      first.sourceIds = ["src-does-not-exist"];
    }
    fs.writeFileSync(rulesPath, JSON.stringify(json, null, 2), "utf8");
    recomputeManifestChecksums(tmpDir);

    const report = validateCalendarDataDirectory(tmpDir);
    expect(report.ok).toBe(false);
    expect(report.issues.some((i) => i.code === "MISSING_SOURCE_REFERENCE")).toBe(true);
  });

  it("rejects tampered SHA-256 file checksums (Step 5)", async () => {
    const tmpDir = copyCalendarDataToTemp();
    const rulesPath = path.join(tmpDir, "v2026.1/holiday-rules.json");
    fs.appendFileSync(rulesPath, "\n", "utf8");

    const report = validateCalendarDataDirectory(tmpDir);
    expect(report.ok).toBe(false);
    expect(report.issues.some((i) => i.code === "FILE_CHECKSUM_MISMATCH")).toBe(true);

    const fileRepo = new FileRuleRepository(tmpDir);
    const snap = await fileRepo.getActivePublishedSnapshot();
    expect(snap.ok).toBe(false);
    if (!snap.ok) {
      expect(snap.code).toBe("DATA_UNAVAILABLE");
    }
  });

  it("rejects activeVersion pointing to a draft version (Step 4) and hides draft from FileRuleRepository", async () => {
    const tmpDir = copyCalendarDataToTemp();
    const manifestPath = path.join(tmpDir, "manifest.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
      versions: Array<{ status: string; publishedAt?: string }>;
    };
    expect(manifest.versions.length).toBeGreaterThanOrEqual(1);
    for (const ver of manifest.versions) {
      ver.status = "draft";
      delete ver.publishedAt;
    }
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf8");

    const report = validateCalendarDataDirectory(tmpDir);
    expect(report.ok).toBe(false);
    expect(report.issues.some((i) => i.code === "ACTIVE_VERSION_NOT_PUBLISHED")).toBe(true);

    const fileRepo = new FileRuleRepository(tmpDir);
    const snap = await fileRepo.getActivePublishedSnapshot();
    expect(snap.ok).toBe(false);
    const publishedList = await fileRepo.listPublishedVersions();
    expect(publishedList.ok).toBe(true);
    if (publishedList.ok) {
      expect(publishedList.data).toEqual([]);
    }
  });

  it("rejects invalid Gregorian date (2026-02-31) in overrides and annotate-swap with isOfficialDayOff=true", () => {
    const tmpDir = copyCalendarDataToTemp();
    const ovrPath = path.join(tmpDir, "v2026.1/overrides/2026.json");
    const json = JSON.parse(fs.readFileSync(ovrPath, "utf8")) as {
      overrides: Array<{
        overrideType: string;
        isOfficialDayOff: boolean;
        solarDate: { year: number; month: number; day: number };
      }>;
    };
    const swap = json.overrides.find((o) => o.overrideType === "annotate-swap");
    expect(swap).toBeDefined();
    if (swap) {
      swap.isOfficialDayOff = true;
      swap.solarDate = { year: 2026, month: 2, day: 31 };
    }
    fs.writeFileSync(ovrPath, JSON.stringify(json, null, 2), "utf8");
    recomputeManifestChecksums(tmpDir);

    const report = validateCalendarDataDirectory(tmpDir);
    expect(report.ok).toBe(false);
    expect(report.issues.some((i) => i.code === "INVALID_SOLAR_DATE")).toBe(true);
    expect(report.issues.some((i) => i.code === "INVALID_OVERRIDE_DAY_OFF")).toBe(true);
  });

  it("rejects mock/placeholder markers in published dataset files (Step 4)", () => {
    const tmpDir = copyCalendarDataToTemp();
    const sourcesPath = path.join(tmpDir, "v2026.1/sources.json");
    const json = JSON.parse(fs.readFileSync(sourcesPath, "utf8")) as {
      description?: string;
    };
    json.description = "MOCK_DATA placeholder description";
    fs.writeFileSync(sourcesPath, JSON.stringify(json, null, 2), "utf8");
    recomputeManifestChecksums(tmpDir);

    const report = validateCalendarDataDirectory(tmpDir);
    expect(report.ok).toBe(false);
    expect(report.issues.some((i) => i.code === "PLACEHOLDER_OR_MOCK_DETECTED")).toBe(true);
  });
});
