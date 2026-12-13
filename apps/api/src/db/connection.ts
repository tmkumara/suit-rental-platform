import {
  createConnection,
  type Connection,
  type RowDataPacket,
} from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import { z } from "zod";

const schemaNames = {
  local: "suit_rental_local",
  development: "suit_rental_dev",
  demo: "suit_rental_demo",
  test: "suit_rental_test",
} as const;

export function databaseTarget(
  env: NodeJS.ProcessEnv,
  integrationTest = false,
) {
  const environment = integrationTest
    ? "test"
    : z
        .enum(["local", "development", "demo", "production"])
        .default("local")
        .parse(env.DB_ENV);
  const source = integrationTest ? env.MYSQL_TEST_URL : env.DATABASE_URL;
  if (!source)
    throw new Error(
      integrationTest
        ? "MYSQL_TEST_URL is required"
        : "DATABASE_URL is required",
    );
  let url: URL;
  try {
    url = new URL(source);
  } catch {
    throw new Error("Database URL is invalid");
  }
  const database =
    environment === "production"
      ? env.DB_PRODUCTION_DATABASE
      : schemaNames[environment];
  if (
    !database ||
    !/^[a-z][a-z0-9_]{0,63}$/.test(database) ||
    (environment === "production" &&
      Object.values(schemaNames).some((name) => name === database))
  ) {
    throw new Error(
      "Set DB_PRODUCTION_DATABASE to the dedicated production schema name",
    );
  }
  if (
    url.protocol !== "mysql:" ||
    !url.hostname ||
    !url.username ||
    url.pathname !== `/${database}` ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      `Expected a mysql:// URL targeting ${database}, without query parameters or fragments`,
    );
  }
  if (
    (environment === "local" || environment === "test") &&
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  ) {
    throw new Error("Local and test database connections must use loopback");
  }
  return {
    environment,
    database,
    options: {
      host: url.hostname.replace(/^\[|\]$/g, ""),
      port: url.port ? Number(url.port) : 3306,
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database,
      charset: "utf8mb4_0900_ai_ci",
      timezone: "Z",
      dateStrings: true,
      supportBigNumbers: true,
      bigNumberStrings: true,
      ...(env.DB_TLS === "required" || environment === "production"
        ? { ssl: { rejectUnauthorized: true } }
        : {}),
    },
  };
}

export async function verifyServer(connection: Connection) {
  await connection.query("SET SESSION time_zone = '+00:00'");
  const [rows] = await connection.query<RowDataPacket[]>(`
    SELECT VERSION() AS version, @@default_storage_engine AS engine,
           @@character_set_database AS charset, @@collation_database AS collation,
           @@session.time_zone AS timezone, @@session.foreign_key_checks AS foreignKeys
  `);
  const server = rows[0];
  if (
    !server ||
    !/^8\.4\.\d+(?:$|[-+])/.test(server.version) ||
    server.engine !== "InnoDB" ||
    server.charset !== "utf8mb4" ||
    server.collation !== "utf8mb4_0900_ai_ci" ||
    server.timezone !== "+00:00" ||
    Number(server.foreignKeys) !== 1
  ) {
    throw new Error(
      "Expected MySQL 8.4, InnoDB, utf8mb4_0900_ai_ci, a UTC session and enabled foreign keys",
    );
  }
  return {
    version: String(server.version),
    engine: String(server.engine),
    collation: String(server.collation),
  };
}

export async function openDatabase(target: ReturnType<typeof databaseTarget>) {
  const connection = await createConnection(target.options);
  try {
    const server = await verifyServer(connection);
    return { connection, db: drizzle(connection), server };
  } catch (error) {
    await connection.end();
    throw error;
  }
}
