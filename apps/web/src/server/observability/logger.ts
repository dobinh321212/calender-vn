/**
 * Structured JSON logger with automatic secret/DSN/PII redaction and
 * error log throttling (`S14` §4.2–§4.3).
 */

export type LogLevel = "info" | "warn" | "error";

export interface StructuredLogEntry {
  readonly level: LogLevel;
  readonly event: string;
  readonly requestId?: string;
  readonly route?: string;
  readonly method?: string;
  readonly status?: number;
  readonly latencyMs?: number;
  readonly errorCode?: string;
  readonly meta?: Readonly<Record<string, unknown>>;
}

export interface RedactionOptions {
  readonly isProduction?: boolean;
}

const SENSITIVE_KEY_PATTERN =
  /^(?:.*(?:password|passwd|pwd|secret|token|authorization|cookie|set-cookie|api[_-]?key|auth[_-]?key|signing[_-]?key|passphrase|credential|database[_-]?url|migrator[_-]?database[_-]?url|support[_-]?email|email|client[_-]?ip|remote[_-]?addr|x-forwarded-for|x-real-ip|user[_-]?agent)|ip)$/i;

const STACK_KEY_PATTERN = /^(?:stack|errorStack|trace)$/i;

const DSN_REGEX = /\b(?:mysql|mariadb|postgres(?:ql)?|mongodb(?:\+srv)?|redis):\/\/[^\s"'`<>]+/gi;
const BEARER_REGEX = /\bBearer\s+[A-Za-z0-9._~+/=-]+/gi;
const INLINE_SECRET_KV_REGEX =
  /\b(password|passwd|secret|token|authorization|cookie|database_url|migrator_database_url|internal_revalidate_token|support_email|api_key)\s*([=:])\s*(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi;
const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const IPV4_REGEX = /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g;
const STACK_LINE_REGEX = /\s+at\s+[^\r\n]+/g;

const MAX_LOG_STRING_LENGTH = 500;
const MAX_REDACTION_DEPTH = 6;
const DEFAULT_THROTTLE_WINDOW_MS = 60_000;
const MAX_THROTTLE_CACHE_SIZE = 256;

const throttledLogTimestamps = new Map<string, number>();

function stripCrLf(value: string): string {
  return value.replace(/[\r\n\t]+/g, " ");
}

function truncateForLog(value: string, maxLength = MAX_LOG_STRING_LENGTH): string {
  if (value.length <= maxLength) {
    return value;
  }
  return `${value.slice(0, maxLength)}...[truncated]`;
}

export function sanitizeRouteForLog(rawRoute: string | undefined): string | undefined {
  if (!rawRoute) {
    return undefined;
  }
  const withoutQuery = rawRoute.split("?")[0] ?? rawRoute;
  return truncateForLog(redactSensitiveText(withoutQuery), 160);
}

/**
 * Redacts DSN strings, Bearer tokens, inline secret assignments, emails,
 * IPv4 addresses, CRLF characters, and (in production) stack traces.
 */
export function redactSensitiveText(input: string, options: RedactionOptions = {}): string {
  const isProduction = options.isProduction ?? process.env.NODE_ENV === "production";

  let sanitized = input
    .replace(DSN_REGEX, "[REDACTED_DSN]")
    .replace(BEARER_REGEX, "Bearer [REDACTED]")
    .replace(INLINE_SECRET_KV_REGEX, (_match, key: string, sep: string) => `${key}${sep}[REDACTED]`)
    .replace(EMAIL_REGEX, "[REDACTED_EMAIL]")
    .replace(IPV4_REGEX, "[REDACTED_IP]");

  if (isProduction) {
    sanitized = sanitized.replace(STACK_LINE_REGEX, " [REDACTED_FRAME]");
  }

  return truncateForLog(stripCrLf(sanitized));
}

function redactValueInternal(
  value: unknown,
  isProduction: boolean,
  depth: number,
  seen: WeakSet<object>,
): unknown {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === "string") {
    return redactSensitiveText(value, { isProduction });
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return value;
  }

  if (typeof value === "bigint") {
    return value.toString();
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "InvalidDate" : value.toISOString();
  }

  if (depth >= MAX_REDACTION_DEPTH) {
    return "[MAX_DEPTH]";
  }

  if (value instanceof Error) {
    const base: Record<string, unknown> = {
      name: redactSensitiveText(value.name, { isProduction }),
      message: redactSensitiveText(value.message, { isProduction }),
    };

    if (!isProduction && typeof value.stack === "string") {
      base.stack = redactSensitiveText(value.stack, { isProduction });
    }

    return base;
  }

  if (Array.isArray(value)) {
    if (seen.has(value)) {
      return "[CIRCULAR]";
    }
    seen.add(value);
    return value
      .slice(0, 50)
      .map((item) => redactValueInternal(item, isProduction, depth + 1, seen));
  }

  if (typeof value === "object") {
    if (seen.has(value)) {
      return "[CIRCULAR]";
    }
    seen.add(value);

    const out: Record<string, unknown> = {};
    for (const [key, entryValue] of Object.entries(value)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        out[key] = "[REDACTED]";
        continue;
      }

      if (STACK_KEY_PATTERN.test(key)) {
        if (isProduction) {
          out[key] = "[REDACTED_STACK]";
        } else if (typeof entryValue === "string") {
          out[key] = redactSensitiveText(entryValue, { isProduction });
        } else {
          out[key] = "[REDACTED_STACK]";
        }
        continue;
      }

      out[key] = redactValueInternal(entryValue, isProduction, depth + 1, seen);
    }
    return out;
  }

  return String(value);
}

/**
 * Recursively redacts sensitive keys, DSNs, PII, and production stack traces
 * from any structured log payload.
 */
export function redactLogPayload<T = unknown>(payload: T, options: RedactionOptions = {}): unknown {
  const isProduction = options.isProduction ?? process.env.NODE_ENV === "production";
  return redactValueInternal(payload, isProduction, 0, new WeakSet());
}

export function formatStructuredLogRecord(
  entry: StructuredLogEntry,
  options: RedactionOptions = {},
): Record<string, unknown> {
  const isProduction = options.isProduction ?? process.env.NODE_ENV === "production";
  const record: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    level: entry.level,
    event: redactSensitiveText(entry.event, { isProduction }),
  };

  if (entry.requestId) {
    record.requestId = redactSensitiveText(entry.requestId, { isProduction });
  }
  if (entry.route) {
    record.route = sanitizeRouteForLog(entry.route);
  }
  if (entry.method) {
    record.method = redactSensitiveText(entry.method, { isProduction });
  }
  if (typeof entry.status === "number") {
    record.status = entry.status;
  }
  if (typeof entry.latencyMs === "number" && Number.isFinite(entry.latencyMs)) {
    record.latencyMs = Math.max(0, Math.round(entry.latencyMs));
  }
  if (entry.errorCode) {
    record.errorCode = redactSensitiveText(entry.errorCode, { isProduction });
  }
  if (entry.meta && Object.keys(entry.meta).length > 0) {
    record.meta = redactLogPayload(entry.meta, { isProduction });
  }

  return record;
}

export function logEvent(entry: StructuredLogEntry, options: RedactionOptions = {}): void {
  const record = formatStructuredLogRecord(entry, options);
  const serialized = JSON.stringify(record);

  if (entry.level === "error") {
    console.error(serialized);
  } else if (entry.level === "warn") {
    console.warn(serialized);
  } else {
    console.info(serialized);
  }
}

/**
 * Throttles repetitive log events (e.g. during a MySQL outage) to avoid filling
 * VPS disk space (`S14` §4.3). Returns `true` when the log was emitted.
 */
export function logThrottledEvent(
  dedupKey: string,
  entry: StructuredLogEntry,
  windowMs = DEFAULT_THROTTLE_WINDOW_MS,
  nowMs = Date.now(),
  options: RedactionOptions = {},
): boolean {
  const lastLoggedAt = throttledLogTimestamps.get(dedupKey);
  if (lastLoggedAt !== undefined && nowMs - lastLoggedAt < windowMs) {
    return false;
  }

  if (throttledLogTimestamps.size >= MAX_THROTTLE_CACHE_SIZE) {
    const oldestKey = throttledLogTimestamps.keys().next().value;
    if (oldestKey !== undefined) {
      throttledLogTimestamps.delete(oldestKey);
    }
  }

  throttledLogTimestamps.delete(dedupKey);
  throttledLogTimestamps.set(dedupKey, nowMs);
  logEvent(entry, options);
  return true;
}

export function resetThrottledLogCache(): void {
  throttledLogTimestamps.clear();
}
