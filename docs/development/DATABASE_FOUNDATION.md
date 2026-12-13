# DB-00 and DB-01 database foundation

This batch uses [RD-001 v1.5](https://docs.google.com/document/d/1X_ZhaqxN4FBIH8yMSBOGRg4Ei8O4mJRStQJTuMc-o6w/edit), [AD-001 v1.6](https://docs.google.com/document/d/1fMzuuw_gqwkPWR_zwkV0NueVc0ZhfEWzy2VIJf_MRvg/edit) and [DD-001 v1.0](https://docs.google.com/document/d/1kTh5rli9XjuwoGsigDiIA56k1CyuILOYxi71BQxU9xE/edit). DD-001 sections 94–103 govern the physical foundation and supersede earlier examples.

## Database targets

| `DB_ENV`          | Schema                                              | Connection                                        |
| ----------------- | --------------------------------------------------- | ------------------------------------------------- |
| `local`           | `suit_rental_local`                                 | Loopback                                          |
| `development`     | `suit_rental_dev`                                   | Dedicated development credentials                 |
| `demo`            | `suit_rental_demo`                                  | Dedicated demo credentials                        |
| `production`      | Dedicated name supplied in `DB_PRODUCTION_DATABASE` | Dedicated production credentials and verified TLS |
| Integration tests | `suit_rental_test`                                  | Loopback via `MYSQL_TEST_URL`; must start empty   |

Set `DATABASE_URL` in the process environment or the ignored root `.env`. URL-encode credentials. Set `DB_TLS=required` to require verified TLS for development or demo. Provision each schema separately with `utf8mb4` and `utf8mb4_0900_ai_ci`; configure the server default engine as InnoDB and time zone as UTC. The explicit commands validate the server and schema defaults and set each CLI connection to `+00:00`. mysql2 returns date strings, preserves large integers, and keeps decimal values as strings. UUIDs are 16 raw bytes in network byte order. Retrieve newly created records by their stable public ID. The MySQL insert response can report small IDs as JavaScript numbers even with bigint columns.

Use a schema-scoped account for migration execution and a separately scoped runtime account when the API starts using the database. Never place passwords in Git or copy records, credentials, or sample fixtures between development and demo. The common seed installs reference data only. No environment sample data is supplied in this batch.

## Local setup on Windows

Install Node.js and pnpm as described in [local development](LOCAL_DEVELOPMENT.md). Use a local MySQL 8.4 installation, or start a disposable Docker container with a loopback-only port. The following is a local example using a temporary environment variable for a password of your choice.

```powershell
$password = Read-Host 'Temporary local MySQL password' -AsSecureString
$env:MYSQL_ROOT_PASSWORD = [pscredential]::new('mysql', $password).GetNetworkCredential().Password
docker run -d --name suit-rental-mysql-local --rm -p 127.0.0.1:13306:3306 -e MYSQL_ROOT_PASSWORD -e MYSQL_DATABASE=suit_rental_local mysql:8.4 --default-time-zone=+00:00 --default-storage-engine=InnoDB --character-set-server=utf8mb4 --collation-server=utf8mb4_0900_ai_ci
$env:DB_ENV = 'local'
$env:DATABASE_URL = 'mysql://root:' + [uri]::EscapeDataString($env:MYSQL_ROOT_PASSWORD) + '@127.0.0.1:13306/suit_rental_local'
Remove-Item Env:MYSQL_ROOT_PASSWORD
```

Wait for MySQL to accept TCP connections. From the repository root run:

```powershell
pnpm install --frozen-lockfile
pnpm --filter @suit-rental/api db:migrate
pnpm --filter @suit-rental/api db:validate
pnpm --filter @suit-rental/api db:seed
```

Run `pnpm --filter @suit-rental/api db:generate --name <migration_name>` only when authoring a schema change. Review each generated SQL statement and its migration journal before execution. Run migrations explicitly with the API and workers quiesced. MySQL DDL can commit statement-by-statement. After a failure, inspect the target and migration journal and recover from the approved backup or restore a disposable database before retrying. Never run migrations on API startup.

For integration tests, start an independent empty MySQL 8.4 instance on loopback, using the same options as the local example with a distinct container name, a free port and `MYSQL_DATABASE=suit_rental_test`. Set `MYSQL_TEST_URL` to that URL before running:

```powershell
pnpm --filter @suit-rental/api db:test
```

The tests require an empty designated schema and leave fixtures for inspection. Recreate the disposable instance for each run. The ordinary workspace test suite skips MySQL cases when `MYSQL_TEST_URL` is absent.

## Tables and constraints

| Table                      | Foundation definition                                                                                                 |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `m01_tenants`              | Business identity, unique internal code, locale and lifecycle                                                         |
| `m02_branches`             | Tenant-scoped branch code and generated unique key for the main branch                                                |
| `m03_tenant_domains`       | Globally unique normalized hostname, verification state and a generated unique primary-domain key                     |
| `u01_staff_users`          | Tenant-scoped normalized username, email and E.164 mobile, with verified email and password required for active staff |
| `u02_customer_accounts`    | Tenant-scoped website login, verified email and password for active accounts, nullable future profile reference       |
| `u03_platform_admin_users` | Separate platform realm with global email and username keys; no default admin                                         |
| `u13_actors`               | Exactly one identity or system code with matching tenant or platform scope                                            |
| `s01_plans`                | Free and Basic definitions, with a conditional unique Free default                                                    |
| `s02_features`             | Stable feature catalogue, including disabled definitions for deferred entitlements                                    |
| `s03_plan_features`        | Unique plan and feature grants                                                                                        |
| `s04_resource_limits`      | Stable resource limit definitions                                                                                     |
| `s05_plan_limits`          | Unique plan and resource limits, nullable value for unlimited, warning percentage                                     |
| `s06_plan_prices`          | Plan, cycle, currency, decimal amount and effective dates                                                             |

```mermaid
erDiagram
    m01_tenants ||--o{ m02_branches : contains
    m01_tenants ||--o{ m03_tenant_domains : owns
    m01_tenants ||--o{ u01_staff_users : employs
    m01_tenants ||--o{ u02_customer_accounts : scopes
    m01_tenants o|--o{ u13_actors : scopes
    u01_staff_users o|--o| u13_actors : represents
    u02_customer_accounts o|--o| u13_actors : represents
    u03_platform_admin_users o|--o| u13_actors : represents
    s01_plans ||--o{ s03_plan_features : grants
    s02_features ||--o{ s03_plan_features : defines
    s01_plans ||--o{ s05_plan_limits : applies
    s04_resource_limits ||--o{ s05_plan_limits : defines
    s01_plans ||--o{ s06_plan_prices : prices
```

The diagram shows ownership and identity relationships. The schema also references `u13_actors` for audited writes.

## Migration and seed order

1. Create the 13 physical tables with primary, unique, and check constraints.
2. Insert the bootstrap, worker, and migration system actors without audit self-references.
3. Attach the identity, tenant, subscription, and audit foreign keys. Keep foreign key validation enabled.
4. Run the reference seed explicitly. It resolves IDs by stable codes, preserves existing rows, and uses a transaction. Free allows three branches. Customer and rental counts are commercially unlimited for both plans. Stock count and staff mobile grants await approval. No Basic price or numerical paid limit is supplied.

See [the reviewed migration](../../apps/api/drizzle/0000_foundation.sql) and [the Drizzle schema](../../apps/api/src/db/schema.ts). The migration journal and snapshot sit beside the SQL.

## Deferred work and limitations

- The nullable `u02_c01_customer_id` is reserved. Add its composite FK when the approved customer-profile table exists. Account-to-profile linking requires a future service and migration.
- The database guarantees at most one main branch per tenant. The transactional tenant creation and owner-controlled switch must ensure there is always one main branch for an active tenant. Capacity enforcement, price-window serialization, normalized login input, and authorization of audit actor scope belong to the corresponding domain services.
- DB-01 contains database operations and tests. Tenant onboarding, authentication, entitlement enforcement, runtime database pools, and deployment remain future work. The existing Phase 00 API and frontend runtime stay in place.
- Next, review DD-001's DB-02 batch for roles, permissions, secure email links and sessions, subscriptions, billing, settings, and initial file metadata. Coordinate the customer FK with the batch that actually creates `c01_customers`.
