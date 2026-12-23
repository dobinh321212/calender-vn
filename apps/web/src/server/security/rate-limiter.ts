import crypto from "node:crypto";

/**
 * In-memory sliding-window rate limiter with bounded LRU Map (`maxEntries` cap)
 * to prevent memory leaks under IP-flooding DoS attacks (`S14` §3.2, `RSK-03`).
 */

export const DEFAULT_RATE_LIMIT_WINDOW_MS = 60_000;
export const DEFAULT_RATE_LIMIT_MAX_REQUESTS = 120;
export const DEFAULT_LOCAL_RATE_LIMIT_MAX_REQUESTS = 1200;
export const DEFAULT_RATE_LIMIT_MAX_ENTRIES = 10_000;

export interface RateLimiterOptions {
  readonly windowMs?: number;
  readonly maxRequests?: number;
  readonly maxEntries?: number;
  readonly enabled?: boolean;
  readonly nowProvider?: () => number;
}

export interface RateLimitDecision {
  readonly allowed: boolean;
  readonly limit: number;
  readonly remaining: number;
  readonly resetAtMs: number;
  readonly retryAfterSeconds: number;
}

export interface RateLimiter {
  consume(rawKey: string): RateLimitDecision;
  reset(): void;
  size(): number;
}

interface BucketEntry {
  timestamps: number[];
  lastSeenMs: number;
}

function normalizePositiveInt(value: number | undefined, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 1) {
    return fallback;
  }
  return Math.floor(value);
}

export function createRateLimiter(options: RateLimiterOptions = {}): RateLimiter {
  const windowMs = normalizePositiveInt(options.windowMs, DEFAULT_RATE_LIMIT_WINDOW_MS);
  const maxRequests = normalizePositiveInt(options.maxRequests, DEFAULT_RATE_LIMIT_MAX_REQUESTS);
  const maxEntries = normalizePositiveInt(options.maxEntries, DEFAULT_RATE_LIMIT_MAX_ENTRIES);
  const enabled = options.enabled ?? true;
  const nowProvider = options.nowProvider ?? (() => Date.now());

  const buckets = new Map<string, BucketEntry>();

  const pruneExpiredBuckets = (cutoffMs: number): void => {
    for (const [key, entry] of buckets) {
      if (entry.lastSeenMs <= cutoffMs) {
        buckets.delete(key);
      }
      if (buckets.size < maxEntries) {
        break;
      }
    }
  };

  return {
    consume(rawKey: string): RateLimitDecision {
      const nowMs = nowProvider();

      if (!enabled) {
        return {
          allowed: true,
          limit: maxRequests,
          remaining: maxRequests,
          resetAtMs: nowMs + windowMs,
          retryAfterSeconds: 0,
        };
      }

      const key = rawKey.length > 0 ? rawKey : "fallback:direct";
      const cutoffMs = nowMs - windowMs;
      const existing = buckets.get(key);

      let entry: BucketEntry;
      if (existing) {
        // Refresh LRU position by deleting and re-inserting.
        buckets.delete(key);
        const activeTimestamps = existing.timestamps.filter((ts) => ts > cutoffMs);
        entry = {
          timestamps: activeTimestamps,
          lastSeenMs: nowMs,
        };
      } else {
        if (buckets.size >= maxEntries) {
          pruneExpiredBuckets(cutoffMs);
        }
        while (buckets.size >= maxEntries) {
          const lruKey = buckets.keys().next().value;
          if (lruKey === undefined) {
            break;
          }
          buckets.delete(lruKey);
        }
        entry = {
          timestamps: [],
          lastSeenMs: nowMs,
        };
      }

      if (entry.timestamps.length >= maxRequests) {
        const oldestTs = entry.timestamps[0] ?? nowMs;
        const resetAtMs = oldestTs + windowMs;
        const retryAfterSeconds = Math.max(1, Math.ceil((resetAtMs - nowMs) / 1000));
        buckets.set(key, entry);
        return {
          allowed: false,
          limit: maxRequests,
          remaining: 0,
          resetAtMs,
          retryAfterSeconds,
        };
      }

      entry.timestamps.push(nowMs);
      buckets.set(key, entry);

      const oldestTs = entry.timestamps[0] ?? nowMs;
      return {
        allowed: true,
        limit: maxRequests,
        remaining: Math.max(0, maxRequests - entry.timestamps.length),
        resetAtMs: oldestTs + windowMs,
        retryAfterSeconds: 0,
      };
    },

    reset(): void {
      buckets.clear();
    },

    size(): number {
      return buckets.size;
    },
  };
}

function isReasonableIpToken(raw: string): boolean {
  if (raw.length === 0 || raw.length > 64) {
    return false;
  }
  return /^[0-9a-fA-F:.]+$/.test(raw);
}

/**
 * Extracts client IP ONLY when `TRUST_PROXY === "true"` (`S14` §3.2),
 * preferring `x-real-ip` and falling back to the first hop of `x-forwarded-for`.
 */
export function extractClientIpFromHeaders(
  headers: Headers,
  trustProxy = process.env.TRUST_PROXY === "true",
): string | null {
  if (!trustProxy) {
    return null;
  }

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp && isReasonableIpToken(realIp)) {
    return realIp;
  }

  const forwardedFor = headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstHop = forwardedFor.split(",")[0]?.trim();
    if (firstHop && isReasonableIpToken(firstHop)) {
      return firstHop;
    }
  }

  return null;
}

/**
 * Produces an anonymized SHA-256 bucket key from a request without exposing
 * or storing raw client IP addresses in logs or memory.
 */
export function deriveRateLimitClientKey(
  request: Request,
  options: { readonly trustProxy?: boolean; readonly scope?: string } = {},
): string {
  const scope = options.scope ?? "api";
  const ip = extractClientIpFromHeaders(request.headers, options.trustProxy);
  if (!ip) {
    return `${scope}:direct`;
  }
  const digest = crypto.createHash("sha256").update(ip, "utf8").digest("hex").slice(0, 24);
  return `${scope}:ip:${digest}`;
}

function parsePositiveEnvInt(raw: string | undefined, fallback: number): number {
  if (!raw) {
    return fallback;
  }
  const parsed = Number(raw.trim());
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return fallback;
  }
  return parsed;
}

function resolveEnvLimiterConfig() {
  const defaultMaxRequests =
    process.env.APP_ENV === "local"
      ? DEFAULT_LOCAL_RATE_LIMIT_MAX_REQUESTS
      : DEFAULT_RATE_LIMIT_MAX_REQUESTS;

  return {
    enabled: process.env.RATE_LIMIT_ENABLED !== "false",
    maxRequests: parsePositiveEnvInt(process.env.RATE_LIMIT_MAX_REQUESTS, defaultMaxRequests),
    windowMs: parsePositiveEnvInt(process.env.RATE_LIMIT_WINDOW_MS, DEFAULT_RATE_LIMIT_WINDOW_MS),
  };
}

let cachedEnvConfigKey = "";
let singletonApiLimiter: RateLimiter | null = null;

function getSingletonApiLimiter(): RateLimiter {
  const config = resolveEnvLimiterConfig();
  const key = `${config.enabled}:${config.maxRequests}:${config.windowMs}`;
  if (!singletonApiLimiter || cachedEnvConfigKey !== key) {
    cachedEnvConfigKey = key;
    singletonApiLimiter = createRateLimiter({
      enabled: config.enabled,
      maxRequests: config.maxRequests,
      windowMs: config.windowMs,
      maxEntries: DEFAULT_RATE_LIMIT_MAX_ENTRIES,
    });
  }
  return singletonApiLimiter;
}

export function checkApiRateLimit(request: Request, scope = "api"): RateLimitDecision {
  const key = deriveRateLimitClientKey(request, { scope });
  return getSingletonApiLimiter().consume(key);
}

export function resetApiRateLimiter(): void {
  singletonApiLimiter?.reset();
}
