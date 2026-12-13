import { describe, expect, it } from "vitest";
import { databaseTarget } from "../src/db/connection.js";

describe("DB-00 connection targets", () => {
  it.each([
    ["local", "suit_rental_local"],
    ["development", "suit_rental_dev"],
    ["demo", "suit_rental_demo"],
  ])("selects the %s schema", (environment, database) => {
    expect(
      databaseTarget({
        DB_ENV: environment,
        DATABASE_URL: `mysql://fixture:p%40ss@127.0.0.1:13306/${database}`,
      }),
    ).toMatchObject({
      environment,
      database,
      options: { password: "p@ss", port: 13306 },
    });
  });

  it("rejects cross-environment and non-local test targets", () => {
    expect(() =>
      databaseTarget({
        DB_ENV: "demo",
        DATABASE_URL: "mysql://fixture@localhost/suit_rental_dev",
      }),
    ).toThrow(/suit_rental_demo/);
    expect(() =>
      databaseTarget(
        {
          MYSQL_TEST_URL: "mysql://fixture@db.example.invalid/suit_rental_test",
        },
        true,
      ),
    ).toThrow(/loopback/);
    expect(() =>
      databaseTarget(
        { MYSQL_TEST_URL: "mysql://fixture@localhost/suit_rental_demo" },
        true,
      ),
    ).toThrow(/suit_rental_test/);
  });

  it("requires a dedicated production schema and TLS", () => {
    const env = {
      DB_ENV: "production",
      DATABASE_URL: "mysql://fixture@db.example.invalid/production_schema",
    };
    expect(() => databaseTarget(env)).toThrow(/DB_PRODUCTION_DATABASE/);
    expect(
      databaseTarget({ ...env, DB_PRODUCTION_DATABASE: "production_schema" })
        .options.ssl,
    ).toEqual({ rejectUnauthorized: true });
  });
});
