import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import type {
  CulturalRuleSetRecord,
  HolidayOverrideRecord,
  HolidayRuleRecord,
  ReleaseManifestRecord,
  RuleSnapshot,
  RuleSourceRecord,
  RuleVersionSummary,
} from "@lich-viet/calendar-engine";

export interface ValidationIssue {
  readonly step: 1 | 2 | 3 | 4 | 5 | 6;
  readonly path: string;
  readonly code: string;
  readonly message: string;
}

export interface ValidatedVersionData {
  readonly summary: RuleVersionSummary;
  readonly sources: readonly RuleSourceRecord[];
  readonly holidayRules: readonly HolidayRuleRecord[];
  readonly holidayOverrides: readonly HolidayOverrideRecord[];
  readonly culturalRuleSet: CulturalRuleSetRecord;
  readonly culturalRulesChecksum: string;
}

export interface ValidationReport {
  readonly ok: boolean;
  readonly dataDir: string;
  readonly manifest?: ReleaseManifestRecord;
  readonly activeVersion?: string;
  readonly versions: Readonly<Record<string, ValidatedVersionData>>;
  readonly issues: readonly ValidationIssue[];
}

export interface ValidateOptions {
  readonly allowDraftActiveVersion?: boolean;
}

interface SourcesFileEnvelope {
  readonly rulesVersion: string;
  readonly schemaVersion: string;
  readonly generatedAt: string;
  readonly description?: string;
  readonly sources: readonly RuleSourceRecord[];
}

interface HolidayRulesFileEnvelope {
  readonly rulesVersion: string;
  readonly schemaVersion: string;
  readonly generatedAt: string;
  readonly description?: string;
  readonly rules: readonly HolidayRuleRecord[];
}

interface HolidayOverridesFileEnvelope {
  readonly rulesVersion: string;
  readonly schemaVersion: string;
  readonly generatedAt: string;
  readonly description?: string;
  readonly targetYear: number;
  readonly overrides: readonly HolidayOverrideRecord[];
}

interface CulturalRulesFileEnvelope {
  readonly rulesVersion: string;
  readonly schemaVersion: string;
  readonly generatedAt: string;
  readonly description?: string;
  readonly status: CulturalRuleSetRecord["status"];
  readonly canChi: CulturalRuleSetRecord["canChi"];
  readonly solarTerm: CulturalRuleSetRecord["solarTerm"];
  readonly auspiciousHours: CulturalRuleSetRecord["auspiciousHours"];
}

const REQUIRED_SCHEMA_FILES = [
  "manifest.schema.json",
  "sources.schema.json",
  "holiday-rules.schema.json",
  "holiday-override.schema.json",
  "cultural-rules.schema.json",
] as const;

const PLACEHOLDER_PATTERNS: readonly RegExp[] = [
  /\bTODO\b/i,
  /\bTBD\b/i,
  /\bMOCK[_\s-]?DATA\b/i,
  /\bPLACEHOLDER\b/i,
  /MINH HỌA/i,
  /sha256:0{64}/i,
];

export function resolveDefaultCalendarDataDir(): string {
  const candidates = [
    path.resolve(process.cwd(), "data/calendar"),
    path.resolve(process.cwd(), "apps/web/data/calendar"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(path.join(candidate, "manifest.json"))) {
      return candidate;
    }
  }
  return candidates[0] ?? path.resolve(process.cwd(), "data/calendar");
}

export function computeSha256(content: Buffer | string): string {
  const hex = crypto.createHash("sha256").update(content).digest("hex");
  return `sha256:${hex}`;
}

export function computeSnapshotChecksum(files: Readonly<Record<string, string>>): string {
  const sortedKeys = Object.keys(files).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const canonical = sortedKeys.map((key) => `${key}:${files[key]}`).join("\n") + "\n";
  return computeSha256(Buffer.from(canonical, "utf8"));
}

export function isSolarLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInSolarMonth(year: number, month: number): number {
  switch (month) {
    case 1:
    case 3:
    case 5:
    case 7:
    case 8:
    case 10:
    case 12:
      return 31;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    case 2:
      return isSolarLeapYear(year) ? 29 : 28;
    default:
      return 0;
  }
}

export function isValidGregorianDate(year: number, month: number, day: number): boolean {
  if (!Number.isSafeInteger(year) || !Number.isSafeInteger(month) || !Number.isSafeInteger(day)) {
    return false;
  }
  if (month < 1 || month > 12) {
    return false;
  }
  const maxDay = daysInSolarMonth(year, month);
  return day >= 1 && day <= maxDay;
}

export function isValidIsoCivilDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return isValidGregorianDate(year, month, day);
}

export function normalizeIsoUtc(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const iso = date.toISOString();
  return iso.endsWith(".000Z") ? `${iso.slice(0, -5)}Z` : iso;
}

function readJsonFile<T>(
  filePath: string,
  issues: ValidationIssue[],
  step: 1 | 2 | 3 | 4 | 5 | 6,
  relPath: string,
): { raw: Buffer; parsed: T } | null {
  if (!fs.existsSync(filePath)) {
    issues.push({
      step,
      path: relPath,
      code: "FILE_MISSING",
      message: `Required file not found: ${relPath}`,
    });
    return null;
  }
  try {
    const raw = fs.readFileSync(filePath);
    const parsed = JSON.parse(raw.toString("utf8")) as T;
    return { raw, parsed };
  } catch (error) {
    issues.push({
      step,
      path: relPath,
      code: "INVALID_JSON",
      message: `Failed to parse JSON (${relPath}): ${error instanceof Error ? error.message : String(error)}`,
    });
    return null;
  }
}

function listRelativeJsonFiles(baseDir: string, currentDir = baseDir): string[] {
  if (!fs.existsSync(currentDir)) {
    return [];
  }
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listRelativeJsonFiles(baseDir, fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".json")) {
      results.push(path.relative(baseDir, fullPath).split(path.sep).join("/"));
    }
  }
  return results.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

function checkNoMockPlaceholders(
  rawText: string,
  relPath: string,
  issues: ValidationIssue[],
): void {
  for (const pattern of PLACEHOLDER_PATTERNS) {
    if (pattern.test(rawText)) {
      issues.push({
        step: 4,
        path: relPath,
        code: "PLACEHOLDER_OR_MOCK_DETECTED",
        message: `Published file ${relPath} contains forbidden mock/placeholder marker (${pattern.source}).`,
      });
    }
  }
}

export function canonicalizeRuleSource(source: RuleSourceRecord): RuleSourceRecord {
  return {
    id: source.sourceKey,
    sourceKey: source.sourceKey,
    title: source.title,
    publisher: source.publisher,
    sourceType: source.sourceType,
    version: source.version,
    license: source.license,
    ...(source.referenceUrl !== undefined ? { referenceUrl: source.referenceUrl } : {}),
    accessedAt: source.accessedAt,
    ...(source.reviewedAt !== undefined ? { reviewedAt: source.reviewedAt } : {}),
    ...(source.reviewedBy !== undefined ? { reviewedBy: source.reviewedBy } : {}),
    status: source.status,
  };
}

export function canonicalizeHolidayRule(rule: HolidayRuleRecord): HolidayRuleRecord {
  return {
    id: rule.ruleKey,
    ruleKey: rule.ruleKey,
    title: rule.title,
    ...(rule.shortNote !== undefined ? { shortNote: rule.shortNote } : {}),
    basis: rule.basis,
    recurrence: rule.recurrence,
    month: rule.month,
    day: rule.day,
    category: rule.category,
    leapMonthPolicy: rule.leapMonthPolicy,
    significance: rule.significance,
    isOfficialDayOff: rule.isOfficialDayOff,
    ...(rule.effectiveFromYear !== undefined ? { effectiveFromYear: rule.effectiveFromYear } : {}),
    ...(rule.effectiveToYear !== undefined ? { effectiveToYear: rule.effectiveToYear } : {}),
    sourceIds: [...rule.sourceIds],
    status: rule.status,
  };
}

export function canonicalizeHolidayOverride(
  override: HolidayOverrideRecord,
): HolidayOverrideRecord {
  return {
    id: override.overrideKey,
    overrideKey: override.overrideKey,
    targetYear: override.targetYear,
    overrideType: override.overrideType,
    ...(override.targetRuleKey !== undefined ? { targetRuleKey: override.targetRuleKey } : {}),
    title: override.title,
    solarDate: {
      year: override.solarDate.year,
      month: override.solarDate.month,
      day: override.solarDate.day,
    },
    category: override.category,
    significance: override.significance,
    isOfficialDayOff: override.isOfficialDayOff,
    ...(override.appliesTo !== undefined ? { appliesTo: override.appliesTo } : {}),
    announcementRef: override.announcementRef,
    sourceIds: [...override.sourceIds],
    status: override.status,
  };
}

export function canonicalizeCulturalRuleSet(record: CulturalRuleSetRecord): CulturalRuleSetRecord {
  return {
    version: record.version,
    status: record.status,
    canChi: {
      domain: "can-chi",
      enabled: record.canChi.enabled,
      availability: record.canChi.availability,
      conventionId: record.canChi.conventionId,
      sourceIds: [...record.canChi.sourceIds],
      ...(record.canChi.reason !== undefined ? { reason: record.canChi.reason } : {}),
    },
    solarTerm: {
      domain: "solar-terms",
      enabled: record.solarTerm.enabled,
      availability: record.solarTerm.availability,
      astronomyProviderId: record.solarTerm.astronomyProviderId,
      sourceIds: [...record.solarTerm.sourceIds],
      ...(record.solarTerm.reason !== undefined ? { reason: record.solarTerm.reason } : {}),
    },
    auspiciousHours: {
      domain: "auspicious-hours",
      enabled: record.auspiciousHours.enabled,
      availability: record.auspiciousHours.availability,
      midnightConvention: record.auspiciousHours.midnightConvention,
      disclaimer: record.auspiciousHours.disclaimer,
      sourceIds: [...record.auspiciousHours.sourceIds],
      ...(record.auspiciousHours.reason !== undefined
        ? { reason: record.auspiciousHours.reason }
        : {}),
    },
  };
}

export function canonicalizeRuleVersionSummary(summary: RuleVersionSummary): RuleVersionSummary {
  const sortedFiles: Record<string, string> = {};
  for (const key of Object.keys(summary.files).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))) {
    const val = summary.files[key];
    if (val !== undefined) {
      sortedFiles[key] = val;
    }
  }
  return {
    version: summary.version,
    schemaVersion: summary.schemaVersion,
    engineCompatibility: summary.engineCompatibility,
    status: summary.status,
    checksum: summary.checksum,
    files: sortedFiles,
    supportedSolarRange: {
      minSolarYear: summary.supportedSolarRange.minSolarYear,
      maxSolarYear: summary.supportedSolarRange.maxSolarYear,
    },
    verifiedSolarRange:
      summary.verifiedSolarRange === null
        ? null
        : {
            minSolarYear: summary.verifiedSolarRange.minSolarYear,
            maxSolarYear: summary.verifiedSolarRange.maxSolarYear,
          },
    ...(summary.publishedAt !== undefined
      ? { publishedAt: normalizeIsoUtc(summary.publishedAt) }
      : {}),
    ...(summary.retiredAt !== undefined ? { retiredAt: normalizeIsoUtc(summary.retiredAt) } : {}),
    changelog: summary.changelog,
    sourceIds: [...summary.sourceIds].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)),
  };
}

export function buildPublishedRuleSnapshot(data: ValidatedVersionData): RuleSnapshot {
  const publishedSources = data.sources
    .filter((s) => s.status === "published")
    .map(canonicalizeRuleSource)
    .sort((a, b) => (a.sourceKey < b.sourceKey ? -1 : a.sourceKey > b.sourceKey ? 1 : 0));

  const publishedSourceKeySet = new Set(publishedSources.map((s) => s.sourceKey));

  const publishedRules = data.holidayRules
    .filter(
      (r) =>
        r.status === "published" &&
        r.sourceIds.length > 0 &&
        r.sourceIds.every((id) => publishedSourceKeySet.has(id)),
    )
    .map(canonicalizeHolidayRule)
    .sort((a, b) => (a.ruleKey < b.ruleKey ? -1 : a.ruleKey > b.ruleKey ? 1 : 0));

  const publishedOverrides = data.holidayOverrides
    .filter(
      (o) =>
        o.status === "published" &&
        o.sourceIds.length > 0 &&
        o.sourceIds.every((id) => publishedSourceKeySet.has(id)),
    )
    .map(canonicalizeHolidayOverride)
    .sort((a, b) => (a.overrideKey < b.overrideKey ? -1 : a.overrideKey > b.overrideKey ? 1 : 0));

  const normalizedSummary = canonicalizeRuleVersionSummary(data.summary);

  return {
    rulesVersion: normalizedSummary.version,
    schemaVersion: normalizedSummary.schemaVersion,
    engineCompatibility: normalizedSummary.engineCompatibility,
    checksum: normalizedSummary.checksum,
    ...(normalizedSummary.publishedAt !== undefined
      ? { publishedAt: normalizedSummary.publishedAt }
      : {}),
    supportedSolarRange: normalizedSummary.supportedSolarRange,
    verifiedSolarRange: normalizedSummary.verifiedSolarRange,
    sources: publishedSources,
    holidayRules: publishedRules,
    holidayOverrides: publishedOverrides,
    culturalRuleSet: canonicalizeCulturalRuleSet(data.culturalRuleSet),
  };
}

export function validateCalendarDataDirectory(
  dataDir: string = resolveDefaultCalendarDataDir(),
  options: ValidateOptions = {},
): ValidationReport {
  const issues: ValidationIssue[] = [];
  const versionsMap: Record<string, ValidatedVersionData> = {};

  // Step 1: Load & compile all 5 JSON Schemas (Draft 2020-12)
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  addFormats(ajv);

  const validators = new Map<string, ReturnType<typeof ajv.compile>>();
  const schemasDir = path.join(dataDir, "schemas");
  for (const schemaFile of REQUIRED_SCHEMA_FILES) {
    const schemaPath = path.join(schemasDir, schemaFile);
    const loaded = readJsonFile<Record<string, unknown>>(
      schemaPath,
      issues,
      1,
      `schemas/${schemaFile}`,
    );
    if (!loaded) {
      continue;
    }
    try {
      validators.set(schemaFile, ajv.compile(loaded.parsed));
    } catch (error) {
      issues.push({
        step: 1,
        path: `schemas/${schemaFile}`,
        code: "SCHEMA_COMPILE_ERROR",
        message: `Failed to compile schema ${schemaFile}: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  const manifestFile = readJsonFile<ReleaseManifestRecord>(
    path.join(dataDir, "manifest.json"),
    issues,
    1,
    "manifest.json",
  );
  if (!manifestFile) {
    return { ok: false, dataDir, versions: versionsMap, issues };
  }

  const validateManifest = validators.get("manifest.schema.json");
  if (validateManifest && !validateManifest(manifestFile.parsed)) {
    for (const err of validateManifest.errors ?? []) {
      issues.push({
        step: 1,
        path: `manifest.json${err.instancePath}`,
        code: "SCHEMA_VALIDATION_FAILED",
        message: err.message ?? "Manifest schema validation error",
      });
    }
  }

  const manifest = manifestFile.parsed;
  const seenVersions = new Set<string>();
  let activeSummary: RuleVersionSummary | undefined;

  for (const versionSummary of manifest.versions ?? []) {
    if (seenVersions.has(versionSummary.version)) {
      issues.push({
        step: 3,
        path: `manifest.json/versions/${versionSummary.version}`,
        code: "DUPLICATE_VERSION",
        message: `Duplicate rule version "${versionSummary.version}" in manifest.json.`,
      });
      continue;
    }
    seenVersions.add(versionSummary.version);
    if (versionSummary.version === manifest.activeVersion) {
      activeSummary = versionSummary;
    }

    const versionDir = path.join(dataDir, versionSummary.version);
    const isPublishedVersion = versionSummary.status === "published";

    // Step 2: Solar year range sanity
    const { minSolarYear, maxSolarYear } = versionSummary.supportedSolarRange;
    if (maxSolarYear < minSolarYear) {
      issues.push({
        step: 2,
        path: `manifest.json/versions/${versionSummary.version}/supportedSolarRange`,
        code: "INVALID_SOLAR_RANGE",
        message: `maxSolarYear (${maxSolarYear}) must be >= minSolarYear (${minSolarYear}).`,
      });
    }
    if (versionSummary.verifiedSolarRange !== null) {
      const vMin = versionSummary.verifiedSolarRange.minSolarYear;
      const vMax = versionSummary.verifiedSolarRange.maxSolarYear;
      if (vMax < vMin || vMin < minSolarYear || vMax > maxSolarYear) {
        issues.push({
          step: 2,
          path: `manifest.json/versions/${versionSummary.version}/verifiedSolarRange`,
          code: "INVALID_VERIFIED_RANGE",
          message: `verifiedSolarRange [${vMin}..${vMax}] must be within supportedSolarRange [${minSolarYear}..${maxSolarYear}].`,
        });
      }
    }

    // Step 5: Check file completeness & SHA-256 checksums
    const actualJsonFiles = listRelativeJsonFiles(versionDir);
    const manifestFileKeys = Object.keys(versionSummary.files ?? {}).sort((a, b) =>
      a < b ? -1 : a > b ? 1 : 0,
    );
    const manifestFileSet = new Set(manifestFileKeys);

    for (const diskRel of actualJsonFiles) {
      if (!manifestFileSet.has(diskRel)) {
        issues.push({
          step: 5,
          path: `${versionSummary.version}/${diskRel}`,
          code: "UNLISTED_VERSION_FILE",
          message: `File ${versionSummary.version}/${diskRel} exists on disk but is missing from manifest.files.`,
        });
      }
    }

    for (const relFile of manifestFileKeys) {
      const fullPath = path.join(versionDir, relFile);
      if (!fs.existsSync(fullPath)) {
        issues.push({
          step: 5,
          path: `${versionSummary.version}/${relFile}`,
          code: "MANIFEST_FILE_MISSING",
          message: `Manifest references missing file ${versionSummary.version}/${relFile}.`,
        });
        continue;
      }
      const rawBytes = fs.readFileSync(fullPath);
      const actualHash = computeSha256(rawBytes);
      const expectedHash = versionSummary.files[relFile];
      if (actualHash !== expectedHash) {
        issues.push({
          step: 5,
          path: `${versionSummary.version}/${relFile}`,
          code: "FILE_CHECKSUM_MISMATCH",
          message: `SHA-256 mismatch for ${versionSummary.version}/${relFile}: expected ${expectedHash}, actual ${actualHash}.`,
        });
      }
      if (isPublishedVersion) {
        checkNoMockPlaceholders(
          rawBytes.toString("utf8"),
          `${versionSummary.version}/${relFile}`,
          issues,
        );
      }
    }

    const expectedTotalChecksum = computeSnapshotChecksum(versionSummary.files ?? {});
    if (versionSummary.checksum !== expectedTotalChecksum) {
      issues.push({
        step: 5,
        path: `manifest.json/versions/${versionSummary.version}/checksum`,
        code: "SNAPSHOT_CHECKSUM_MISMATCH",
        message: `Aggregate checksum mismatch for ${versionSummary.version}: expected ${expectedTotalChecksum}, actual ${versionSummary.checksum}.`,
      });
    }

    // Load & validate sources.json
    const sourcesRel = `${versionSummary.version}/sources.json`;
    const sourcesLoaded = readJsonFile<SourcesFileEnvelope>(
      path.join(versionDir, "sources.json"),
      issues,
      1,
      sourcesRel,
    );
    if (sourcesLoaded) {
      const validateSources = validators.get("sources.schema.json");
      if (validateSources && !validateSources(sourcesLoaded.parsed)) {
        for (const err of validateSources.errors ?? []) {
          issues.push({
            step: 1,
            path: `${sourcesRel}${err.instancePath}`,
            code: "SCHEMA_VALIDATION_FAILED",
            message: err.message ?? "Sources schema validation error",
          });
        }
      }
      if (sourcesLoaded.parsed.rulesVersion !== versionSummary.version) {
        issues.push({
          step: 6,
          path: `${sourcesRel}/rulesVersion`,
          code: "VERSION_MISMATCH",
          message: `sources.json rulesVersion "${sourcesLoaded.parsed.rulesVersion}" !== "${versionSummary.version}".`,
        });
      }
      if (sourcesLoaded.parsed.schemaVersion !== versionSummary.schemaVersion) {
        issues.push({
          step: 6,
          path: `${sourcesRel}/schemaVersion`,
          code: "SCHEMA_VERSION_MISMATCH",
          message: `sources.json schemaVersion mismatch.`,
        });
      }
      if (!isValidIsoCivilDate(sourcesLoaded.parsed.generatedAt)) {
        issues.push({
          step: 2,
          path: `${sourcesRel}/generatedAt`,
          code: "INVALID_CIVIL_DATE",
          message: `Invalid generatedAt civil date "${sourcesLoaded.parsed.generatedAt}".`,
        });
      }
    }

    const sources = sourcesLoaded?.parsed.sources ?? [];
    const sourceByKey = new Map<string, RuleSourceRecord>();
    for (const src of sources) {
      if (src.id !== src.sourceKey) {
        issues.push({
          step: 3,
          path: `${sourcesRel}/sources/${src.sourceKey}`,
          code: "SOURCE_ID_KEY_MISMATCH",
          message: `RuleSource id "${src.id}" must match sourceKey "${src.sourceKey}".`,
        });
      }
      if (sourceByKey.has(src.sourceKey)) {
        issues.push({
          step: 3,
          path: `${sourcesRel}/sources/${src.sourceKey}`,
          code: "DUPLICATE_SOURCE_KEY",
          message: `Duplicate sourceKey "${src.sourceKey}" in ${sourcesRel}.`,
        });
      } else {
        sourceByKey.set(src.sourceKey, src);
      }

      if (!isValidIsoCivilDate(src.accessedAt)) {
        issues.push({
          step: 2,
          path: `${sourcesRel}/sources/${src.sourceKey}/accessedAt`,
          code: "INVALID_CIVIL_DATE",
          message: `Invalid accessedAt date "${src.accessedAt}".`,
        });
      }
      if (src.reviewedAt !== undefined) {
        if (!isValidIsoCivilDate(src.reviewedAt)) {
          issues.push({
            step: 2,
            path: `${sourcesRel}/sources/${src.sourceKey}/reviewedAt`,
            code: "INVALID_CIVIL_DATE",
            message: `Invalid reviewedAt date "${src.reviewedAt}".`,
          });
        } else if (src.reviewedAt < src.accessedAt) {
          issues.push({
            step: 2,
            path: `${sourcesRel}/sources/${src.sourceKey}/reviewedAt`,
            code: "REVIEWED_BEFORE_ACCESSED",
            message: `reviewedAt (${src.reviewedAt}) must be >= accessedAt (${src.accessedAt}).`,
          });
        }
      } else if (src.status === "published") {
        issues.push({
          step: 3,
          path: `${sourcesRel}/sources/${src.sourceKey}/reviewedAt`,
          code: "MISSING_REVIEWED_AT",
          message: `Published source "${src.sourceKey}" must specify reviewedAt.`,
        });
      }
    }

    // Validate manifest version.sourceIds exist (and published if version is published)
    for (const srcId of versionSummary.sourceIds ?? []) {
      const found = sourceByKey.get(srcId);
      if (!found) {
        issues.push({
          step: 3,
          path: `manifest.json/versions/${versionSummary.version}/sourceIds`,
          code: "MISSING_SOURCE_REFERENCE",
          message: `Manifest sourceId "${srcId}" does not exist in ${sourcesRel}.`,
        });
      } else if (isPublishedVersion && found.status !== "published") {
        issues.push({
          step: 3,
          path: `manifest.json/versions/${versionSummary.version}/sourceIds`,
          code: "UNPUBLISHED_SOURCE_REFERENCE",
          message: `Published version "${versionSummary.version}" references non-published source "${srcId}" (status=${found.status}).`,
        });
      }
    }

    // Load & validate holiday-rules.json
    const rulesRel = `${versionSummary.version}/holiday-rules.json`;
    const rulesLoaded = readJsonFile<HolidayRulesFileEnvelope>(
      path.join(versionDir, "holiday-rules.json"),
      issues,
      1,
      rulesRel,
    );
    if (rulesLoaded) {
      const validateRules = validators.get("holiday-rules.schema.json");
      if (validateRules && !validateRules(rulesLoaded.parsed)) {
        for (const err of validateRules.errors ?? []) {
          issues.push({
            step: 1,
            path: `${rulesRel}${err.instancePath}`,
            code: "SCHEMA_VALIDATION_FAILED",
            message: err.message ?? "Holiday rules schema validation error",
          });
        }
      }
      if (rulesLoaded.parsed.rulesVersion !== versionSummary.version) {
        issues.push({
          step: 6,
          path: `${rulesRel}/rulesVersion`,
          code: "VERSION_MISMATCH",
          message: `holiday-rules.json rulesVersion mismatch.`,
        });
      }
      if (!isValidIsoCivilDate(rulesLoaded.parsed.generatedAt)) {
        issues.push({
          step: 2,
          path: `${rulesRel}/generatedAt`,
          code: "INVALID_CIVIL_DATE",
          message: `Invalid generatedAt date in ${rulesRel}.`,
        });
      }
    }

    const holidayRules = rulesLoaded?.parsed.rules ?? [];
    const ruleKeySet = new Set<string>();
    for (const rule of holidayRules) {
      if (rule.id !== rule.ruleKey) {
        issues.push({
          step: 3,
          path: `${rulesRel}/rules/${rule.ruleKey}`,
          code: "RULE_ID_KEY_MISMATCH",
          message: `HolidayRule id "${rule.id}" must match ruleKey "${rule.ruleKey}".`,
        });
      }
      if (ruleKeySet.has(rule.ruleKey)) {
        issues.push({
          step: 3,
          path: `${rulesRel}/rules/${rule.ruleKey}`,
          code: "DUPLICATE_RULE_KEY",
          message: `Duplicate ruleKey "${rule.ruleKey}" in ${rulesRel}.`,
        });
      } else {
        ruleKeySet.add(rule.ruleKey);
      }

      // Explicit hard check against month = 13 and invalid solar/lunar dates
      if (
        rule.month !== null &&
        (!Number.isSafeInteger(rule.month) || rule.month < 1 || rule.month > 12)
      ) {
        issues.push({
          step: 2,
          path: `${rulesRel}/rules/${rule.ruleKey}/month`,
          code: "INVALID_MONTH_DOMAIN",
          message: `HolidayRule "${rule.ruleKey}" has invalid month ${String(rule.month)} (month=13 is strictly forbidden).`,
        });
      }
      if (rule.recurrence === "annual" && rule.month === null) {
        issues.push({
          step: 2,
          path: `${rulesRel}/rules/${rule.ruleKey}/month`,
          code: "ANNUAL_RULE_MISSING_MONTH",
          message: `Annual rule "${rule.ruleKey}" must define month 1..12.`,
        });
      }
      if (rule.recurrence === "lunar-monthly" && (rule.basis !== "lunar" || rule.month !== null)) {
        issues.push({
          step: 2,
          path: `${rulesRel}/rules/${rule.ruleKey}`,
          code: "INVALID_LUNAR_MONTHLY_RULE",
          message: `lunar-monthly rule "${rule.ruleKey}" must have basis="lunar" and month=null.`,
        });
      }
      if (rule.basis === "solar" && rule.month !== null) {
        // Validate against a leap year (2024) so 29/02 is permitted while 30/02, 31/02, 31/04 are rejected
        if (!isValidGregorianDate(2024, rule.month, rule.day)) {
          issues.push({
            step: 2,
            path: `${rulesRel}/rules/${rule.ruleKey}/day`,
            code: "INVALID_SOLAR_RULE_DATE",
            message: `Solar rule "${rule.ruleKey}" has non-existent calendar date ${rule.day}/${rule.month}.`,
          });
        }
      }
      if (rule.basis === "lunar" && (rule.day < 1 || rule.day > 30)) {
        issues.push({
          step: 2,
          path: `${rulesRel}/rules/${rule.ruleKey}/day`,
          code: "INVALID_LUNAR_RULE_DAY",
          message: `Lunar rule "${rule.ruleKey}" day must be 1..30.`,
        });
      }
      if (rule.category !== "public-holiday" && rule.isOfficialDayOff) {
        issues.push({
          step: 4,
          path: `${rulesRel}/rules/${rule.ruleKey}/isOfficialDayOff`,
          code: "INVALID_OFFICIAL_DAY_OFF",
          message: `Non-public-holiday rule "${rule.ruleKey}" cannot set isOfficialDayOff=true.`,
        });
      }
      if (
        rule.effectiveFromYear !== undefined &&
        rule.effectiveToYear !== undefined &&
        rule.effectiveToYear < rule.effectiveFromYear
      ) {
        issues.push({
          step: 2,
          path: `${rulesRel}/rules/${rule.ruleKey}/effectiveToYear`,
          code: "INVALID_EFFECTIVE_RANGE",
          message: `Rule "${rule.ruleKey}" effectiveToYear < effectiveFromYear.`,
        });
      }
      if (rule.sourceIds.length === 0) {
        issues.push({
          step: 3,
          path: `${rulesRel}/rules/${rule.ruleKey}/sourceIds`,
          code: "MISSING_SOURCE_REFERENCE",
          message: `Rule "${rule.ruleKey}" must cite at least one sourceId.`,
        });
      }
      for (const srcId of rule.sourceIds) {
        const src = sourceByKey.get(srcId);
        if (!src) {
          issues.push({
            step: 3,
            path: `${rulesRel}/rules/${rule.ruleKey}/sourceIds`,
            code: "MISSING_SOURCE_REFERENCE",
            message: `Rule "${rule.ruleKey}" cites unknown sourceId "${srcId}".`,
          });
        } else if (rule.status === "published" && src.status !== "published") {
          issues.push({
            step: 3,
            path: `${rulesRel}/rules/${rule.ruleKey}/sourceIds`,
            code: "UNPUBLISHED_SOURCE_REFERENCE",
            message: `Published rule "${rule.ruleKey}" cites non-published source "${srcId}".`,
          });
        }
      }
      if (isPublishedVersion && rule.status === "draft") {
        issues.push({
          step: 4,
          path: `${rulesRel}/rules/${rule.ruleKey}/status`,
          code: "DRAFT_IN_PUBLISHED_SNAPSHOT",
          message: `Published version "${versionSummary.version}" contains draft holiday rule "${rule.ruleKey}".`,
        });
      }
    }

    // Load & validate overrides/*.json
    const overrideRelFiles = manifestFileKeys.filter(
      (k) => k.startsWith("overrides/") && k.endsWith(".json"),
    );
    const allOverrides: HolidayOverrideRecord[] = [];
    const overrideKeySet = new Set<string>();
    const validateOverrideFile = validators.get("holiday-override.schema.json");

    for (const relOverride of overrideRelFiles) {
      const fullOverrideRel = `${versionSummary.version}/${relOverride}`;
      const loaded = readJsonFile<HolidayOverridesFileEnvelope>(
        path.join(versionDir, relOverride),
        issues,
        1,
        fullOverrideRel,
      );
      if (!loaded) {
        continue;
      }
      if (validateOverrideFile && !validateOverrideFile(loaded.parsed)) {
        for (const err of validateOverrideFile.errors ?? []) {
          issues.push({
            step: 1,
            path: `${fullOverrideRel}${err.instancePath}`,
            code: "SCHEMA_VALIDATION_FAILED",
            message: err.message ?? "Holiday override schema validation error",
          });
        }
      }
      if (loaded.parsed.rulesVersion !== versionSummary.version) {
        issues.push({
          step: 6,
          path: `${fullOverrideRel}/rulesVersion`,
          code: "VERSION_MISMATCH",
          message: `${fullOverrideRel} rulesVersion mismatch.`,
        });
      }
      if (!isValidIsoCivilDate(loaded.parsed.generatedAt)) {
        issues.push({
          step: 2,
          path: `${fullOverrideRel}/generatedAt`,
          code: "INVALID_CIVIL_DATE",
          message: `Invalid generatedAt date in ${fullOverrideRel}.`,
        });
      }

      const fileNameMatch = /^overrides\/(\d{4})\.json$/.exec(relOverride);
      if (!fileNameMatch) {
        issues.push({
          step: 2,
          path: fullOverrideRel,
          code: "INVALID_OVERRIDE_FILENAME",
          message: `Override file must follow overrides/<YYYY>.json naming.`,
        });
      } else if (Number(fileNameMatch[1]) !== loaded.parsed.targetYear) {
        issues.push({
          step: 2,
          path: `${fullOverrideRel}/targetYear`,
          code: "OVERRIDE_YEAR_MISMATCH",
          message: `Filename year ${fileNameMatch[1]} does not match targetYear ${loaded.parsed.targetYear}.`,
        });
      }

      for (const ovr of loaded.parsed.overrides ?? []) {
        if (ovr.id !== ovr.overrideKey) {
          issues.push({
            step: 3,
            path: `${fullOverrideRel}/overrides/${ovr.overrideKey}`,
            code: "OVERRIDE_ID_KEY_MISMATCH",
            message: `HolidayOverride id "${ovr.id}" must match overrideKey "${ovr.overrideKey}".`,
          });
        }
        if (overrideKeySet.has(ovr.overrideKey)) {
          issues.push({
            step: 3,
            path: `${fullOverrideRel}/overrides/${ovr.overrideKey}`,
            code: "DUPLICATE_OVERRIDE_KEY",
            message: `Duplicate overrideKey "${ovr.overrideKey}".`,
          });
        } else {
          overrideKeySet.add(ovr.overrideKey);
        }

        if (ovr.targetYear !== loaded.parsed.targetYear) {
          issues.push({
            step: 2,
            path: `${fullOverrideRel}/overrides/${ovr.overrideKey}/targetYear`,
            code: "OVERRIDE_YEAR_MISMATCH",
            message: `Override "${ovr.overrideKey}" targetYear ${ovr.targetYear} !== file targetYear ${loaded.parsed.targetYear}.`,
          });
        }
        if (!isValidGregorianDate(ovr.solarDate.year, ovr.solarDate.month, ovr.solarDate.day)) {
          issues.push({
            step: 2,
            path: `${fullOverrideRel}/overrides/${ovr.overrideKey}/solarDate`,
            code: "INVALID_SOLAR_DATE",
            message: `Override "${ovr.overrideKey}" has invalid Gregorian solarDate ${ovr.solarDate.year}-${ovr.solarDate.month}-${ovr.solarDate.day}.`,
          });
        }
        if (ovr.solarDate.year !== ovr.targetYear) {
          issues.push({
            step: 2,
            path: `${fullOverrideRel}/overrides/${ovr.overrideKey}/solarDate`,
            code: "OVERRIDE_SOLAR_YEAR_MISMATCH",
            message: `Override "${ovr.overrideKey}" solarDate.year (${ovr.solarDate.year}) !== targetYear (${ovr.targetYear}).`,
          });
        }
        if (
          (ovr.overrideType === "replace-rule" || ovr.overrideType === "cancel") &&
          !ovr.targetRuleKey
        ) {
          issues.push({
            step: 3,
            path: `${fullOverrideRel}/overrides/${ovr.overrideKey}/targetRuleKey`,
            code: "MISSING_TARGET_RULE_KEY",
            message: `Override "${ovr.overrideKey}" of type "${ovr.overrideType}" requires targetRuleKey.`,
          });
        }
        if (ovr.targetRuleKey && !ruleKeySet.has(ovr.targetRuleKey)) {
          issues.push({
            step: 3,
            path: `${fullOverrideRel}/overrides/${ovr.overrideKey}/targetRuleKey`,
            code: "UNKNOWN_TARGET_RULE_KEY",
            message: `Override "${ovr.overrideKey}" targets unknown ruleKey "${ovr.targetRuleKey}".`,
          });
        }
        if (
          (ovr.overrideType === "cancel" || ovr.overrideType === "annotate-swap") &&
          ovr.isOfficialDayOff
        ) {
          issues.push({
            step: 4,
            path: `${fullOverrideRel}/overrides/${ovr.overrideKey}/isOfficialDayOff`,
            code: "INVALID_OVERRIDE_DAY_OFF",
            message: `Override "${ovr.overrideKey}" of type "${ovr.overrideType}" must set isOfficialDayOff=false.`,
          });
        }
        for (const srcId of ovr.sourceIds) {
          const src = sourceByKey.get(srcId);
          if (!src) {
            issues.push({
              step: 3,
              path: `${fullOverrideRel}/overrides/${ovr.overrideKey}/sourceIds`,
              code: "MISSING_SOURCE_REFERENCE",
              message: `Override "${ovr.overrideKey}" cites unknown sourceId "${srcId}".`,
            });
          } else if (ovr.status === "published" && src.status !== "published") {
            issues.push({
              step: 3,
              path: `${fullOverrideRel}/overrides/${ovr.overrideKey}/sourceIds`,
              code: "UNPUBLISHED_SOURCE_REFERENCE",
              message: `Published override "${ovr.overrideKey}" cites non-published source "${srcId}".`,
            });
          }
        }
        if (isPublishedVersion && ovr.status === "draft") {
          issues.push({
            step: 4,
            path: `${fullOverrideRel}/overrides/${ovr.overrideKey}/status`,
            code: "DRAFT_IN_PUBLISHED_SNAPSHOT",
            message: `Published version "${versionSummary.version}" contains draft override "${ovr.overrideKey}".`,
          });
        }
        allOverrides.push(ovr);
      }
    }

    // Load & validate cultural-rules.json
    const culturalRel = `${versionSummary.version}/cultural-rules.json`;
    const culturalLoaded = readJsonFile<CulturalRulesFileEnvelope>(
      path.join(versionDir, "cultural-rules.json"),
      issues,
      1,
      culturalRel,
    );
    if (culturalLoaded) {
      const validateCultural = validators.get("cultural-rules.schema.json");
      if (validateCultural && !validateCultural(culturalLoaded.parsed)) {
        for (const err of validateCultural.errors ?? []) {
          issues.push({
            step: 1,
            path: `${culturalRel}${err.instancePath}`,
            code: "SCHEMA_VALIDATION_FAILED",
            message: err.message ?? "Cultural rules schema validation error",
          });
        }
      }
      if (culturalLoaded.parsed.rulesVersion !== versionSummary.version) {
        issues.push({
          step: 6,
          path: `${culturalRel}/rulesVersion`,
          code: "VERSION_MISMATCH",
          message: `cultural-rules.json rulesVersion mismatch.`,
        });
      }
      if (!isValidIsoCivilDate(culturalLoaded.parsed.generatedAt)) {
        issues.push({
          step: 2,
          path: `${culturalRel}/generatedAt`,
          code: "INVALID_CIVIL_DATE",
          message: `Invalid generatedAt date in ${culturalRel}.`,
        });
      }
      const culturalDomains = [
        culturalLoaded.parsed.canChi,
        culturalLoaded.parsed.solarTerm,
        culturalLoaded.parsed.auspiciousHours,
      ];
      for (const domainCfg of culturalDomains) {
        if (domainCfg.enabled && domainCfg.availability !== "verified") {
          issues.push({
            step: 4,
            path: `${culturalRel}/${domainCfg.domain}`,
            code: "CULTURAL_GATE_VIOLATION",
            message: `Enabled cultural domain "${domainCfg.domain}" must have availability="verified".`,
          });
        }
        if (!domainCfg.enabled && domainCfg.availability !== "unavailable") {
          issues.push({
            step: 4,
            path: `${culturalRel}/${domainCfg.domain}`,
            code: "CULTURAL_GATE_VIOLATION",
            message: `Disabled cultural domain "${domainCfg.domain}" must have availability="unavailable".`,
          });
        }
        if (domainCfg.enabled && domainCfg.sourceIds.length === 0) {
          issues.push({
            step: 4,
            path: `${culturalRel}/${domainCfg.domain}/sourceIds`,
            code: "CULTURAL_MISSING_SOURCES",
            message: `Enabled cultural domain "${domainCfg.domain}" requires at least one published sourceId.`,
          });
        }
        for (const srcId of domainCfg.sourceIds) {
          const src = sourceByKey.get(srcId);
          if (!src) {
            issues.push({
              step: 3,
              path: `${culturalRel}/${domainCfg.domain}/sourceIds`,
              code: "MISSING_SOURCE_REFERENCE",
              message: `Cultural domain "${domainCfg.domain}" cites unknown sourceId "${srcId}".`,
            });
          } else if (culturalLoaded.parsed.status === "published" && src.status !== "published") {
            issues.push({
              step: 3,
              path: `${culturalRel}/${domainCfg.domain}/sourceIds`,
              code: "UNPUBLISHED_SOURCE_REFERENCE",
              message: `Published cultural rule set cites non-published source "${srcId}".`,
            });
          }
        }
      }
      if (isPublishedVersion && culturalLoaded.parsed.status === "draft") {
        issues.push({
          step: 4,
          path: `${culturalRel}/status`,
          code: "DRAFT_IN_PUBLISHED_SNAPSHOT",
          message: `Published version "${versionSummary.version}" contains draft cultural-rules.json.`,
        });
      }
    }

    if (culturalLoaded) {
      const culturalRecord: CulturalRuleSetRecord = {
        version: culturalLoaded.parsed.rulesVersion,
        status: culturalLoaded.parsed.status,
        canChi: culturalLoaded.parsed.canChi,
        solarTerm: culturalLoaded.parsed.solarTerm,
        auspiciousHours: culturalLoaded.parsed.auspiciousHours,
      };
      versionsMap[versionSummary.version] = {
        summary: canonicalizeRuleVersionSummary(versionSummary),
        sources: sources.map(canonicalizeRuleSource),
        holidayRules: holidayRules.map(canonicalizeHolidayRule),
        holidayOverrides: allOverrides.map(canonicalizeHolidayOverride),
        culturalRuleSet: canonicalizeCulturalRuleSet(culturalRecord),
        culturalRulesChecksum: computeSha256(culturalLoaded.raw),
      };
    }
  }

  // Step 4 & Step 6: Active version must exist and must be published (never draft/retired)
  if (!activeSummary) {
    issues.push({
      step: 6,
      path: "manifest.json/activeVersion",
      code: "ACTIVE_VERSION_NOT_FOUND",
      message: `activeVersion "${manifest.activeVersion}" does not exist in manifest.versions.`,
    });
  } else if (!options.allowDraftActiveVersion && activeSummary.status !== "published") {
    issues.push({
      step: 4,
      path: "manifest.json/activeVersion",
      code: "ACTIVE_VERSION_NOT_PUBLISHED",
      message: `activeVersion "${manifest.activeVersion}" has status "${activeSummary.status}" (must be "published" for public release).`,
    });
  }

  return {
    ok: issues.length === 0,
    dataDir,
    manifest,
    activeVersion: manifest.activeVersion,
    versions: versionsMap,
    issues,
  };
}
