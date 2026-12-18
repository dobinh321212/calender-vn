import type { PrismaClient } from "@prisma/client";
import type { RuleRepository, RuleRepositoryMode } from "@lich-viet/calendar-engine";
import { FileRuleRepository } from "./file-rule-repository";
import { PrismaMySqlRuleRepository } from "./mysql-rule-repository";

export interface CreateRuleRepositoryOptions {
  readonly mode?: RuleRepositoryMode;
  readonly dataDir?: string;
  readonly prisma?: PrismaClient;
}

export function resolveRuleRepositoryMode(rawMode?: string): RuleRepositoryMode {
  const value = (rawMode ?? process.env.RULE_REPO_MODE ?? "mysql").trim().toLowerCase();
  if (value === "file") {
    return "file";
  }
  return "mysql";
}

export function createRuleRepository(options: CreateRuleRepositoryOptions = {}): RuleRepository {
  const mode = options.mode ?? resolveRuleRepositoryMode();
  if (mode === "file") {
    return new FileRuleRepository(options.dataDir);
  }
  return new PrismaMySqlRuleRepository(options.prisma);
}
