import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  __lichVietRuntimePrisma?: PrismaClient;
};

export interface CreatePrismaClientOptions {
  readonly useTextProtocol?: boolean;
  readonly connectTimeoutMs?: number;
}

function buildMariaDbPoolConfig(
  connectionUrl: string,
  options: CreatePrismaClientOptions = {},
): {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  allowPublicKeyRetrieval: boolean;
  timezone: string;
  connectTimeout: number;
  acquireTimeout: number;
  connectionLimit: number;
} {
  const parsed = new URL(connectionUrl);
  const timeoutMs = options.connectTimeoutMs ?? 5000;
  return {
    host: parsed.hostname || "mysql",
    port: parsed.port ? Number(parsed.port) : 3306,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.replace(/^\//, ""),
    allowPublicKeyRetrieval: true,
    timezone: "+00:00",
    connectTimeout: timeoutMs,
    acquireTimeout: timeoutMs,
    connectionLimit: 5,
  };
}

export function createPrismaClient(
  connectionUrl: string,
  options: CreatePrismaClientOptions = {},
): PrismaClient {
  const poolConfig = buildMariaDbPoolConfig(connectionUrl, options);
  const adapter = new PrismaMariaDb(
    poolConfig,
    options.useTextProtocol ? { useTextProtocol: true } : undefined,
  );
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export function getRuntimePrismaClient(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url || url.trim().length === 0) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (process.env.NODE_ENV !== "production") {
    if (!globalForPrisma.__lichVietRuntimePrisma) {
      globalForPrisma.__lichVietRuntimePrisma = createPrismaClient(url);
    }
    return globalForPrisma.__lichVietRuntimePrisma;
  }

  if (!globalForPrisma.__lichVietRuntimePrisma) {
    globalForPrisma.__lichVietRuntimePrisma = createPrismaClient(url);
  }
  return globalForPrisma.__lichVietRuntimePrisma;
}

export function getMigratorDatabaseUrl(): string {
  const url = process.env.MIGRATOR_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url || url.trim().length === 0) {
    throw new Error("MIGRATOR_DATABASE_URL (or DATABASE_URL) is not configured.");
  }
  return url;
}
