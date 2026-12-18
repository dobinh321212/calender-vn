-- CreateTable: rule_versions (P0 DATA-REF)
CREATE TABLE `rule_versions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `version` VARCHAR(64) NOT NULL,
    `schema_version` VARCHAR(32) NOT NULL,
    `engine_compatibility` VARCHAR(64) NOT NULL,
    `status` ENUM('draft', 'published', 'retired') NOT NULL DEFAULT 'draft',
    `checksum_sha256` CHAR(71) NOT NULL,
    `files_manifest_json` JSON NOT NULL,
    `min_solar_year` SMALLINT UNSIGNED NOT NULL,
    `max_solar_year` SMALLINT UNSIGNED NOT NULL,
    `verified_min_solar_year` SMALLINT UNSIGNED NULL,
    `verified_max_solar_year` SMALLINT UNSIGNED NULL,
    `changelog` TEXT NOT NULL,
    `published_at` DATETIME(3) NULL,
    `retired_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `uq_rule_versions_version`(`version`),
    INDEX `idx_rule_versions_status_published`(`status`, `published_at`),
    PRIMARY KEY (`id`),
    CONSTRAINT `chk_rv_version_fmt` CHECK (`version` REGEXP '^(v|[a-z0-9-]+-)[0-9]{4}\\.[0-9]+(-[a-z0-9.-]+)?$'),
    CONSTRAINT `chk_rv_checksum` CHECK (`checksum_sha256` REGEXP '^sha256:[a-f0-9]{64}$'),
    CONSTRAINT `chk_rv_files_obj` CHECK (JSON_TYPE(`files_manifest_json`) = 'OBJECT'),
    CONSTRAINT `chk_rv_supported_range` CHECK (
        `min_solar_year` BETWEEN 1900 AND 2100
        AND `max_solar_year` BETWEEN 1900 AND 2100
        AND `max_solar_year` >= `min_solar_year`
    ),
    CONSTRAINT `chk_rv_verified_range` CHECK (
        (`verified_min_solar_year` IS NULL AND `verified_max_solar_year` IS NULL)
        OR (
            `verified_min_solar_year` IS NOT NULL
            AND `verified_max_solar_year` IS NOT NULL
            AND `verified_min_solar_year` >= `min_solar_year`
            AND `verified_max_solar_year` <= `max_solar_year`
            AND `verified_max_solar_year` >= `verified_min_solar_year`
        )
    ),
    CONSTRAINT `chk_rv_lifecycle_ts` CHECK (
        (`status` <> 'published' OR `published_at` IS NOT NULL)
        AND (`status` <> 'retired' OR `retired_at` IS NOT NULL)
    ),
    CONSTRAINT `chk_rv_changelog_nonempty` CHECK (CHAR_LENGTH(TRIM(`changelog`)) > 0)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable: rule_sources (P0 DATA-REF)
CREATE TABLE `rule_sources` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `source_key` VARCHAR(96) NOT NULL,
    `title` VARCHAR(255) NOT NULL,
    `publisher` VARCHAR(191) NOT NULL,
    `source_type` ENUM('legal-statute', 'gov-announcement', 'astronomical-ephemeris', 'editorial-reference') NOT NULL,
    `version` VARCHAR(64) NOT NULL,
    `license` VARCHAR(191) NOT NULL,
    `reference_url` VARCHAR(512) NULL,
    `accessed_on` DATE NOT NULL,
    `reviewed_on` DATE NULL,
    `reviewed_by` VARCHAR(128) NULL,
    `status` ENUM('draft', 'published', 'retired') NOT NULL DEFAULT 'draft',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `uq_rule_sources_key`(`source_key`),
    INDEX `idx_rule_sources_status_type`(`status`, `source_type`),
    PRIMARY KEY (`id`),
    CONSTRAINT `chk_rs_key_fmt` CHECK (`source_key` REGEXP '^src-[a-z0-9-]+$'),
    CONSTRAINT `chk_rs_reviewed_dates` CHECK (`reviewed_on` IS NULL OR `reviewed_on` >= `accessed_on`),
    CONSTRAINT `chk_rs_published_review` CHECK (`status` <> 'published' OR `reviewed_on` IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable: rule_version_sources (P0 DATA-REF)
CREATE TABLE `rule_version_sources` (
    `rule_version_id` BIGINT UNSIGNED NOT NULL,
    `rule_source_id` BIGINT UNSIGNED NOT NULL,
    `is_primary` BOOLEAN NOT NULL DEFAULT false,

    INDEX `idx_rvs_source_id`(`rule_source_id`),
    PRIMARY KEY (`rule_version_id`, `rule_source_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable: holiday_rules (P0 DATA-REF)
CREATE TABLE `holiday_rules` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `rule_version_id` BIGINT UNSIGNED NOT NULL,
    `rule_key` VARCHAR(96) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `short_note` VARCHAR(512) NULL,
    `basis` ENUM('solar', 'lunar') NOT NULL,
    `recurrence` ENUM('annual', 'lunar-monthly') NOT NULL DEFAULT 'annual',
    `month` TINYINT UNSIGNED NULL,
    `day` TINYINT UNSIGNED NOT NULL,
    `category` ENUM('public-holiday', 'commemoration', 'tradition') NOT NULL,
    `leap_month_policy` ENUM('regular-only', 'leap-only', 'both') NOT NULL DEFAULT 'regular-only',
    `significance` ENUM('major', 'standard', 'monthly-observance') NOT NULL DEFAULT 'standard',
    `is_official_day_off` BOOLEAN NOT NULL DEFAULT false,
    `effective_from_year` SMALLINT UNSIGNED NULL,
    `effective_to_year` SMALLINT UNSIGNED NULL,
    `source_keys_json` JSON NOT NULL,
    `status` ENUM('draft', 'published', 'retired') NOT NULL DEFAULT 'draft',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_holiday_rules_ver_status`(`rule_version_id`, `status`),
    UNIQUE INDEX `uq_holiday_rules_ver_key`(`rule_version_id`, `rule_key`),
    PRIMARY KEY (`id`),
    CONSTRAINT `chk_hr_key_fmt` CHECK (`rule_key` REGEXP '^[a-z0-9-]+$'),
    CONSTRAINT `chk_hr_no_month_13` CHECK (`month` IS NULL OR `month` BETWEEN 1 AND 12),
    CONSTRAINT `chk_hr_recurrence_month` CHECK (
        (`recurrence` = 'annual' AND `month` IS NOT NULL)
        OR (`recurrence` = 'lunar-monthly' AND `basis` = 'lunar' AND `month` IS NULL)
    ),
    CONSTRAINT `chk_hr_day_bounds` CHECK (
        (`basis` = 'solar' AND `day` BETWEEN 1 AND 31)
        OR (`basis` = 'lunar' AND `day` BETWEEN 1 AND 30)
    ),
    CONSTRAINT `chk_hr_day_off_category` CHECK (`category` = 'public-holiday' OR `is_official_day_off` = 0),
    CONSTRAINT `chk_hr_effective_years` CHECK (
        (`effective_from_year` IS NULL OR `effective_from_year` BETWEEN 1900 AND 2100)
        AND (`effective_to_year` IS NULL OR `effective_to_year` BETWEEN 1900 AND 2100)
        AND (
            `effective_from_year` IS NULL
            OR `effective_to_year` IS NULL
            OR `effective_to_year` >= `effective_from_year`
        )
    ),
    CONSTRAINT `chk_hr_sources_nonempty` CHECK (
        JSON_TYPE(`source_keys_json`) = 'ARRAY' AND JSON_LENGTH(`source_keys_json`) >= 1
    )
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable: holiday_overrides (P0 DATA-REF)
CREATE TABLE `holiday_overrides` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `rule_version_id` BIGINT UNSIGNED NOT NULL,
    `primary_source_id` BIGINT UNSIGNED NOT NULL,
    `override_key` VARCHAR(96) NOT NULL,
    `target_year` SMALLINT UNSIGNED NOT NULL,
    `override_type` ENUM('add-day-off', 'replace-rule', 'cancel', 'annotate-swap') NOT NULL,
    `target_rule_key` VARCHAR(96) NULL,
    `title` VARCHAR(191) NOT NULL,
    `solar_date` DATE NOT NULL,
    `category` ENUM('public-holiday', 'commemoration', 'tradition') NOT NULL DEFAULT 'public-holiday',
    `significance` ENUM('major', 'standard', 'monthly-observance') NOT NULL DEFAULT 'major',
    `is_official_day_off` BOOLEAN NOT NULL DEFAULT false,
    `applies_to` ENUM('all', 'public-sector', 'note-enterprise') NULL,
    `announcement_ref` VARCHAR(128) NOT NULL,
    `source_keys_json` JSON NOT NULL,
    `status` ENUM('draft', 'published', 'retired') NOT NULL DEFAULT 'draft',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_holiday_overrides_ver_year_status`(`rule_version_id`, `target_year`, `status`),
    INDEX `idx_holiday_overrides_ver_date`(`rule_version_id`, `solar_date`),
    INDEX `idx_holiday_overrides_source`(`primary_source_id`),
    UNIQUE INDEX `uq_holiday_overrides_ver_key`(`rule_version_id`, `override_key`),
    PRIMARY KEY (`id`),
    CONSTRAINT `chk_ho_key_fmt` CHECK (`override_key` REGEXP '^[a-z0-9-]+$'),
    CONSTRAINT `chk_ho_target_year` CHECK (
        `target_year` BETWEEN 1900 AND 2100 AND YEAR(`solar_date`) = `target_year`
    ),
    CONSTRAINT `chk_ho_target_rule` CHECK (
        `override_type` NOT IN ('replace-rule', 'cancel')
        OR (`target_rule_key` IS NOT NULL AND `target_rule_key` REGEXP '^[a-z0-9-]+$')
    ),
    CONSTRAINT `chk_ho_day_off_type` CHECK (
        `override_type` NOT IN ('cancel', 'annotate-swap') OR `is_official_day_off` = 0
    ),
    CONSTRAINT `chk_ho_sources_nonempty` CHECK (
        JSON_TYPE(`source_keys_json`) = 'ARRAY' AND JSON_LENGTH(`source_keys_json`) >= 1
    )
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable: calendar_rule_sets (P0 DATA-REF)
CREATE TABLE `calendar_rule_sets` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `rule_version_id` BIGINT UNSIGNED NOT NULL,
    `rule_type` ENUM('cultural-bundle', 'can-chi', 'solar-term', 'auspicious-hours') NOT NULL DEFAULT 'cultural-bundle',
    `status` ENUM('draft', 'published', 'retired') NOT NULL DEFAULT 'draft',
    `payload_json` JSON NOT NULL,
    `checksum_sha256` CHAR(71) NOT NULL,
    `source_keys_json` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `uq_calendar_rule_sets_ver_type`(`rule_version_id`, `rule_type`),
    PRIMARY KEY (`id`),
    CONSTRAINT `chk_crs_payload_obj` CHECK (JSON_TYPE(`payload_json`) = 'OBJECT'),
    CONSTRAINT `chk_crs_checksum` CHECK (`checksum_sha256` REGEXP '^sha256:[a-f0-9]{64}$'),
    CONSTRAINT `chk_crs_sources_arr` CHECK (JSON_TYPE(`source_keys_json`) = 'ARRAY')
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable: active_rule_version (P0 DATA-REF Singleton)
CREATE TABLE `active_rule_version` (
    `singleton_key` TINYINT UNSIGNED NOT NULL DEFAULT 1,
    `rule_version_id` BIGINT UNSIGNED NOT NULL,
    `previous_version_id` BIGINT UNSIGNED NULL,
    `activated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `activated_by` VARCHAR(128) NOT NULL,

    UNIQUE INDEX `uq_active_rule_version_rv`(`rule_version_id`),
    INDEX `idx_arv_prev_version`(`previous_version_id`),
    PRIMARY KEY (`singleton_key`),
    CONSTRAINT `chk_arv_singleton` CHECK (`singleton_key` = 1),
    CONSTRAINT `chk_arv_actor_nonempty` CHECK (CHAR_LENGTH(TRIM(`activated_by`)) > 0)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- AddForeignKey
ALTER TABLE `rule_version_sources` ADD CONSTRAINT `fk_rvs_version` FOREIGN KEY (`rule_version_id`) REFERENCES `rule_versions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `rule_version_sources` ADD CONSTRAINT `fk_rvs_source` FOREIGN KEY (`rule_source_id`) REFERENCES `rule_sources`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `holiday_rules` ADD CONSTRAINT `fk_hr_version` FOREIGN KEY (`rule_version_id`) REFERENCES `rule_versions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `holiday_overrides` ADD CONSTRAINT `fk_ho_version` FOREIGN KEY (`rule_version_id`) REFERENCES `rule_versions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `holiday_overrides` ADD CONSTRAINT `fk_ho_primary_source` FOREIGN KEY (`primary_source_id`) REFERENCES `rule_sources`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `calendar_rule_sets` ADD CONSTRAINT `fk_crs_version` FOREIGN KEY (`rule_version_id`) REFERENCES `rule_versions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `active_rule_version` ADD CONSTRAINT `fk_arv_active` FOREIGN KEY (`rule_version_id`) REFERENCES `rule_versions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `active_rule_version` ADD CONSTRAINT `fk_arv_previous` FOREIGN KEY (`previous_version_id`) REFERENCES `rule_versions`(`id`) ON DELETE SET NULL ON UPDATE RESTRICT;
