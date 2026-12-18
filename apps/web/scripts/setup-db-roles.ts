import { setupLeastPrivilegeRoles } from "../src/server/db/db-roles";

async function main(): Promise<void> {
  const result = await setupLeastPrivilegeRoles();
  console.log(
    JSON.stringify(
      {
        status: "ok",
        database: result.database,
        roUser: result.roUser,
        roPrivilege: "SELECT ONLY",
        roTables: result.roTables,
        migratorUser: result.migratorUser,
      },
      null,
      2,
    ),
  );
}

main().catch((error: unknown) => {
  console.error(
    `[db:setup-roles] FAILED: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
