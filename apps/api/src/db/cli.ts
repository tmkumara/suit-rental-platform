import { databaseTarget, openDatabase } from "./connection.js";
import { migrateFoundation, validateFoundation } from "./operations.js";
import { seedFoundation } from "./seed.js";

async function main() {
  const command = process.argv[2];
  if (command !== "migrate" && command !== "seed" && command !== "validate") {
    throw new Error("Specify migrate, seed or validate");
  }
  const target = databaseTarget(process.env);
  const { connection, db, server } = await openDatabase(target);
  try {
    if (command === "migrate") await migrateFoundation(db);
    const tables = await validateFoundation(connection);
    if (command === "seed") await seedFoundation(db);
    console.log(
      `${command}: ${tables} foundation tables in ${target.environment}/${target.database} (MySQL ${server.version})`,
    );
  } finally {
    await connection.end();
  }
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "Database command failed",
  );
  process.exitCode = 1;
});
