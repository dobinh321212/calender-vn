import {
  resolveDefaultCalendarDataDir,
  validateCalendarDataDirectory,
} from "../src/server/db/calendar-data-validator";

function readArgValue(args: string[], flag: string): string | undefined {
  const index = args.indexOf(flag);
  if (index === -1) {
    return undefined;
  }
  return args[index + 1];
}

function main(): void {
  const args = process.argv.slice(2);
  const dataDir = readArgValue(args, "--dir") ?? resolveDefaultCalendarDataDir();
  const report = validateCalendarDataDirectory(dataDir);

  if (!report.ok) {
    console.error(`[calendar:validate] FAILED (${report.issues.length} issue(s)) in ${dataDir}:`);
    for (const issue of report.issues) {
      console.error(`  - [Step ${issue.step}] ${issue.code} (${issue.path}): ${issue.message}`);
    }
    process.exit(1);
  }

  const versionSummaries = Object.values(report.versions).map((v) => ({
    version: v.summary.version,
    status: v.summary.status,
    checksum: v.summary.checksum,
    sources: v.sources.length,
    holidayRules: v.holidayRules.length,
    holidayOverrides: v.holidayOverrides.length,
    culturalStatus: v.culturalRuleSet.status,
    fr07Enabled: {
      canChi: v.culturalRuleSet.canChi.enabled,
      solarTerm: v.culturalRuleSet.solarTerm.enabled,
      auspiciousHours: v.culturalRuleSet.auspiciousHours.enabled,
    },
  }));

  console.log(
    JSON.stringify(
      {
        status: "ok",
        dataDir: report.dataDir,
        activeVersion: report.activeVersion,
        versions: versionSummaries,
      },
      null,
      2,
    ),
  );
}

main();
