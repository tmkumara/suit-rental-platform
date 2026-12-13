import { count, eq } from "drizzle-orm";
import type { RowDataPacket } from "mysql2/promise";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { databaseTarget, openDatabase } from "../src/db/connection.js";
import { migrateFoundation, validateFoundation } from "../src/db/operations.js";
import { newPublicId } from "../src/db/public-id.js";
import * as tables from "../src/db/schema.js";
import { seedFoundation, systemCodes } from "../src/db/seed.js";

describe.skipIf(!process.env.MYSQL_TEST_URL)("MySQL 8.4 DB-01", () => {
  let database: Awaited<ReturnType<typeof openDatabase>>;
  let audit: { createdBy: bigint; updatedBy: bigint };
  let tenantA: bigint;
  let tenantB: bigint;

  async function addTenant(code: string, publicId = newPublicId()) {
    await database.db.insert(tables.tenants).values({
      ...audit,
      code,
      businessName: code,
      publicId,
    });
    const [row] = await database.db
      .select()
      .from(tables.tenants)
      .where(eq(tables.tenants.code, code));
    return row.id;
  }

  const branch = (tenantId: bigint, code: string, branchType = "SUB") =>
    database.db.insert(tables.branches).values({
      ...audit,
      publicId: newPublicId(),
      tenantId,
      code,
      name: code,
      branchType,
      status: "ACTIVE",
    });

  const staff = (
    tenantId: bigint,
    username: string,
    email: string,
    mobileNumber: string,
    status = "INVITED",
  ) => ({
    ...audit,
    publicId: newPublicId(),
    tenantId,
    username,
    normalizedUsername: username,
    firstName: "Fixture",
    email,
    normalizedEmail: email,
    mobileNumber,
    status,
  });

  async function rejects(query: PromiseLike<unknown>, pattern: RegExp) {
    await expect(query).rejects.toMatchObject({
      cause: { message: expect.stringMatching(pattern) },
    });
  }

  beforeAll(async () => {
    database = await openDatabase(databaseTarget(process.env, true));
    const [rows] = await database.connection.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS total FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()",
    );
    if (Number(rows[0].total) !== 0)
      throw new Error(
        "Integration tests require a fresh, empty suit_rental_test schema",
      );
    await migrateFoundation(database.db);
    const [bootstrap] = await database.db
      .select()
      .from(tables.actors)
      .where(eq(tables.actors.systemCode, "SYSTEM_BOOTSTRAP"));
    audit = { createdBy: bootstrap.id, updatedBy: bootstrap.id };
    tenantA = await addTenant("DB01_TEST_A");
    tenantB = await addTenant("DB01_TEST_B");
  });

  afterAll(async () => {
    await database?.connection.end();
  });

  it("migrates an empty database, records history, and validates schema and types", async () => {
    expect(await validateFoundation(database.connection)).toBe(13);
    await migrateFoundation(database.db);
    const [history] = await database.connection.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS total FROM __drizzle_migrations",
    );
    expect(Number(history[0].total)).toBe(1);
    const [columns] = await database.connection.query<RowDataPacket[]>(`
      SELECT COLUMN_NAME AS name, COLUMN_TYPE AS type
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA=DATABASE() AND COLUMN_NAME IN ('m01_id','m01_public_id','m01_created_at','s06_amount')
    `);
    expect(
      Object.fromEntries(columns.map(({ name, type }) => [name, type])),
    ).toEqual({
      m01_id: "bigint unsigned",
      m01_public_id: "binary(16)",
      m01_created_at: "datetime(6)",
      s06_amount: "decimal(19,4)",
    });
    const [references] = await database.connection.query<RowDataPacket[]>(`
      SELECT CONSTRAINT_NAME AS name, COLUMN_NAME AS source, REFERENCED_COLUMN_NAME AS target
      FROM information_schema.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA=DATABASE() AND CONSTRAINT_NAME='fk_u13_u01_staff' ORDER BY ORDINAL_POSITION
    `);
    expect(references.map(({ source, target }) => [source, target])).toEqual([
      ["u13_m01_tenant_id", "u01_m01_tenant_id"],
      ["u13_u01_staff_user_id", "u01_id"],
    ]);
    const [futureTables] = await database.connection.query<RowDataPacket[]>(
      "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='c01_customers'",
    );
    expect(futureTables).toHaveLength(0);
  });

  it("keeps system actors and reference data stable across repeated seeds", async () => {
    const readActors = () =>
      database.db
        .select()
        .from(tables.actors)
        .where(eq(tables.actors.actorType, "SYSTEM"))
        .orderBy(tables.actors.systemCode);
    const initial = await readActors();
    expect(initial.map(({ systemCode }) => systemCode)).toEqual(
      [...systemCodes].sort(),
    );
    await seedFoundation(database.db);
    const [prices] = await database.db
      .select({ total: count() })
      .from(tables.planPrices);
    await seedFoundation(database.db);
    expect(await readActors()).toEqual(initial);
    expect(prices.total).toBe(1);
    expect(
      await database.db
        .select({ amount: tables.planPrices.amount })
        .from(tables.planPrices),
    ).toEqual([{ amount: "0.0000" }]);
    const seeds = await database.db
      .select({
        plan: tables.plans.code,
        limit: tables.resourceLimits.code,
        value: tables.planLimits.limitValue,
        unlimited: tables.planLimits.isUnlimited,
      })
      .from(tables.planLimits)
      .innerJoin(tables.plans, eq(tables.planLimits.planId, tables.plans.id))
      .innerJoin(
        tables.resourceLimits,
        eq(tables.planLimits.resourceLimitId, tables.resourceLimits.id),
      );
    expect(seeds).toHaveLength(5);
    expect(seeds).toContainEqual({
      plan: "FREE",
      limit: "BRANCHES",
      value: 3n,
      unlimited: false,
    });
    expect(
      seeds.filter(({ unlimited, value }) => unlimited && value === null),
    ).toHaveLength(4);
    const [admins] = await database.db
      .select({ total: count() })
      .from(tables.platformAdmins);
    expect(admins.total).toBe(0);
  });

  it("rejects duplicate tenant codes and round-trips UUIDv7 bytes and bigint IDs", async () => {
    await rejects(addTenant("DB01_TEST_A"), /uq_m01_code/);
    const publicId = newPublicId();
    const id = 9007199254740993n;
    await database.db.insert(tables.tenants).values({
      ...audit,
      id,
      publicId,
      code: "DB01_UUID",
      businessName: "Bigint fixture",
    });
    const [tenant] = await database.db
      .select()
      .from(tables.tenants)
      .where(eq(tables.tenants.publicId, publicId));
    expect(typeof id).toBe("bigint");
    expect(tenant.id).toBe(id);
    expect(tenant.publicId).toEqual(publicId);
    expect(publicId[6] >> 4).toBe(7);
    expect(publicId[8] >> 6).toBe(2);
  });

  it("enforces branch code uniqueness per tenant and at most one main branch", async () => {
    await branch(tenantA, "CENTRAL", "MAIN");
    await branch(tenantB, "CENTRAL", "MAIN");
    await rejects(branch(tenantA, "CENTRAL"), /uq_m02_tenant_code/);
    await rejects(branch(tenantA, "SECOND_MAIN", "MAIN"), /uq_m02_single_main/);
    await branch(tenantA, "SUB_1");
    await branch(tenantA, "SUB_2");
  });

  it("enforces normalized global domain uniqueness", async () => {
    const domain = (tenantId: bigint, hostname: string) =>
      database.db.insert(tables.domains).values({
        ...audit,
        publicId: newPublicId(),
        tenantId,
        hostname,
        domainType: "CUSTOM",
        status: "PENDING_VERIFICATION",
      });
    await domain(tenantA, "shop.example.invalid");
    await rejects(domain(tenantB, "shop.example.invalid"), /uq_m03_hostname/);
    await rejects(
      domain(tenantB, "SHOP.example.invalid"),
      /ck_m03_normalized_hostname/,
    );
  });

  it("enforces tenant-scoped staff email/mobile uniqueness and active credentials", async () => {
    const add = (row: ReturnType<typeof staff>) =>
      database.db.insert(tables.staffUsers).values(row);
    await add(
      staff(tenantA, "staff_a", "staff@example.invalid", "+94710000001"),
    );
    await add(
      staff(tenantB, "staff_a", "staff@example.invalid", "+94710000001"),
    );
    await rejects(
      add(staff(tenantA, "staff_b", "staff@example.invalid", "+94710000002")),
      /uq_u01_tenant_email/,
    );
    await rejects(
      add(
        staff(tenantA, "staff_b", "different@example.invalid", "+94710000001"),
      ),
      /uq_u01_tenant_mobile/,
    );
    await rejects(
      add(
        staff(
          tenantA,
          "staff_b",
          "different@example.invalid",
          "+94710000002",
          "ACTIVE",
        ),
      ),
      /ck_u01_active_credentials/,
    );
  });

  it("rejects cross-tenant identity references and invalid platform/system actor scope", async () => {
    await database.db
      .insert(tables.staffUsers)
      .values(staff(tenantA, "scope", "scope@example.invalid", "+94710000003"));
    const [staffId] = await database.db
      .select()
      .from(tables.staffUsers)
      .where(eq(tables.staffUsers.normalizedUsername, "scope"));
    const actor = (
      fields: Pick<
        typeof tables.actors.$inferInsert,
        | "actorType"
        | "tenantId"
        | "staffUserId"
        | "platformAdminUserId"
        | "systemCode"
      >,
    ) =>
      database.db
        .insert(tables.actors)
        .values({ publicId: newPublicId(), ...fields });

    await rejects(
      actor({ actorType: "STAFF", tenantId: tenantB, staffUserId: staffId.id }),
      /fk_u13_u01_staff/,
    );
    await rejects(
      actor({ actorType: "STAFF", staffUserId: staffId.id }),
      /ck_u13_identity_scope/,
    );
    await actor({
      actorType: "STAFF",
      tenantId: tenantA,
      staffUserId: staffId.id,
    });
    await database.db.insert(tables.platformAdmins).values({
      ...audit,
      publicId: newPublicId(),
      username: "test_admin",
      normalizedUsername: "test_admin",
      email: "admin@example.invalid",
      normalizedEmail: "admin@example.invalid",
      displayName: "Fixture",
      passwordHash: "integration-fixture",
      status: "INACTIVE",
    });
    const [admin] = await database.db
      .select()
      .from(tables.platformAdmins)
      .where(eq(tables.platformAdmins.normalizedUsername, "test_admin"));
    await rejects(
      actor({
        actorType: "PLATFORM_ADMIN",
        tenantId: tenantA,
        platformAdminUserId: admin.id,
      }),
      /ck_u13_identity_scope/,
    );
    await actor({ actorType: "PLATFORM_ADMIN", platformAdminUserId: admin.id });
    await rejects(
      actor({ actorType: "SYSTEM", tenantId: tenantA, systemCode: "INVALID" }),
      /ck_u13_identity_scope/,
    );
  });
});
