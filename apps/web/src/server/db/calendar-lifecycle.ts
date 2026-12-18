import {
  CalendarRuleSetType,
  HolidayCategory as PrismaHolidayCategory,
  HolidayOverrideType as PrismaHolidayOverrideType,
  HolidayRecurrence as PrismaHolidayRecurrence,
  HolidayRuleBasis as PrismaHolidayRuleBasis,
  HolidaySignificance as PrismaHolidaySignificance,
  LeapMonthPolicy as PrismaLeapMonthPolicy,
  OfficialDayOffScope as PrismaOfficialDayOffScope,
  RuleLifecycleStatus as PrismaRuleLifecycleStatus,
  RuleSourceType as PrismaRuleSourceType,
  type Prisma,
  type PrismaClient,
} from "@prisma/client";
import type {
  HolidayCategory,
  HolidayOverrideAction,
  HolidayRecurrence,
  HolidayRuleBasis,
  HolidaySignificance,
  LeapMonthPolicy,
  OfficialDayOffScope,
  RuleLifecycleStatus,
  RuleSourceType,
} from "@lich-viet/calendar-engine";
import {
  resolveDefaultCalendarDataDir,
  validateCalendarDataDirectory,
  type ValidatedVersionData,
} from "./calendar-data-validator";

function toPrismaStatus(value: RuleLifecycleStatus): PrismaRuleLifecycleStatus {
  switch (value) {
    case "draft":
      return PrismaRuleLifecycleStatus.draft;
    case "published":
      return PrismaRuleLifecycleStatus.published;
    case "retired":
      return PrismaRuleLifecycleStatus.retired;
  }
}

function toPrismaSourceType(value: RuleSourceType): PrismaRuleSourceType {
  switch (value) {
    case "legal-statute":
      return PrismaRuleSourceType.legal_statute;
    case "gov-announcement":
      return PrismaRuleSourceType.gov_announcement;
    case "astronomical-ephemeris":
      return PrismaRuleSourceType.astronomical_ephemeris;
    case "editorial-reference":
      return PrismaRuleSourceType.editorial_reference;
  }
}

function toPrismaBasis(value: HolidayRuleBasis): PrismaHolidayRuleBasis {
  switch (value) {
    case "solar":
      return PrismaHolidayRuleBasis.solar;
    case "lunar":
      return PrismaHolidayRuleBasis.lunar;
  }
}

function toPrismaRecurrence(value: HolidayRecurrence): PrismaHolidayRecurrence {
  switch (value) {
    case "annual":
      return PrismaHolidayRecurrence.annual;
    case "lunar-monthly":
      return PrismaHolidayRecurrence.lunar_monthly;
  }
}

function toPrismaCategory(value: HolidayCategory): PrismaHolidayCategory {
  switch (value) {
    case "public-holiday":
      return PrismaHolidayCategory.public_holiday;
    case "commemoration":
      return PrismaHolidayCategory.commemoration;
    case "tradition":
      return PrismaHolidayCategory.tradition;
  }
}

function toPrismaLeapMonthPolicy(value: LeapMonthPolicy): PrismaLeapMonthPolicy {
  switch (value) {
    case "regular-only":
      return PrismaLeapMonthPolicy.regular_only;
    case "leap-only":
      return PrismaLeapMonthPolicy.leap_only;
    case "both":
      return PrismaLeapMonthPolicy.both;
  }
}

function toPrismaSignificance(value: HolidaySignificance): PrismaHolidaySignificance {
  switch (value) {
    case "major":
      return PrismaHolidaySignificance.major;
    case "standard":
      return PrismaHolidaySignificance.standard;
    case "monthly-observance":
      return PrismaHolidaySignificance.monthly_observance;
  }
}

function toPrismaOverrideType(value: HolidayOverrideAction): PrismaHolidayOverrideType {
  switch (value) {
    case "add-day-off":
      return PrismaHolidayOverrideType.add_day_off;
    case "replace-rule":
      return PrismaHolidayOverrideType.replace_rule;
    case "cancel":
      return PrismaHolidayOverrideType.cancel;
    case "annotate-swap":
      return PrismaHolidayOverrideType.annotate_swap;
  }
}

function toPrismaAppliesTo(
  value: OfficialDayOffScope | undefined,
): PrismaOfficialDayOffScope | null {
  if (value === undefined) {
    return null;
  }
  switch (value) {
    case "all":
      return PrismaOfficialDayOffScope.all;
    case "public-sector":
      return PrismaOfficialDayOffScope.public_sector;
    case "note-enterprise":
      return PrismaOfficialDayOffScope.note_enterprise;
  }
}

function parseIsoCivilDateToUtcDate(isoDate: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    throw new Error(`Invalid ISO civil date: ${isoDate}`);
  }
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

function solarDateToUtcDate(solar: { year: number; month: number; day: number }): Date {
  return new Date(Date.UTC(solar.year, solar.month - 1, solar.day));
}

export interface ImportCalendarVersionOptions {
  readonly dataDir?: string;
  readonly version?: string;
  readonly publish?: boolean;
  readonly activatedBy?: string;
  readonly allowDraftImport?: boolean;
}

export interface ImportCalendarVersionResult {
  readonly version: string;
  readonly ruleVersionId: bigint;
  readonly action: "created" | "updated-draft" | "idempotent-noop";
  readonly published: boolean;
  readonly counts: {
    readonly sources: number;
    readonly holidayRules: number;
    readonly holidayOverrides: number;
    readonly calendarRuleSets: number;
  };
}

export async function importValidatedVersionToMySql(
  prisma: PrismaClient,
  versionData: ValidatedVersionData,
  options: { readonly publish?: boolean; readonly activatedBy?: string } = {},
): Promise<ImportCalendarVersionResult> {
  const summary = versionData.summary;
  const activatedBy = options.activatedBy ?? "cli:calendar:import";

  return prisma.$transaction(async (tx) => {
    const existing = await tx.ruleVersion.findUnique({
      where: { version: summary.version },
    });

    if (
      existing &&
      (existing.status === PrismaRuleLifecycleStatus.published ||
        existing.status === PrismaRuleLifecycleStatus.retired)
    ) {
      if (existing.checksumSha256 !== summary.checksum) {
        throw new Error(
          `IMMUTABLE_VERSION_MISMATCH: Version "${summary.version}" is already ${existing.status} with checksum ${existing.checksumSha256}; refusing to overwrite with ${summary.checksum}. Bump version instead.`,
        );
      }

      let didPublish = false;
      if (options.publish && existing.status === PrismaRuleLifecycleStatus.published) {
        await activateRuleVersionInTx(tx, existing.id, activatedBy);
        didPublish = true;
      }

      const [sourcesCount, rulesCount, overridesCount, ruleSetsCount] = await Promise.all([
        tx.ruleVersionSource.count({ where: { ruleVersionId: existing.id } }),
        tx.holidayRule.count({ where: { ruleVersionId: existing.id } }),
        tx.holidayOverride.count({ where: { ruleVersionId: existing.id } }),
        tx.calendarRuleSet.count({ where: { ruleVersionId: existing.id } }),
      ]);

      return {
        version: summary.version,
        ruleVersionId: existing.id,
        action: "idempotent-noop",
        published: didPublish,
        counts: {
          sources: sourcesCount,
          holidayRules: rulesCount,
          holidayOverrides: overridesCount,
          calendarRuleSets: ruleSetsCount,
        },
      };
    }

    let ruleVersionId: bigint;
    let action: "created" | "updated-draft";

    const filesManifestJson: Prisma.InputJsonObject = { ...summary.files };

    if (existing) {
      // Safe overwrite for draft version only
      await tx.holidayOverride.deleteMany({ where: { ruleVersionId: existing.id } });
      await tx.holidayRule.deleteMany({ where: { ruleVersionId: existing.id } });
      await tx.calendarRuleSet.deleteMany({ where: { ruleVersionId: existing.id } });
      await tx.ruleVersionSource.deleteMany({ where: { ruleVersionId: existing.id } });

      const updated = await tx.ruleVersion.update({
        where: { id: existing.id },
        data: {
          schemaVersion: summary.schemaVersion,
          engineCompatibility: summary.engineCompatibility,
          status: toPrismaStatus(summary.status),
          checksumSha256: summary.checksum,
          filesManifestJson,
          minSolarYear: summary.supportedSolarRange.minSolarYear,
          maxSolarYear: summary.supportedSolarRange.maxSolarYear,
          verifiedMinSolarYear: summary.verifiedSolarRange?.minSolarYear ?? null,
          verifiedMaxSolarYear: summary.verifiedSolarRange?.maxSolarYear ?? null,
          changelog: summary.changelog,
          publishedAt: summary.publishedAt ? new Date(summary.publishedAt) : null,
          retiredAt: summary.retiredAt ? new Date(summary.retiredAt) : null,
        },
      });
      ruleVersionId = updated.id;
      action = "updated-draft";
    } else {
      const created = await tx.ruleVersion.create({
        data: {
          version: summary.version,
          schemaVersion: summary.schemaVersion,
          engineCompatibility: summary.engineCompatibility,
          status: toPrismaStatus(summary.status),
          checksumSha256: summary.checksum,
          filesManifestJson,
          minSolarYear: summary.supportedSolarRange.minSolarYear,
          maxSolarYear: summary.supportedSolarRange.maxSolarYear,
          verifiedMinSolarYear: summary.verifiedSolarRange?.minSolarYear ?? null,
          verifiedMaxSolarYear: summary.verifiedSolarRange?.maxSolarYear ?? null,
          changelog: summary.changelog,
          publishedAt: summary.publishedAt ? new Date(summary.publishedAt) : null,
          retiredAt: summary.retiredAt ? new Date(summary.retiredAt) : null,
        },
      });
      ruleVersionId = created.id;
      action = "created";
    }

    // Upsert rule_sources (never downgrade a published source to draft)
    const sourceIdByKey = new Map<string, bigint>();
    const primarySourceKeys = new Set(summary.sourceIds);

    for (const src of versionData.sources) {
      const existingSource = await tx.ruleSource.findUnique({
        where: { sourceKey: src.sourceKey },
      });

      const nextStatus =
        existingSource?.status === PrismaRuleLifecycleStatus.published && src.status === "draft"
          ? PrismaRuleLifecycleStatus.published
          : toPrismaStatus(src.status);

      const upserted = await tx.ruleSource.upsert({
        where: { sourceKey: src.sourceKey },
        create: {
          sourceKey: src.sourceKey,
          title: src.title,
          publisher: src.publisher,
          sourceType: toPrismaSourceType(src.sourceType),
          version: src.version,
          license: src.license,
          referenceUrl: src.referenceUrl ?? null,
          accessedOn: parseIsoCivilDateToUtcDate(src.accessedAt),
          reviewedOn: src.reviewedAt ? parseIsoCivilDateToUtcDate(src.reviewedAt) : null,
          reviewedBy: src.reviewedBy ?? null,
          status: toPrismaStatus(src.status),
        },
        update: {
          title: src.title,
          publisher: src.publisher,
          sourceType: toPrismaSourceType(src.sourceType),
          version: src.version,
          license: src.license,
          referenceUrl: src.referenceUrl ?? null,
          accessedOn: parseIsoCivilDateToUtcDate(src.accessedAt),
          reviewedOn: src.reviewedAt
            ? parseIsoCivilDateToUtcDate(src.reviewedAt)
            : (existingSource?.reviewedOn ?? null),
          reviewedBy: src.reviewedBy ?? existingSource?.reviewedBy ?? null,
          status: nextStatus,
        },
      });
      sourceIdByKey.set(src.sourceKey, upserted.id);
    }

    // Link rule_version_sources
    for (const src of versionData.sources) {
      const ruleSourceId = sourceIdByKey.get(src.sourceKey);
      if (ruleSourceId === undefined) {
        throw new Error(`Missing upserted source ID for ${src.sourceKey}`);
      }
      await tx.ruleVersionSource.create({
        data: {
          ruleVersionId,
          ruleSourceId,
          isPrimary: primarySourceKeys.has(src.sourceKey),
        },
      });
    }

    // Insert holiday_rules
    for (const rule of versionData.holidayRules) {
      await tx.holidayRule.create({
        data: {
          ruleVersionId,
          ruleKey: rule.ruleKey,
          title: rule.title,
          shortNote: rule.shortNote ?? null,
          basis: toPrismaBasis(rule.basis),
          recurrence: toPrismaRecurrence(rule.recurrence),
          month: rule.month,
          day: rule.day,
          category: toPrismaCategory(rule.category),
          leapMonthPolicy: toPrismaLeapMonthPolicy(rule.leapMonthPolicy),
          significance: toPrismaSignificance(rule.significance),
          isOfficialDayOff: rule.isOfficialDayOff,
          effectiveFromYear: rule.effectiveFromYear ?? null,
          effectiveToYear: rule.effectiveToYear ?? null,
          sourceKeysJson: [...rule.sourceIds],
          status: toPrismaStatus(rule.status),
        },
      });
    }

    // Insert holiday_overrides
    for (const ovr of versionData.holidayOverrides) {
      const primaryKey = ovr.sourceIds[0];
      const primarySourceId = primaryKey ? sourceIdByKey.get(primaryKey) : undefined;
      if (primarySourceId === undefined) {
        throw new Error(
          `Missing primary source "${primaryKey ?? ""}" for override "${ovr.overrideKey}".`,
        );
      }
      await tx.holidayOverride.create({
        data: {
          ruleVersionId,
          primarySourceId,
          overrideKey: ovr.overrideKey,
          targetYear: ovr.targetYear,
          overrideType: toPrismaOverrideType(ovr.overrideType),
          targetRuleKey: ovr.targetRuleKey ?? null,
          title: ovr.title,
          solarDate: solarDateToUtcDate(ovr.solarDate),
          category: toPrismaCategory(ovr.category),
          significance: toPrismaSignificance(ovr.significance),
          isOfficialDayOff: ovr.isOfficialDayOff,
          appliesTo: toPrismaAppliesTo(ovr.appliesTo),
          announcementRef: ovr.announcementRef,
          sourceKeysJson: [...ovr.sourceIds],
          status: toPrismaStatus(ovr.status),
        },
      });
    }

    // Insert calendar_rule_sets (cultural-bundle)
    const culturalSources = Array.from(
      new Set([
        ...versionData.culturalRuleSet.canChi.sourceIds,
        ...versionData.culturalRuleSet.solarTerm.sourceIds,
        ...versionData.culturalRuleSet.auspiciousHours.sourceIds,
      ]),
    ).sort();

    await tx.calendarRuleSet.create({
      data: {
        ruleVersionId,
        ruleType: CalendarRuleSetType.cultural_bundle,
        status: toPrismaStatus(versionData.culturalRuleSet.status),
        payloadJson: versionData.culturalRuleSet as unknown as Prisma.InputJsonObject,
        checksumSha256: versionData.culturalRulesChecksum,
        sourceKeysJson: culturalSources,
      },
    });

    let didPublish = false;
    if (options.publish) {
      if (summary.status !== "published") {
        throw new Error(
          `Cannot publish version "${summary.version}" because its status is "${summary.status}" (must be "published").`,
        );
      }
      await activateRuleVersionInTx(tx, ruleVersionId, activatedBy);
      didPublish = true;
    }

    return {
      version: summary.version,
      ruleVersionId,
      action,
      published: didPublish,
      counts: {
        sources: versionData.sources.length,
        holidayRules: versionData.holidayRules.length,
        holidayOverrides: versionData.holidayOverrides.length,
        calendarRuleSets: 1,
      },
    };
  });
}

async function activateRuleVersionInTx(
  tx: Prisma.TransactionClient,
  targetRuleVersionId: bigint,
  activatedBy: string,
): Promise<void> {
  const existingPointer = await tx.activeRuleVersion.findUnique({
    where: { singletonKey: 1 },
  });

  if (!existingPointer) {
    await tx.activeRuleVersion.create({
      data: {
        singletonKey: 1,
        ruleVersionId: targetRuleVersionId,
        previousVersionId: null,
        activatedAt: new Date(),
        activatedBy,
      },
    });
    return;
  }

  if (existingPointer.ruleVersionId === targetRuleVersionId) {
    return;
  }

  await tx.activeRuleVersion.update({
    where: { singletonKey: 1 },
    data: {
      previousVersionId: existingPointer.ruleVersionId,
      ruleVersionId: targetRuleVersionId,
      activatedAt: new Date(),
      activatedBy,
    },
  });
}

export async function importCalendarVersionFromDisk(
  prisma: PrismaClient,
  options: ImportCalendarVersionOptions = {},
): Promise<ImportCalendarVersionResult> {
  const dataDir = options.dataDir ?? resolveDefaultCalendarDataDir();
  const report = validateCalendarDataDirectory(dataDir, {
    allowDraftActiveVersion: options.allowDraftImport === true,
  });

  if (!report.ok) {
    const details = report.issues
      .map((i) => `[Step ${i.step}] ${i.code} (${i.path}): ${i.message}`)
      .join("\n");
    throw new Error(`Calendar data validation failed:\n${details}`);
  }

  const targetVersion = options.version ?? report.activeVersion;
  if (!targetVersion) {
    throw new Error("No target version specified and manifest.activeVersion is missing.");
  }

  const versionData = report.versions[targetVersion];
  if (!versionData) {
    throw new Error(`Version "${targetVersion}" not found in validated calendar data.`);
  }

  return importValidatedVersionToMySql(prisma, versionData, {
    publish: options.publish,
    activatedBy: options.activatedBy,
  });
}

export interface PublishVersionResult {
  readonly version: string;
  readonly previousVersion: string | null;
  readonly checksum: string;
  readonly activatedBy: string;
}

export async function publishCalendarVersion(
  prisma: PrismaClient,
  options: {
    readonly version: string;
    readonly expectedChecksum?: string;
    readonly activatedBy?: string;
  },
): Promise<PublishVersionResult> {
  const activatedBy = options.activatedBy ?? "cli:calendar:publish";

  return prisma.$transaction(async (tx) => {
    const target = await tx.ruleVersion.findUnique({
      where: { version: options.version },
    });

    if (!target) {
      throw new Error(`Rule version "${options.version}" does not exist in MySQL.`);
    }
    if (target.status !== PrismaRuleLifecycleStatus.published) {
      throw new Error(
        `Refusing to activate version "${options.version}" with status "${target.status}". Only "published" versions may become active.`,
      );
    }
    if (options.expectedChecksum && target.checksumSha256 !== options.expectedChecksum) {
      throw new Error(
        `Checksum mismatch for "${options.version}": DB has ${target.checksumSha256}, expected ${options.expectedChecksum}.`,
      );
    }

    const currentPointer = await tx.activeRuleVersion.findUnique({
      where: { singletonKey: 1 },
      include: { ruleVersion: { select: { version: true } } },
    });

    await activateRuleVersionInTx(tx, target.id, activatedBy);

    return {
      version: target.version,
      previousVersion:
        currentPointer && currentPointer.ruleVersionId !== target.id
          ? currentPointer.ruleVersion.version
          : null,
      checksum: target.checksumSha256,
      activatedBy,
    };
  });
}

export interface RollbackVersionResult {
  readonly rolledBackFrom: string;
  readonly activeVersion: string;
  readonly retiredPreviousActive: boolean;
  readonly activatedBy: string;
}

export async function rollbackCalendarVersion(
  prisma: PrismaClient,
  options: {
    readonly targetVersion?: string;
    readonly retireCurrent?: boolean;
    readonly activatedBy?: string;
  } = {},
): Promise<RollbackVersionResult> {
  const activatedBy = options.activatedBy ?? "cli:calendar:rollback";

  return prisma.$transaction(async (tx) => {
    const pointer = await tx.activeRuleVersion.findUnique({
      where: { singletonKey: 1 },
      include: {
        ruleVersion: true,
        previousVersion: true,
      },
    });

    if (!pointer) {
      throw new Error("No active_rule_version row exists to roll back.");
    }

    const target = options.targetVersion
      ? await tx.ruleVersion.findUnique({ where: { version: options.targetVersion } })
      : pointer.previousVersion;

    if (!target) {
      throw new Error(
        options.targetVersion
          ? `Rollback target version "${options.targetVersion}" does not exist.`
          : "No previous_version_id recorded on active_rule_version.",
      );
    }

    if (target.id === pointer.ruleVersionId) {
      throw new Error(`Rollback target "${target.version}" is already the active version.`);
    }

    if (target.status !== PrismaRuleLifecycleStatus.published) {
      throw new Error(
        `Rollback target "${target.version}" has status "${target.status}" (must be "published").`,
      );
    }

    await tx.activeRuleVersion.update({
      where: { singletonKey: 1 },
      data: {
        ruleVersionId: target.id,
        previousVersionId: pointer.ruleVersionId,
        activatedAt: new Date(),
        activatedBy,
      },
    });

    if (options.retireCurrent) {
      await tx.ruleVersion.update({
        where: { id: pointer.ruleVersionId },
        data: {
          status: PrismaRuleLifecycleStatus.retired,
          retiredAt: new Date(),
        },
      });
    }

    return {
      rolledBackFrom: pointer.ruleVersion.version,
      activeVersion: target.version,
      retiredPreviousActive: Boolean(options.retireCurrent),
      activatedBy,
    };
  });
}
