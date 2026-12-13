CREATE TABLE `u13_actors` (
	`u13_id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`u13_public_id` binary(16) NOT NULL,
	`u13_actor_type` varchar(30) NOT NULL,
	`u13_m01_tenant_id` bigint unsigned,
	`u13_u01_staff_user_id` bigint unsigned,
	`u13_u02_customer_account_id` bigint unsigned,
	`u13_u03_platform_admin_user_id` bigint unsigned,
	`u13_system_code` varchar(100) COLLATE utf8mb4_0900_bin,
	`u13_created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `u13_actors_u13_id` PRIMARY KEY(`u13_id`),
	CONSTRAINT `uq_u13_public_id` UNIQUE(`u13_public_id`),
	CONSTRAINT `uq_u13_staff` UNIQUE(`u13_u01_staff_user_id`),
	CONSTRAINT `uq_u13_customer` UNIQUE(`u13_u02_customer_account_id`),
	CONSTRAINT `uq_u13_platform_admin` UNIQUE(`u13_u03_platform_admin_user_id`),
	CONSTRAINT `uq_u13_system_code` UNIQUE(`u13_system_code`),
	CONSTRAINT `ck_u13_identity_scope` CHECK((`u13_actors`.`u13_actor_type` = 'STAFF' AND `u13_actors`.`u13_m01_tenant_id` IS NOT NULL AND `u13_actors`.`u13_u01_staff_user_id` IS NOT NULL AND `u13_actors`.`u13_u02_customer_account_id` IS NULL AND `u13_actors`.`u13_u03_platform_admin_user_id` IS NULL AND `u13_actors`.`u13_system_code` IS NULL) OR (`u13_actors`.`u13_actor_type` = 'CUSTOMER' AND `u13_actors`.`u13_m01_tenant_id` IS NOT NULL AND `u13_actors`.`u13_u01_staff_user_id` IS NULL AND `u13_actors`.`u13_u02_customer_account_id` IS NOT NULL AND `u13_actors`.`u13_u03_platform_admin_user_id` IS NULL AND `u13_actors`.`u13_system_code` IS NULL) OR (`u13_actors`.`u13_actor_type` = 'PLATFORM_ADMIN' AND `u13_actors`.`u13_m01_tenant_id` IS NULL AND `u13_actors`.`u13_u01_staff_user_id` IS NULL AND `u13_actors`.`u13_u02_customer_account_id` IS NULL AND `u13_actors`.`u13_u03_platform_admin_user_id` IS NOT NULL AND `u13_actors`.`u13_system_code` IS NULL) OR (`u13_actors`.`u13_actor_type` = 'SYSTEM' AND `u13_actors`.`u13_m01_tenant_id` IS NULL AND `u13_actors`.`u13_u01_staff_user_id` IS NULL AND `u13_actors`.`u13_u02_customer_account_id` IS NULL AND `u13_actors`.`u13_u03_platform_admin_user_id` IS NULL AND `u13_actors`.`u13_system_code` IS NOT NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
--> statement-breakpoint
CREATE TABLE `m02_branches` (
	`m02_id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`m02_public_id` binary(16) NOT NULL,
	`m02_m01_tenant_id` bigint unsigned NOT NULL,
	`m02_code` varchar(50) COLLATE utf8mb4_0900_bin NOT NULL,
	`m02_name` varchar(150) NOT NULL,
	`m02_branch_type` varchar(20) NOT NULL,
	`m02_address_line_1` varchar(255),
	`m02_address_line_2` varchar(255),
	`m02_city` varchar(100),
	`m02_postal_code` varchar(20),
	`m02_phone` varchar(20),
	`m02_email` varchar(254),
	`m02_latitude` decimal(9,6),
	`m02_longitude` decimal(9,6),
	`m02_status` varchar(30) NOT NULL,
	`m02_main_tenant_key` bigint unsigned GENERATED ALWAYS AS (CASE WHEN m02_branch_type = 'MAIN' THEN m02_m01_tenant_id END) STORED,
	`m02_version` bigint unsigned NOT NULL DEFAULT 0,
	`m02_created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`m02_updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`m02_u13_created_by` bigint unsigned NOT NULL,
	`m02_u13_updated_by` bigint unsigned NOT NULL,
	CONSTRAINT `m02_branches_m02_id` PRIMARY KEY(`m02_id`),
	CONSTRAINT `uq_m02_public_id` UNIQUE(`m02_public_id`),
	CONSTRAINT `uq_m02_tenant_id` UNIQUE(`m02_m01_tenant_id`,`m02_id`),
	CONSTRAINT `uq_m02_tenant_code` UNIQUE(`m02_m01_tenant_id`,`m02_code`),
	CONSTRAINT `uq_m02_single_main` UNIQUE(`m02_main_tenant_key`),
	CONSTRAINT `ck_m02_type` CHECK(`m02_branches`.`m02_branch_type` in ('MAIN', 'SUB')),
	CONSTRAINT `ck_m02_status` CHECK(`m02_branches`.`m02_status` in ('ACTIVE', 'RESTRICTED', 'INACTIVE', 'CLOSED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
--> statement-breakpoint
CREATE TABLE `u02_customer_accounts` (
	`u02_id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`u02_public_id` binary(16) NOT NULL,
	`u02_m01_tenant_id` bigint unsigned NOT NULL,
	`u02_c01_customer_id` bigint unsigned,
	`u02_email` varchar(254) NOT NULL,
	`u02_normalized_email` varchar(254) COLLATE utf8mb4_0900_bin NOT NULL,
	`u02_mobile_number` varchar(20) COLLATE utf8mb4_0900_bin NOT NULL,
	`u02_password_hash` varchar(255),
	`u02_status` varchar(30) NOT NULL,
	`u02_email_verified_at` datetime(6),
	`u02_mobile_verified_at` datetime(6),
	`u02_password_changed_at` datetime(6),
	`u02_last_login_at` datetime(6),
	`u02_version` bigint unsigned NOT NULL DEFAULT 0,
	`u02_created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`u02_updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`u02_u13_created_by` bigint unsigned NOT NULL,
	`u02_u13_updated_by` bigint unsigned NOT NULL,
	CONSTRAINT `u02_customer_accounts_u02_id` PRIMARY KEY(`u02_id`),
	CONSTRAINT `uq_u02_public_id` UNIQUE(`u02_public_id`),
	CONSTRAINT `uq_u02_tenant_id` UNIQUE(`u02_m01_tenant_id`,`u02_id`),
	CONSTRAINT `uq_u02_tenant_email` UNIQUE(`u02_m01_tenant_id`,`u02_normalized_email`),
	CONSTRAINT `uq_u02_tenant_mobile` UNIQUE(`u02_m01_tenant_id`,`u02_mobile_number`),
	CONSTRAINT `uq_u02_tenant_profile` UNIQUE(`u02_m01_tenant_id`,`u02_c01_customer_id`),
	CONSTRAINT `ck_u02_status` CHECK(`u02_customer_accounts`.`u02_status` in ('PENDING', 'ACTIVE', 'SUSPENDED', 'INACTIVE', 'ARCHIVED')),
	CONSTRAINT `ck_u02_active_credentials` CHECK(`u02_customer_accounts`.`u02_status` <> 'ACTIVE' OR (`u02_customer_accounts`.`u02_password_hash` IS NOT NULL AND CHAR_LENGTH(`u02_customer_accounts`.`u02_password_hash`) > 0 AND `u02_customer_accounts`.`u02_email_verified_at` IS NOT NULL)),
	CONSTRAINT `ck_u02_mobile_e164` CHECK(`u02_customer_accounts`.`u02_mobile_number` REGEXP '^[+][1-9][0-9]{1,14}$')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
--> statement-breakpoint
CREATE TABLE `m03_tenant_domains` (
	`m03_id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`m03_public_id` binary(16) NOT NULL,
	`m03_m01_tenant_id` bigint unsigned NOT NULL,
	`m03_hostname` varchar(253) COLLATE utf8mb4_0900_bin NOT NULL,
	`m03_domain_type` varchar(20) NOT NULL,
	`m03_is_primary` boolean NOT NULL DEFAULT false,
	`m03_status` varchar(30) NOT NULL,
	`m03_verification_token_hash` varchar(255),
	`m03_verified_at` datetime(6),
	`m03_activated_at` datetime(6),
	`m03_primary_tenant_key` bigint unsigned GENERATED ALWAYS AS (CASE WHEN m03_is_primary = 1 THEN m03_m01_tenant_id END) STORED,
	`m03_version` bigint unsigned NOT NULL DEFAULT 0,
	`m03_created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`m03_updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`m03_u13_created_by` bigint unsigned NOT NULL,
	`m03_u13_updated_by` bigint unsigned NOT NULL,
	CONSTRAINT `m03_tenant_domains_m03_id` PRIMARY KEY(`m03_id`),
	CONSTRAINT `uq_m03_public_id` UNIQUE(`m03_public_id`),
	CONSTRAINT `uq_m03_tenant_id` UNIQUE(`m03_m01_tenant_id`,`m03_id`),
	CONSTRAINT `uq_m03_hostname` UNIQUE(`m03_hostname`),
	CONSTRAINT `uq_m03_single_primary` UNIQUE(`m03_primary_tenant_key`),
	CONSTRAINT `ck_m03_type` CHECK(`m03_tenant_domains`.`m03_domain_type` in ('SUBDOMAIN', 'CUSTOM')),
	CONSTRAINT `ck_m03_status` CHECK(`m03_tenant_domains`.`m03_status` in ('PENDING_VERIFICATION', 'VERIFIED', 'ACTIVE', 'FAILED', 'DISABLED')),
	CONSTRAINT `ck_m03_normalized_hostname` CHECK(`m03_tenant_domains`.`m03_hostname` = LOWER(TRIM(`m03_tenant_domains`.`m03_hostname`)) AND RIGHT(`m03_tenant_domains`.`m03_hostname`, 1) <> '.' AND CHAR_LENGTH(`m03_tenant_domains`.`m03_hostname`) > 0),
	CONSTRAINT `ck_m03_active_verified` CHECK(`m03_tenant_domains`.`m03_status` <> 'ACTIVE' OR `m03_tenant_domains`.`m03_verified_at` IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
--> statement-breakpoint
CREATE TABLE `s02_features` (
	`s02_id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`s02_code` varchar(100) COLLATE utf8mb4_0900_bin NOT NULL,
	`s02_name` varchar(150) NOT NULL,
	`s02_module` varchar(50) NOT NULL,
	`s02_description` text,
	`s02_status` varchar(20) NOT NULL,
	`s02_created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`s02_updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`s02_u13_created_by` bigint unsigned NOT NULL,
	`s02_u13_updated_by` bigint unsigned NOT NULL,
	CONSTRAINT `s02_features_s02_id` PRIMARY KEY(`s02_id`),
	CONSTRAINT `uq_s02_code` UNIQUE(`s02_code`),
	CONSTRAINT `ck_s02_status` CHECK(`s02_features`.`s02_status` in ('ACTIVE', 'INACTIVE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
--> statement-breakpoint
CREATE TABLE `s03_plan_features` (
	`s03_id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`s03_s01_plan_id` bigint unsigned NOT NULL,
	`s03_s02_feature_id` bigint unsigned NOT NULL,
	`s03_is_enabled` boolean NOT NULL DEFAULT false,
	`s03_configuration` json,
	`s03_created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`s03_updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`s03_u13_created_by` bigint unsigned NOT NULL,
	`s03_u13_updated_by` bigint unsigned NOT NULL,
	CONSTRAINT `s03_plan_features_s03_id` PRIMARY KEY(`s03_id`),
	CONSTRAINT `uq_s03_plan_feature` UNIQUE(`s03_s01_plan_id`,`s03_s02_feature_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
--> statement-breakpoint
CREATE TABLE `s05_plan_limits` (
	`s05_id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`s05_s01_plan_id` bigint unsigned NOT NULL,
	`s05_s04_resource_limit_id` bigint unsigned NOT NULL,
	`s05_limit_value` bigint unsigned,
	`s05_is_unlimited` boolean NOT NULL DEFAULT false,
	`s05_warning_percentage` tinyint unsigned NOT NULL DEFAULT 80,
	`s05_created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`s05_updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`s05_u13_created_by` bigint unsigned NOT NULL,
	`s05_u13_updated_by` bigint unsigned NOT NULL,
	CONSTRAINT `s05_plan_limits_s05_id` PRIMARY KEY(`s05_id`),
	CONSTRAINT `uq_s05_plan_limit` UNIQUE(`s05_s01_plan_id`,`s05_s04_resource_limit_id`),
	CONSTRAINT `ck_s05_unlimited_consistency` CHECK(`s05_plan_limits`.`s05_is_unlimited` = (`s05_plan_limits`.`s05_limit_value` IS NULL)),
	CONSTRAINT `ck_s05_warning_percentage` CHECK(`s05_plan_limits`.`s05_warning_percentage` <= 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
--> statement-breakpoint
CREATE TABLE `s06_plan_prices` (
	`s06_id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`s06_public_id` binary(16) NOT NULL,
	`s06_s01_plan_id` bigint unsigned NOT NULL,
	`s06_billing_cycle` varchar(20) NOT NULL,
	`s06_currency_code` char(3) NOT NULL,
	`s06_amount` decimal(19,4) NOT NULL,
	`s06_effective_from` datetime(6) NOT NULL,
	`s06_effective_to` datetime(6),
	`s06_status` varchar(20) NOT NULL,
	`s06_created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`s06_u13_created_by` bigint unsigned NOT NULL,
	CONSTRAINT `s06_plan_prices_s06_id` PRIMARY KEY(`s06_id`),
	CONSTRAINT `uq_s06_public_id` UNIQUE(`s06_public_id`),
	CONSTRAINT `uq_s06_plan_cycle_currency_start` UNIQUE(`s06_s01_plan_id`,`s06_billing_cycle`,`s06_currency_code`,`s06_effective_from`),
	CONSTRAINT `ck_s06_type` CHECK(`s06_plan_prices`.`s06_billing_cycle` in ('LIFETIME', 'MONTHLY', 'YEARLY')),
	CONSTRAINT `ck_s06_status` CHECK(`s06_plan_prices`.`s06_status` in ('ACTIVE', 'INACTIVE', 'RETIRED')),
	CONSTRAINT `ck_s06_nonnegative_amount` CHECK(`s06_plan_prices`.`s06_amount` >= 0),
	CONSTRAINT `ck_s06_effective_interval` CHECK(`s06_plan_prices`.`s06_effective_to` IS NULL OR `s06_plan_prices`.`s06_effective_to` > `s06_plan_prices`.`s06_effective_from`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
--> statement-breakpoint
CREATE TABLE `s01_plans` (
	`s01_id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`s01_public_id` binary(16) NOT NULL,
	`s01_code` varchar(50) COLLATE utf8mb4_0900_bin NOT NULL,
	`s01_name` varchar(100) NOT NULL,
	`s01_description` text,
	`s01_is_default` boolean NOT NULL DEFAULT false,
	`s01_is_public` boolean NOT NULL DEFAULT false,
	`s01_display_order` int unsigned NOT NULL DEFAULT 0,
	`s01_status` varchar(20) NOT NULL,
	`s01_default_key` tinyint unsigned GENERATED ALWAYS AS (CASE WHEN s01_is_default = 1 THEN 1 END) STORED,
	`s01_version` bigint unsigned NOT NULL DEFAULT 0,
	`s01_created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`s01_updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`s01_u13_created_by` bigint unsigned NOT NULL,
	`s01_u13_updated_by` bigint unsigned NOT NULL,
	CONSTRAINT `s01_plans_s01_id` PRIMARY KEY(`s01_id`),
	CONSTRAINT `uq_s01_public_id` UNIQUE(`s01_public_id`),
	CONSTRAINT `uq_s01_code` UNIQUE(`s01_code`),
	CONSTRAINT `uq_s01_single_default` UNIQUE(`s01_default_key`),
	CONSTRAINT `ck_s01_status` CHECK(`s01_plans`.`s01_status` in ('ACTIVE', 'INACTIVE')),
	CONSTRAINT `ck_s01_free_default` CHECK(`s01_plans`.`s01_is_default` = 0 OR `s01_plans`.`s01_code` = 'FREE')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
--> statement-breakpoint
CREATE TABLE `u03_platform_admin_users` (
	`u03_id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`u03_public_id` binary(16) NOT NULL,
	`u03_username` varchar(100) NOT NULL,
	`u03_normalized_username` varchar(100) COLLATE utf8mb4_0900_bin NOT NULL,
	`u03_email` varchar(254) NOT NULL,
	`u03_normalized_email` varchar(254) COLLATE utf8mb4_0900_bin NOT NULL,
	`u03_display_name` varchar(150) NOT NULL,
	`u03_password_hash` varchar(255) NOT NULL,
	`u03_status` varchar(30) NOT NULL,
	`u03_email_verified_at` datetime(6),
	`u03_password_changed_at` datetime(6),
	`u03_last_login_at` datetime(6),
	`u03_version` bigint unsigned NOT NULL DEFAULT 0,
	`u03_created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`u03_updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`u03_u13_created_by` bigint unsigned NOT NULL,
	`u03_u13_updated_by` bigint unsigned NOT NULL,
	CONSTRAINT `u03_platform_admin_users_u03_id` PRIMARY KEY(`u03_id`),
	CONSTRAINT `uq_u03_public_id` UNIQUE(`u03_public_id`),
	CONSTRAINT `uq_u03_username` UNIQUE(`u03_normalized_username`),
	CONSTRAINT `uq_u03_email` UNIQUE(`u03_normalized_email`),
	CONSTRAINT `ck_u03_status` CHECK(`u03_platform_admin_users`.`u03_status` in ('ACTIVE', 'SUSPENDED', 'INACTIVE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
--> statement-breakpoint
CREATE TABLE `s04_resource_limits` (
	`s04_id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`s04_code` varchar(100) COLLATE utf8mb4_0900_bin NOT NULL,
	`s04_name` varchar(150) NOT NULL,
	`s04_unit` varchar(30) NOT NULL,
	`s04_description` text,
	`s04_status` varchar(20) NOT NULL,
	`s04_created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`s04_updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`s04_u13_created_by` bigint unsigned NOT NULL,
	`s04_u13_updated_by` bigint unsigned NOT NULL,
	CONSTRAINT `s04_resource_limits_s04_id` PRIMARY KEY(`s04_id`),
	CONSTRAINT `uq_s04_code` UNIQUE(`s04_code`),
	CONSTRAINT `ck_s04_status` CHECK(`s04_resource_limits`.`s04_status` in ('ACTIVE', 'INACTIVE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
--> statement-breakpoint
CREATE TABLE `u01_staff_users` (
	`u01_id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`u01_public_id` binary(16) NOT NULL,
	`u01_m01_tenant_id` bigint unsigned NOT NULL,
	`u01_username` varchar(100) NOT NULL,
	`u01_normalized_username` varchar(100) COLLATE utf8mb4_0900_bin NOT NULL,
	`u01_first_name` varchar(100) NOT NULL,
	`u01_last_name` varchar(100),
	`u01_email` varchar(254) NOT NULL,
	`u01_normalized_email` varchar(254) COLLATE utf8mb4_0900_bin NOT NULL,
	`u01_mobile_number` varchar(20) COLLATE utf8mb4_0900_bin NOT NULL,
	`u01_password_hash` varchar(255),
	`u01_is_owner` boolean NOT NULL DEFAULT false,
	`u01_status` varchar(30) NOT NULL,
	`u01_email_verified_at` datetime(6),
	`u01_mobile_verified_at` datetime(6),
	`u01_password_changed_at` datetime(6),
	`u01_last_login_at` datetime(6),
	`u01_version` bigint unsigned NOT NULL DEFAULT 0,
	`u01_created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`u01_updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`u01_u13_created_by` bigint unsigned NOT NULL,
	`u01_u13_updated_by` bigint unsigned NOT NULL,
	CONSTRAINT `u01_staff_users_u01_id` PRIMARY KEY(`u01_id`),
	CONSTRAINT `uq_u01_public_id` UNIQUE(`u01_public_id`),
	CONSTRAINT `uq_u01_tenant_id` UNIQUE(`u01_m01_tenant_id`,`u01_id`),
	CONSTRAINT `uq_u01_tenant_username` UNIQUE(`u01_m01_tenant_id`,`u01_normalized_username`),
	CONSTRAINT `uq_u01_tenant_email` UNIQUE(`u01_m01_tenant_id`,`u01_normalized_email`),
	CONSTRAINT `uq_u01_tenant_mobile` UNIQUE(`u01_m01_tenant_id`,`u01_mobile_number`),
	CONSTRAINT `ck_u01_status` CHECK(`u01_staff_users`.`u01_status` in ('INVITED', 'ACTIVE', 'SUSPENDED', 'INACTIVE', 'ARCHIVED')),
	CONSTRAINT `ck_u01_username_login_class` CHECK(`u01_staff_users`.`u01_normalized_username` NOT LIKE '%@%' AND `u01_staff_users`.`u01_normalized_username` NOT REGEXP '^[+]?[0-9]+$'),
	CONSTRAINT `ck_u01_active_credentials` CHECK(`u01_staff_users`.`u01_status` <> 'ACTIVE' OR (`u01_staff_users`.`u01_password_hash` IS NOT NULL AND CHAR_LENGTH(`u01_staff_users`.`u01_password_hash`) > 0 AND `u01_staff_users`.`u01_email_verified_at` IS NOT NULL)),
	CONSTRAINT `ck_u01_mobile_e164` CHECK(`u01_staff_users`.`u01_mobile_number` REGEXP '^[+][1-9][0-9]{1,14}$')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
--> statement-breakpoint
CREATE TABLE `m01_tenants` (
	`m01_id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`m01_public_id` binary(16) NOT NULL,
	`m01_code` varchar(50) COLLATE utf8mb4_0900_bin NOT NULL,
	`m01_business_name` varchar(150) NOT NULL,
	`m01_legal_name` varchar(200),
	`m01_registration_number` varchar(100),
	`m01_email` varchar(254),
	`m01_phone` varchar(20),
	`m01_country_code` char(2) NOT NULL DEFAULT 'LK',
	`m01_currency_code` char(3) NOT NULL DEFAULT 'LKR',
	`m01_timezone` varchar(64) NOT NULL DEFAULT 'Asia/Colombo',
	`m01_default_language` varchar(10) NOT NULL DEFAULT 'en',
	`m01_status` varchar(30) NOT NULL DEFAULT 'PENDING',
	`m01_activated_at` datetime(6),
	`m01_version` bigint unsigned NOT NULL DEFAULT 0,
	`m01_created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`m01_updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`m01_u13_created_by` bigint unsigned NOT NULL,
	`m01_u13_updated_by` bigint unsigned NOT NULL,
	CONSTRAINT `m01_tenants_m01_id` PRIMARY KEY(`m01_id`),
	CONSTRAINT `uq_m01_public_id` UNIQUE(`m01_public_id`),
	CONSTRAINT `uq_m01_code` UNIQUE(`m01_code`),
	CONSTRAINT `ck_m01_status` CHECK(`m01_tenants`.`m01_status` in ('PENDING', 'ACTIVE', 'SUSPENDED', 'CLOSED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
--> statement-breakpoint
-- Insert only system identities before installing the cyclic audit references.
INSERT INTO u13_actors (u13_public_id, u13_actor_type, u13_system_code) VALUES
  (UNHEX('019b17393c00704da759bd8443256d3b'), 'SYSTEM', 'SYSTEM_BOOTSTRAP'),
  (UNHEX('019b17393c0070d3812f278ccfef8762'), 'SYSTEM', 'SYSTEM_WORKER'),
  (UNHEX('019b17393c007f8697767d641fcdb07c'), 'SYSTEM', 'SYSTEM_MIGRATION');
--> statement-breakpoint
ALTER TABLE `u13_actors` ADD CONSTRAINT `fk_u13_m01_tenant` FOREIGN KEY (`u13_m01_tenant_id`) REFERENCES `m01_tenants`(`m01_id`);--> statement-breakpoint
ALTER TABLE `u13_actors` ADD CONSTRAINT `fk_u13_u01_staff` FOREIGN KEY (`u13_m01_tenant_id`,`u13_u01_staff_user_id`) REFERENCES `u01_staff_users`(`u01_m01_tenant_id`,`u01_id`);--> statement-breakpoint
ALTER TABLE `u13_actors` ADD CONSTRAINT `fk_u13_u02_customer` FOREIGN KEY (`u13_m01_tenant_id`,`u13_u02_customer_account_id`) REFERENCES `u02_customer_accounts`(`u02_m01_tenant_id`,`u02_id`);--> statement-breakpoint
ALTER TABLE `u13_actors` ADD CONSTRAINT `fk_u13_u03_platform_admin` FOREIGN KEY (`u13_u03_platform_admin_user_id`) REFERENCES `u03_platform_admin_users`(`u03_id`);--> statement-breakpoint
ALTER TABLE `m02_branches` ADD CONSTRAINT `fk_m02_m01_tenant` FOREIGN KEY (`m02_m01_tenant_id`) REFERENCES `m01_tenants`(`m01_id`);--> statement-breakpoint
ALTER TABLE `m02_branches` ADD CONSTRAINT `fk_m02_u13_created_by` FOREIGN KEY (`m02_u13_created_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `m02_branches` ADD CONSTRAINT `fk_m02_u13_updated_by` FOREIGN KEY (`m02_u13_updated_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `u02_customer_accounts` ADD CONSTRAINT `fk_u02_m01_tenant` FOREIGN KEY (`u02_m01_tenant_id`) REFERENCES `m01_tenants`(`m01_id`);--> statement-breakpoint
ALTER TABLE `u02_customer_accounts` ADD CONSTRAINT `fk_u02_u13_created_by` FOREIGN KEY (`u02_u13_created_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `u02_customer_accounts` ADD CONSTRAINT `fk_u02_u13_updated_by` FOREIGN KEY (`u02_u13_updated_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `m03_tenant_domains` ADD CONSTRAINT `fk_m03_m01_tenant` FOREIGN KEY (`m03_m01_tenant_id`) REFERENCES `m01_tenants`(`m01_id`);--> statement-breakpoint
ALTER TABLE `m03_tenant_domains` ADD CONSTRAINT `fk_m03_u13_created_by` FOREIGN KEY (`m03_u13_created_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `m03_tenant_domains` ADD CONSTRAINT `fk_m03_u13_updated_by` FOREIGN KEY (`m03_u13_updated_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `s02_features` ADD CONSTRAINT `fk_s02_u13_created_by` FOREIGN KEY (`s02_u13_created_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `s02_features` ADD CONSTRAINT `fk_s02_u13_updated_by` FOREIGN KEY (`s02_u13_updated_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `s03_plan_features` ADD CONSTRAINT `fk_s03_s01_plan` FOREIGN KEY (`s03_s01_plan_id`) REFERENCES `s01_plans`(`s01_id`);--> statement-breakpoint
ALTER TABLE `s03_plan_features` ADD CONSTRAINT `fk_s03_s02_feature` FOREIGN KEY (`s03_s02_feature_id`) REFERENCES `s02_features`(`s02_id`);--> statement-breakpoint
ALTER TABLE `s03_plan_features` ADD CONSTRAINT `fk_s03_u13_created_by` FOREIGN KEY (`s03_u13_created_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `s03_plan_features` ADD CONSTRAINT `fk_s03_u13_updated_by` FOREIGN KEY (`s03_u13_updated_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `s05_plan_limits` ADD CONSTRAINT `fk_s05_s01_plan` FOREIGN KEY (`s05_s01_plan_id`) REFERENCES `s01_plans`(`s01_id`);--> statement-breakpoint
ALTER TABLE `s05_plan_limits` ADD CONSTRAINT `fk_s05_s04_resource_limit` FOREIGN KEY (`s05_s04_resource_limit_id`) REFERENCES `s04_resource_limits`(`s04_id`);--> statement-breakpoint
ALTER TABLE `s05_plan_limits` ADD CONSTRAINT `fk_s05_u13_created_by` FOREIGN KEY (`s05_u13_created_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `s05_plan_limits` ADD CONSTRAINT `fk_s05_u13_updated_by` FOREIGN KEY (`s05_u13_updated_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `s06_plan_prices` ADD CONSTRAINT `fk_s06_s01_plan` FOREIGN KEY (`s06_s01_plan_id`) REFERENCES `s01_plans`(`s01_id`);--> statement-breakpoint
ALTER TABLE `s06_plan_prices` ADD CONSTRAINT `fk_s06_u13_created_by` FOREIGN KEY (`s06_u13_created_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `s01_plans` ADD CONSTRAINT `fk_s01_u13_created_by` FOREIGN KEY (`s01_u13_created_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `s01_plans` ADD CONSTRAINT `fk_s01_u13_updated_by` FOREIGN KEY (`s01_u13_updated_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `u03_platform_admin_users` ADD CONSTRAINT `fk_u03_u13_created_by` FOREIGN KEY (`u03_u13_created_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `u03_platform_admin_users` ADD CONSTRAINT `fk_u03_u13_updated_by` FOREIGN KEY (`u03_u13_updated_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `s04_resource_limits` ADD CONSTRAINT `fk_s04_u13_created_by` FOREIGN KEY (`s04_u13_created_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `s04_resource_limits` ADD CONSTRAINT `fk_s04_u13_updated_by` FOREIGN KEY (`s04_u13_updated_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `u01_staff_users` ADD CONSTRAINT `fk_u01_m01_tenant` FOREIGN KEY (`u01_m01_tenant_id`) REFERENCES `m01_tenants`(`m01_id`);--> statement-breakpoint
ALTER TABLE `u01_staff_users` ADD CONSTRAINT `fk_u01_u13_created_by` FOREIGN KEY (`u01_u13_created_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `u01_staff_users` ADD CONSTRAINT `fk_u01_u13_updated_by` FOREIGN KEY (`u01_u13_updated_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `m01_tenants` ADD CONSTRAINT `fk_m01_u13_created_by` FOREIGN KEY (`m01_u13_created_by`) REFERENCES `u13_actors`(`u13_id`);--> statement-breakpoint
ALTER TABLE `m01_tenants` ADD CONSTRAINT `fk_m01_u13_updated_by` FOREIGN KEY (`m01_u13_updated_by`) REFERENCES `u13_actors`(`u13_id`);
