-- ============================================================================
-- Lich Viet — MySQL 8.4 Least Privilege Roles Template (ADR-DB-001 / S10 §6.1)
-- Reference SQL template for Staging / Production DBA bootstrap.
-- Replace CHANGE_ME_* placeholders before execution; NEVER commit real secrets.
-- ============================================================================

-- 1. Runtime read-only role (ONLY SELECT on the 7 P0 DATA-REF tables)
CREATE USER IF NOT EXISTS 'lichviet_ro'@'%' IDENTIFIED BY 'CHANGE_ME_STRONG_RO_PASSWORD';
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'lichviet_ro'@'%';

GRANT SELECT ON `lich_viet`.`rule_versions` TO 'lichviet_ro'@'%';
GRANT SELECT ON `lich_viet`.`rule_sources` TO 'lichviet_ro'@'%';
GRANT SELECT ON `lich_viet`.`rule_version_sources` TO 'lichviet_ro'@'%';
GRANT SELECT ON `lich_viet`.`holiday_rules` TO 'lichviet_ro'@'%';
GRANT SELECT ON `lich_viet`.`holiday_overrides` TO 'lichviet_ro'@'%';
GRANT SELECT ON `lich_viet`.`calendar_rule_sets` TO 'lichviet_ro'@'%';
GRANT SELECT ON `lich_viet`.`active_rule_version` TO 'lichviet_ro'@'%';

-- 2. Privileged migrator / release CLI role (DDL & DML on lich_viet only)
CREATE USER IF NOT EXISTS 'lichviet_migrator'@'%' IDENTIFIED BY 'CHANGE_ME_STRONG_MIGRATOR_PASSWORD';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, INDEX, REFERENCES
  ON `lich_viet`.* TO 'lichviet_migrator'@'%';

FLUSH PRIVILEGES;
