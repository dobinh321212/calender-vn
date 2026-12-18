import { runBackupRestoreDrill } from "../src/server/db/backup-restore-drill";

async function main(): Promise<void> {
  const result = await runBackupRestoreDrill();
  console.log(JSON.stringify({ status: "ok", ...result }, null, 2));
}

main().catch((error: unknown) => {
  console.error(
    `[db:backup-drill] FAILED: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
