import { importCalendarVersionFromDisk } from "../src/server/db/calendar-lifecycle";
import { createPrismaClient, getMigratorDatabaseUrl } from "../src/server/db/prisma";

function readArgValue(args: string[], flag: string): string | undefined {
  const index = args.indexOf(flag);
  if (index === -1) {
    return undefined;
  }
  return args[index + 1];
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const version = readArgValue(args, "--version");
  const dataDir = readArgValue(args, "--dir");
  const activatedBy = readArgValue(args, "--actor") ?? "cli:calendar:import";
  const publish = args.includes("--publish");

  const prisma = createPrismaClient(getMigratorDatabaseUrl());
  try {
    const result = await importCalendarVersionFromDisk(prisma, {
      version,
      dataDir,
      publish,
      activatedBy,
    });
    console.log(
      JSON.stringify(
        {
          status: "ok",
          version: result.version,
          ruleVersionId: result.ruleVersionId.toString(),
          action: result.action,
          published: result.published,
          counts: result.counts,
        },
        null,
        2,
      ),
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(
    `[calendar:import] FAILED: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
