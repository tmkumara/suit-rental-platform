import { getTableConfig } from "drizzle-orm/mysql-core";
import { migrate } from "drizzle-orm/mysql2/migrator";
import type { Connection, RowDataPacket } from "mysql2/promise";
import { fileURLToPath } from "node:url";
import type { MySql2Database } from "drizzle-orm/mysql2";
import * as schema from "./schema.js";

const migrationsFolder = fileURLToPath(
  new URL("../../drizzle/", import.meta.url),
);

export async function migrateFoundation(db: MySql2Database) {
  await migrate(db, { migrationsFolder });
}

export async function validateFoundation(connection: Connection) {
  const [tables] = await connection.query<RowDataPacket[]>(`
    SELECT TABLE_NAME AS name, ENGINE AS engine, TABLE_COLLATION AS collation
    FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()
  `);
  const [columns] = await connection.query<RowDataPacket[]>(`
    SELECT TABLE_NAME AS tableName, COLUMN_NAME AS name
    FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()
  `);
  const [constraints] = await connection.query<RowDataPacket[]>(`
    SELECT TABLE_NAME AS tableName, CONSTRAINT_NAME AS name, ENFORCED AS enforced
    FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE()
  `);
  for (const table of Object.values(schema)) {
    const expected = getTableConfig(table);
    const actual = tables.find(({ name }) => name === expected.name);
    if (
      actual?.engine !== "InnoDB" ||
      actual.collation !== "utf8mb4_0900_ai_ci"
    ) {
      throw new Error(
        `Missing table or unexpected engine/collation: ${expected.name}`,
      );
    }
    const actualColumns = columns.filter(
      ({ tableName }) => tableName === expected.name,
    );
    if (
      actualColumns.length !== expected.columns.length ||
      expected.columns.some(
        ({ name }) => !actualColumns.some((column) => column.name === name),
      )
    ) {
      throw new Error(`Unexpected columns: ${expected.name}`);
    }
    const expectedKeys = [
      "PRIMARY",
      ...expected.foreignKeys.map((key) => key.getName()),
      ...expected.indexes
        .filter(({ config }) => config.unique)
        .map(({ config }) => config.name),
      ...expected.checks.map(({ name }) => name),
    ];
    for (const key of expectedKeys) {
      if (
        !constraints.some(
          ({ tableName, name, enforced }) =>
            tableName === expected.name && name === key && enforced === "YES",
        )
      ) {
        throw new Error(
          `Missing or unenforced constraint: ${expected.name}.${key}`,
        );
      }
    }
  }
  return Object.keys(schema).length;
}
