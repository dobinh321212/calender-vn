/**
 * Pure HTTP Security Headers, Content-Security-Policy (`DEF-G02-05`),
 * and URL/input abuse validation helpers (`S14`).
 *
 * Pure TypeScript only: zero imports from `@lich-viet/calendar-engine`,
 * `@prisma/*`, or `src/server/**`.
 */

export const MAX_REQUEST_URL_LENGTH = 512;

const ALLOWED_APP_ENVS = new Set(["local", "staging", "production"]);

export interface SecurityHeaderOptions {
  readonly appEnv?: string;
  readonly nodeEnv?: string;
  readonly includeCsp?: boolean;
}

export function resolveSafeAppEnv(rawAppEnv: string | undefined = process.env.APP_ENV): string {
  if (rawAppEnv && ALLOWED_APP_ENVS.has(rawAppEnv)) {
    return rawAppEnv;
  }
  return "local";
}

/**
 * Builds the Next.js 16 compatible strict static CSP (`DEF-G02-05`, `S14` §3.1):
 * - Self-hosted `Be Vietnam Pro` via `next/font/google` -> `font-src 'self'` (zero external font CDN)
 * - `img-src 'self' data:`
 * - `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`, `form-action 'self'`
 * - `script-src 'self' 'unsafe-inline'` (with `'unsafe-eval'` only in `NODE_ENV === "development"`):
 *   chosen over per-request nonce so static `/_not-found` and Nginx `s-maxage` edge caching work
 *   without hydration script nonce mismatches.
 * - `upgrade-insecure-requests` is emitted ONLY in `APP_ENV === "production"` so local HTTP is not broken.
 */
export function buildContentSecurityPolicy(options: SecurityHeaderOptions = {}): string {
  const appEnv = resolveSafeAppEnv(options.appEnv);
  const nodeEnv = options.nodeEnv ?? process.env.NODE_ENV;
  const isDev = nodeEnv === "development";

  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];

  if (appEnv === "production") {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
}

/**
 * Returns environment-invariant security headers safe to attach at build time in `next.config.ts`.
 */
export function buildInvariantSecurityHeaders(): Record<string, string> {
  return {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Cross-Origin-Opener-Policy": "same-origin",
  };
}

export function buildInvariantSecurityHeaderEntries(): Array<{ key: string; value: string }> {
  return Object.entries(buildInvariantSecurityHeaders()).map(([key, value]) => ({
    key,
    value,
  }));
}

/**
 * Builds the full runtime security headers map including CSP and conditional HSTS
 * (`Strict-Transport-Security` ONLY when `APP_ENV === "production"`).
 */
export function buildSecurityHeaders(options: SecurityHeaderOptions = {}): Record<string, string> {
  const appEnv = resolveSafeAppEnv(options.appEnv);
  const headers: Record<string, string> = {
    ...buildInvariantSecurityHeaders(),
  };

  if (options.includeCsp !== false) {
    headers["Content-Security-Policy"] = buildContentSecurityPolicy({
      appEnv,
      nodeEnv: options.nodeEnv,
    });
  }

  if (appEnv === "production") {
    headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
  }

  return headers;
}

export function applySecurityHeaders(headers: Headers, options: SecurityHeaderOptions = {}): void {
  const securityHeaders = buildSecurityHeaders(options);
  for (const [key, value] of Object.entries(securityHeaders)) {
    headers.set(key, value);
  }
}

export type UrlSafetyValidationResult =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly reason: "url-too-long" | "control-chars" | "malformed-encoding";
    };

function hasControlCharacters(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

/**
 * Validates raw request path + search string against length abuse (> 512 chars),
 * ASCII control characters, null bytes, and malformed percent-encoding.
 */
export function validateRequestUrlSafety(
  rawPathAndQuery: string,
  maxLength = MAX_REQUEST_URL_LENGTH,
): UrlSafetyValidationResult {
  if (rawPathAndQuery.length > maxLength) {
    return { ok: false, reason: "url-too-long" };
  }

  if (hasControlCharacters(rawPathAndQuery)) {
    return { ok: false, reason: "control-chars" };
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(rawPathAndQuery);
  } catch {
    return { ok: false, reason: "malformed-encoding" };
  }

  if (hasControlCharacters(decoded)) {
    return { ok: false, reason: "control-chars" };
  }

  return { ok: true };
}
