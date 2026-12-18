import { publishCalendarVersion } from "../src/server/db/calendar-lifecycle";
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
  if (!version) {
    console.error(
      "Usage: calendar:publish --version <version> [--checksum <sha256:...>] [--actor <name>]",
    );
    process.exit(1);
  }

  const expectedChecksum = readArgValue(args, "--checksum");
  const activatedBy = readArgValue(args, "--actor") ?? "cli:calendar:publish";

  const prisma = createPrismaClient(getMigratorDatabaseUrl());
  try {
    const result = await publishCalendarVersion(prisma, {
      version,
      expectedChecksum,
      activatedBy,
    });
    console.log(JSON.stringify({ status: "ok", ...result }, null, 2));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(
    `[calendar:publish] FAILED: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
