import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  char,
  check,
  customType,
  datetime,
  decimal,
  foreignKey,
  int,
  json,
  mysqlTable,
  text,
  tinyint,
  uniqueIndex,
  varchar,
  type AnyMySqlColumn,
  type MySqlTableExtraConfigValue,
} from "drizzle-orm/mysql-core";

const identifier = customType<{ data: string; config: { length: number } }>({
  dataType: (options) => `varchar(${options?.length}) COLLATE utf8mb4_0900_bin`,
});
const uuidBytes = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "binary(16)",
});
const ref = (name: string) => bigint(name, { mode: "bigint", unsigned: true });
const tinyUnsigned = (name: string) => tinyint(name, { unsigned: true });
const timestamp = (name: string) => datetime(name, { mode: "string", fsp: 6 });
const createdAt = (name: string) =>
  timestamp(name)
    .notNull()
    .default(sql`CURRENT_TIMESTAMP(6)`);
const audit = (code: string) => ({
  createdAt: createdAt(`${code}_created_at`),
  updatedAt: createdAt(`${code}_updated_at`),
  createdBy: ref(`${code}_u13_created_by`).notNull(),
  updatedBy: ref(`${code}_u13_updated_by`).notNull(),
});
const auditKeys = (
  code: string,
  t: { createdBy: AnyMySqlColumn; updatedBy: AnyMySqlColumn },
) => [
  foreignKey({
    name: `fk_${code}_u13_created_by`,
    columns: [t.createdBy],
    foreignColumns: [actors.id],
  }),
  foreignKey({
    name: `fk_${code}_u13_updated_by`,
    columns: [t.updatedBy],
    foreignColumns: [actors.id],
  }),
];
const oneOf = (column: AnyMySqlColumn, values: readonly string[]) =>
  sql`${column} in (${sql.raw(values.map((value) => `'${value}'`).join(", "))})`;

export const tenants = mysqlTable(
  "m01_tenants",
  {
    id: ref("m01_id").autoincrement().primaryKey(),
    publicId: uuidBytes("m01_public_id").notNull(),
    code: identifier("m01_code", { length: 50 }).notNull(),
    businessName: varchar("m01_business_name", { length: 150 }).notNull(),
    legalName: varchar("m01_legal_name", { length: 200 }),
    registrationNumber: varchar("m01_registration_number", { length: 100 }),
    email: varchar("m01_email", { length: 254 }),
    phone: varchar("m01_phone", { length: 20 }),
    countryCode: char("m01_country_code", { length: 2 })
      .notNull()
      .default("LK"),
    currencyCode: char("m01_currency_code", { length: 3 })
      .notNull()
      .default("LKR"),
    timezone: varchar("m01_timezone", { length: 64 })
      .notNull()
      .default("Asia/Colombo"),
    defaultLanguage: varchar("m01_default_language", { length: 10 })
      .notNull()
      .default("en"),
    status: varchar("m01_status", { length: 30 }).notNull().default("PENDING"),
    activatedAt: timestamp("m01_activated_at"),
    version: ref("m01_version")
      .notNull()
      .default(sql`0`),
    ...audit("m01"),
  },
  (t): MySqlTableExtraConfigValue[] => [
    uniqueIndex("uq_m01_public_id").on(t.publicId),
    uniqueIndex("uq_m01_code").on(t.code),
    check(
      "ck_m01_status",
      oneOf(t.status, ["PENDING", "ACTIVE", "SUSPENDED", "CLOSED"]),
    ),
    ...auditKeys("m01", t),
  ],
);

export const branches = mysqlTable(
  "m02_branches",
  {
    id: ref("m02_id").autoincrement().primaryKey(),
    publicId: uuidBytes("m02_public_id").notNull(),
    tenantId: ref("m02_m01_tenant_id").notNull(),
    code: identifier("m02_code", { length: 50 }).notNull(),
    name: varchar("m02_name", { length: 150 }).notNull(),
    branchType: varchar("m02_branch_type", { length: 20 }).notNull(),
    addressLine1: varchar("m02_address_line_1", { length: 255 }),
    addressLine2: varchar("m02_address_line_2", { length: 255 }),
    city: varchar("m02_city", { length: 100 }),
    postalCode: varchar("m02_postal_code", { length: 20 }),
    phone: varchar("m02_phone", { length: 20 }),
    email: varchar("m02_email", { length: 254 }),
    latitude: decimal("m02_latitude", { precision: 9, scale: 6 }),
    longitude: decimal("m02_longitude", { precision: 9, scale: 6 }),
    status: varchar("m02_status", { length: 30 }).notNull(),
    mainTenantKey: ref("m02_main_tenant_key").generatedAlwaysAs(
      sql`CASE WHEN m02_branch_type = 'MAIN' THEN m02_m01_tenant_id END`,
      { mode: "stored" },
    ),
    version: ref("m02_version")
      .notNull()
      .default(sql`0`),
    ...audit("m02"),
  },
  (t): MySqlTableExtraConfigValue[] => [
    uniqueIndex("uq_m02_public_id").on(t.publicId),
    uniqueIndex("uq_m02_tenant_id").on(t.tenantId, t.id),
    uniqueIndex("uq_m02_tenant_code").on(t.tenantId, t.code),
    uniqueIndex("uq_m02_single_main").on(t.mainTenantKey),
    foreignKey({
      name: "fk_m02_m01_tenant",
      columns: [t.tenantId],
      foreignColumns: [tenants.id],
    }),
    check("ck_m02_type", oneOf(t.branchType, ["MAIN", "SUB"])),
    check(
      "ck_m02_status",
      oneOf(t.status, ["ACTIVE", "RESTRICTED", "INACTIVE", "CLOSED"]),
    ),
    ...auditKeys("m02", t),
  ],
);

export const domains = mysqlTable(
  "m03_tenant_domains",
  {
    id: ref("m03_id").autoincrement().primaryKey(),
    publicId: uuidBytes("m03_public_id").notNull(),
    tenantId: ref("m03_m01_tenant_id").notNull(),
    hostname: identifier("m03_hostname", { length: 253 }).notNull(),
    domainType: varchar("m03_domain_type", { length: 20 }).notNull(),
    isPrimary: boolean("m03_is_primary").notNull().default(false),
    status: varchar("m03_status", { length: 30 }).notNull(),
    verificationTokenHash: varchar("m03_verification_token_hash", {
      length: 255,
    }),
    verifiedAt: timestamp("m03_verified_at"),
    activatedAt: timestamp("m03_activated_at"),
    primaryTenantKey: ref("m03_primary_tenant_key").generatedAlwaysAs(
      sql`CASE WHEN m03_is_primary = 1 THEN m03_m01_tenant_id END`,
      { mode: "stored" },
    ),
    version: ref("m03_version")
      .notNull()
      .default(sql`0`),
    ...audit("m03"),
  },
  (t): MySqlTableExtraConfigValue[] => [
    uniqueIndex("uq_m03_public_id").on(t.publicId),
    uniqueIndex("uq_m03_tenant_id").on(t.tenantId, t.id),
    uniqueIndex("uq_m03_hostname").on(t.hostname),
    uniqueIndex("uq_m03_single_primary").on(t.primaryTenantKey),
    foreignKey({
      name: "fk_m03_m01_tenant",
      columns: [t.tenantId],
      foreignColumns: [tenants.id],
    }),
    check("ck_m03_type", oneOf(t.domainType, ["SUBDOMAIN", "CUSTOM"])),
    check(
      "ck_m03_status",
      oneOf(t.status, [
        "PENDING_VERIFICATION",
        "VERIFIED",
        "ACTIVE",
        "FAILED",
        "DISABLED",
      ]),
    ),
    check(
      "ck_m03_normalized_hostname",
      sql`${t.hostname} = LOWER(TRIM(${t.hostname})) AND RIGHT(${t.hostname}, 1) <> '.' AND CHAR_LENGTH(${t.hostname}) > 0`,
    ),
    check(
      "ck_m03_active_verified",
      sql`${t.status} <> 'ACTIVE' OR ${t.verifiedAt} IS NOT NULL`,
    ),
    ...auditKeys("m03", t),
  ],
);

export const staffUsers = mysqlTable(
  "u01_staff_users",
  {
    id: ref("u01_id").autoincrement().primaryKey(),
    publicId: uuidBytes("u01_public_id").notNull(),
    tenantId: ref("u01_m01_tenant_id").notNull(),
    username: varchar("u01_username", { length: 100 }).notNull(),
    normalizedUsername: identifier("u01_normalized_username", {
      length: 100,
    }).notNull(),
    firstName: varchar("u01_first_name", { length: 100 }).notNull(),
    lastName: varchar("u01_last_name", { length: 100 }),
    email: varchar("u01_email", { length: 254 }).notNull(),
    normalizedEmail: identifier("u01_normalized_email", {
      length: 254,
    }).notNull(),
    mobileNumber: identifier("u01_mobile_number", { length: 20 }).notNull(),
    passwordHash: varchar("u01_password_hash", { length: 255 }),
    isOwner: boolean("u01_is_owner").notNull().default(false),
    status: varchar("u01_status", { length: 30 }).notNull(),
    emailVerifiedAt: timestamp("u01_email_verified_at"),
    mobileVerifiedAt: timestamp("u01_mobile_verified_at"),
    passwordChangedAt: timestamp("u01_password_changed_at"),
    lastLoginAt: timestamp("u01_last_login_at"),
    version: ref("u01_version")
      .notNull()
      .default(sql`0`),
    ...audit("u01"),
  },
  (t): MySqlTableExtraConfigValue[] => [
    uniqueIndex("uq_u01_public_id").on(t.publicId),
    uniqueIndex("uq_u01_tenant_id").on(t.tenantId, t.id),
    uniqueIndex("uq_u01_tenant_username").on(t.tenantId, t.normalizedUsername),
    uniqueIndex("uq_u01_tenant_email").on(t.tenantId, t.normalizedEmail),
    uniqueIndex("uq_u01_tenant_mobile").on(t.tenantId, t.mobileNumber),
    foreignKey({
      name: "fk_u01_m01_tenant",
      columns: [t.tenantId],
      foreignColumns: [tenants.id],
    }),
    check(
      "ck_u01_status",
      oneOf(t.status, [
        "INVITED",
        "ACTIVE",
        "SUSPENDED",
        "INACTIVE",
        "ARCHIVED",
      ]),
    ),
    check(
      "ck_u01_username_login_class",
      sql`${t.normalizedUsername} NOT LIKE '%@%' AND ${t.normalizedUsername} NOT REGEXP '^[+]?[0-9]+$'`,
    ),
    check(
      "ck_u01_active_credentials",
      sql`${t.status} <> 'ACTIVE' OR (${t.passwordHash} IS NOT NULL AND CHAR_LENGTH(${t.passwordHash}) > 0 AND ${t.emailVerifiedAt} IS NOT NULL)`,
    ),
    check(
      "ck_u01_mobile_e164",
      sql`${t.mobileNumber} REGEXP '^[+][1-9][0-9]{1,14}$'`,
    ),
    ...auditKeys("u01", t),
  ],
);

export const customerAccounts = mysqlTable(
  "u02_customer_accounts",
  {
    id: ref("u02_id").autoincrement().primaryKey(),
    publicId: uuidBytes("u02_public_id").notNull(),
    tenantId: ref("u02_m01_tenant_id").notNull(),
    customerId: ref("u02_c01_customer_id"),
    email: varchar("u02_email", { length: 254 }).notNull(),
    normalizedEmail: identifier("u02_normalized_email", {
      length: 254,
    }).notNull(),
    mobileNumber: identifier("u02_mobile_number", { length: 20 }).notNull(),
    passwordHash: varchar("u02_password_hash", { length: 255 }),
    status: varchar("u02_status", { length: 30 }).notNull(),
    emailVerifiedAt: timestamp("u02_email_verified_at"),
    mobileVerifiedAt: timestamp("u02_mobile_verified_at"),
    passwordChangedAt: timestamp("u02_password_changed_at"),
    lastLoginAt: timestamp("u02_last_login_at"),
    version: ref("u02_version")
      .notNull()
      .default(sql`0`),
    ...audit("u02"),
  },
  (t): MySqlTableExtraConfigValue[] => [
    uniqueIndex("uq_u02_public_id").on(t.publicId),
    uniqueIndex("uq_u02_tenant_id").on(t.tenantId, t.id),
    uniqueIndex("uq_u02_tenant_email").on(t.tenantId, t.normalizedEmail),
    uniqueIndex("uq_u02_tenant_mobile").on(t.tenantId, t.mobileNumber),
    uniqueIndex("uq_u02_tenant_profile").on(t.tenantId, t.customerId),
    foreignKey({
      name: "fk_u02_m01_tenant",
      columns: [t.tenantId],
      foreignColumns: [tenants.id],
    }),
    check(
      "ck_u02_status",
      oneOf(t.status, [
        "PENDING",
        "ACTIVE",
        "SUSPENDED",
        "INACTIVE",
        "ARCHIVED",
      ]),
    ),
    check(
      "ck_u02_active_credentials",
      sql`${t.status} <> 'ACTIVE' OR (${t.passwordHash} IS NOT NULL AND CHAR_LENGTH(${t.passwordHash}) > 0 AND ${t.emailVerifiedAt} IS NOT NULL)`,
    ),
    check(
      "ck_u02_mobile_e164",
      sql`${t.mobileNumber} REGEXP '^[+][1-9][0-9]{1,14}$'`,
    ),
    ...auditKeys("u02", t),
  ],
);

export const platformAdmins = mysqlTable(
  "u03_platform_admin_users",
  {
    id: ref("u03_id").autoincrement().primaryKey(),
    publicId: uuidBytes("u03_public_id").notNull(),
    username: varchar("u03_username", { length: 100 }).notNull(),
    normalizedUsername: identifier("u03_normalized_username", {
      length: 100,
    }).notNull(),
    email: varchar("u03_email", { length: 254 }).notNull(),
    normalizedEmail: identifier("u03_normalized_email", {
      length: 254,
    }).notNull(),
    displayName: varchar("u03_display_name", { length: 150 }).notNull(),
    passwordHash: varchar("u03_password_hash", { length: 255 }).notNull(),
    status: varchar("u03_status", { length: 30 }).notNull(),
    emailVerifiedAt: timestamp("u03_email_verified_at"),
    passwordChangedAt: timestamp("u03_password_changed_at"),
    lastLoginAt: timestamp("u03_last_login_at"),
    version: ref("u03_version")
      .notNull()
      .default(sql`0`),
    ...audit("u03"),
  },
  (t): MySqlTableExtraConfigValue[] => [
    uniqueIndex("uq_u03_public_id").on(t.publicId),
    uniqueIndex("uq_u03_username").on(t.normalizedUsername),
    uniqueIndex("uq_u03_email").on(t.normalizedEmail),
    check(
      "ck_u03_status",
      oneOf(t.status, ["ACTIVE", "SUSPENDED", "INACTIVE"]),
    ),
    ...auditKeys("u03", t),
  ],
);

export const actors = mysqlTable(
  "u13_actors",
  {
    id: ref("u13_id").autoincrement().primaryKey(),
    publicId: uuidBytes("u13_public_id").notNull(),
    actorType: varchar("u13_actor_type", { length: 30 }).notNull(),
    tenantId: ref("u13_m01_tenant_id"),
    staffUserId: ref("u13_u01_staff_user_id"),
    customerAccountId: ref("u13_u02_customer_account_id"),
    platformAdminUserId: ref("u13_u03_platform_admin_user_id"),
    systemCode: identifier("u13_system_code", { length: 100 }),
    createdAt: createdAt("u13_created_at"),
  },
  (t): MySqlTableExtraConfigValue[] => [
    uniqueIndex("uq_u13_public_id").on(t.publicId),
    uniqueIndex("uq_u13_staff").on(t.staffUserId),
    uniqueIndex("uq_u13_customer").on(t.customerAccountId),
    uniqueIndex("uq_u13_platform_admin").on(t.platformAdminUserId),
    uniqueIndex("uq_u13_system_code").on(t.systemCode),
    foreignKey({
      name: "fk_u13_m01_tenant",
      columns: [t.tenantId],
      foreignColumns: [tenants.id],
    }),
    foreignKey({
      name: "fk_u13_u01_staff",
      columns: [t.tenantId, t.staffUserId],
      foreignColumns: [staffUsers.tenantId, staffUsers.id],
    }),
    foreignKey({
      name: "fk_u13_u02_customer",
      columns: [t.tenantId, t.customerAccountId],
      foreignColumns: [customerAccounts.tenantId, customerAccounts.id],
    }),
    foreignKey({
      name: "fk_u13_u03_platform_admin",
      columns: [t.platformAdminUserId],
      foreignColumns: [platformAdmins.id],
    }),
    check(
      "ck_u13_identity_scope",
      sql`(${t.actorType} = 'STAFF' AND ${t.tenantId} IS NOT NULL AND ${t.staffUserId} IS NOT NULL AND ${t.customerAccountId} IS NULL AND ${t.platformAdminUserId} IS NULL AND ${t.systemCode} IS NULL) OR (${t.actorType} = 'CUSTOMER' AND ${t.tenantId} IS NOT NULL AND ${t.staffUserId} IS NULL AND ${t.customerAccountId} IS NOT NULL AND ${t.platformAdminUserId} IS NULL AND ${t.systemCode} IS NULL) OR (${t.actorType} = 'PLATFORM_ADMIN' AND ${t.tenantId} IS NULL AND ${t.staffUserId} IS NULL AND ${t.customerAccountId} IS NULL AND ${t.platformAdminUserId} IS NOT NULL AND ${t.systemCode} IS NULL) OR (${t.actorType} = 'SYSTEM' AND ${t.tenantId} IS NULL AND ${t.staffUserId} IS NULL AND ${t.customerAccountId} IS NULL AND ${t.platformAdminUserId} IS NULL AND ${t.systemCode} IS NOT NULL)`,
    ),
  ],
);

export const plans = mysqlTable(
  "s01_plans",
  {
    id: ref("s01_id").autoincrement().primaryKey(),
    publicId: uuidBytes("s01_public_id").notNull(),
    code: identifier("s01_code", { length: 50 }).notNull(),
    name: varchar("s01_name", { length: 100 }).notNull(),
    description: text("s01_description"),
    isDefault: boolean("s01_is_default").notNull().default(false),
    isPublic: boolean("s01_is_public").notNull().default(false),
    displayOrder: int("s01_display_order", { unsigned: true })
      .notNull()
      .default(0),
    status: varchar("s01_status", { length: 20 }).notNull(),
    defaultKey: tinyUnsigned("s01_default_key").generatedAlwaysAs(
      sql`CASE WHEN s01_is_default = 1 THEN 1 END`,
      { mode: "stored" },
    ),
    version: ref("s01_version")
      .notNull()
      .default(sql`0`),
    ...audit("s01"),
  },
  (t): MySqlTableExtraConfigValue[] => [
    uniqueIndex("uq_s01_public_id").on(t.publicId),
    uniqueIndex("uq_s01_code").on(t.code),
    uniqueIndex("uq_s01_single_default").on(t.defaultKey),
    check("ck_s01_status", oneOf(t.status, ["ACTIVE", "INACTIVE"])),
    check("ck_s01_free_default", sql`${t.isDefault} = 0 OR ${t.code} = 'FREE'`),
    ...auditKeys("s01", t),
  ],
);

export const features = mysqlTable(
  "s02_features",
  {
    id: ref("s02_id").autoincrement().primaryKey(),
    code: identifier("s02_code", { length: 100 }).notNull(),
    name: varchar("s02_name", { length: 150 }).notNull(),
    module: varchar("s02_module", { length: 50 }).notNull(),
    description: text("s02_description"),
    status: varchar("s02_status", { length: 20 }).notNull(),
    ...audit("s02"),
  },
  (t): MySqlTableExtraConfigValue[] => [
    uniqueIndex("uq_s02_code").on(t.code),
    check("ck_s02_status", oneOf(t.status, ["ACTIVE", "INACTIVE"])),
    ...auditKeys("s02", t),
  ],
);

export const planFeatures = mysqlTable(
  "s03_plan_features",
  {
    id: ref("s03_id").autoincrement().primaryKey(),
    planId: ref("s03_s01_plan_id").notNull(),
    featureId: ref("s03_s02_feature_id").notNull(),
    isEnabled: boolean("s03_is_enabled").notNull().default(false),
    configuration: json("s03_configuration"),
    ...audit("s03"),
  },
  (t): MySqlTableExtraConfigValue[] => [
    uniqueIndex("uq_s03_plan_feature").on(t.planId, t.featureId),
    foreignKey({
      name: "fk_s03_s01_plan",
      columns: [t.planId],
      foreignColumns: [plans.id],
    }),
    foreignKey({
      name: "fk_s03_s02_feature",
      columns: [t.featureId],
      foreignColumns: [features.id],
    }),
    ...auditKeys("s03", t),
  ],
);

export const resourceLimits = mysqlTable(
  "s04_resource_limits",
  {
    id: ref("s04_id").autoincrement().primaryKey(),
    code: identifier("s04_code", { length: 100 }).notNull(),
    name: varchar("s04_name", { length: 150 }).notNull(),
    unit: varchar("s04_unit", { length: 30 }).notNull(),
    description: text("s04_description"),
    status: varchar("s04_status", { length: 20 }).notNull(),
    ...audit("s04"),
  },
  (t): MySqlTableExtraConfigValue[] => [
    uniqueIndex("uq_s04_code").on(t.code),
    check("ck_s04_status", oneOf(t.status, ["ACTIVE", "INACTIVE"])),
    ...auditKeys("s04", t),
  ],
);

export const planLimits = mysqlTable(
  "s05_plan_limits",
  {
    id: ref("s05_id").autoincrement().primaryKey(),
    planId: ref("s05_s01_plan_id").notNull(),
    resourceLimitId: ref("s05_s04_resource_limit_id").notNull(),
    limitValue: ref("s05_limit_value"),
    isUnlimited: boolean("s05_is_unlimited").notNull().default(false),
    warningPercentage: tinyUnsigned("s05_warning_percentage")
      .notNull()
      .default(80),
    ...audit("s05"),
  },
  (t): MySqlTableExtraConfigValue[] => [
    uniqueIndex("uq_s05_plan_limit").on(t.planId, t.resourceLimitId),
    foreignKey({
      name: "fk_s05_s01_plan",
      columns: [t.planId],
      foreignColumns: [plans.id],
    }),
    foreignKey({
      name: "fk_s05_s04_resource_limit",
      columns: [t.resourceLimitId],
      foreignColumns: [resourceLimits.id],
    }),
    check(
      "ck_s05_unlimited_consistency",
      sql`${t.isUnlimited} = (${t.limitValue} IS NULL)`,
    ),
    check("ck_s05_warning_percentage", sql`${t.warningPercentage} <= 100`),
    ...auditKeys("s05", t),
  ],
);

export const planPrices = mysqlTable(
  "s06_plan_prices",
  {
    id: ref("s06_id").autoincrement().primaryKey(),
    publicId: uuidBytes("s06_public_id").notNull(),
    planId: ref("s06_s01_plan_id").notNull(),
    billingCycle: varchar("s06_billing_cycle", { length: 20 }).notNull(),
    currencyCode: char("s06_currency_code", { length: 3 }).notNull(),
    amount: decimal("s06_amount", { precision: 19, scale: 4 }).notNull(),
    effectiveFrom: timestamp("s06_effective_from").notNull(),
    effectiveTo: timestamp("s06_effective_to"),
    status: varchar("s06_status", { length: 20 }).notNull(),
    createdAt: createdAt("s06_created_at"),
    createdBy: ref("s06_u13_created_by").notNull(),
  },
  (t): MySqlTableExtraConfigValue[] => [
    uniqueIndex("uq_s06_public_id").on(t.publicId),
    uniqueIndex("uq_s06_plan_cycle_currency_start").on(
      t.planId,
      t.billingCycle,
      t.currencyCode,
      t.effectiveFrom,
    ),
    foreignKey({
      name: "fk_s06_s01_plan",
      columns: [t.planId],
      foreignColumns: [plans.id],
    }),
    foreignKey({
      name: "fk_s06_u13_created_by",
      columns: [t.createdBy],
      foreignColumns: [actors.id],
    }),
    check(
      "ck_s06_type",
      oneOf(t.billingCycle, ["LIFETIME", "MONTHLY", "YEARLY"]),
    ),
    check("ck_s06_status", oneOf(t.status, ["ACTIVE", "INACTIVE", "RETIRED"])),
    check("ck_s06_nonnegative_amount", sql`${t.amount} >= 0`),
    check(
      "ck_s06_effective_interval",
      sql`${t.effectiveTo} IS NULL OR ${t.effectiveTo} > ${t.effectiveFrom}`,
    ),
  ],
);
