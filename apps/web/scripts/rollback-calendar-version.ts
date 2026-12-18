import { rollbackCalendarVersion } from "../src/server/db/calendar-lifecycle";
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
  const targetVersion = readArgValue(args, "--to");
  const retireCurrent = args.includes("--retire-current");
  const activatedBy = readArgValue(args, "--actor") ?? "cli:calendar:rollback";

  const prisma = createPrismaClient(getMigratorDatabaseUrl());
  try {
    const result = await rollbackCalendarVersion(prisma, {
      targetVersion,
      retireCurrent,
      activatedBy,
    });
    console.log(JSON.stringify({ status: "ok", ...result }, null, 2));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(
    `[calendar:rollback] FAILED: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
