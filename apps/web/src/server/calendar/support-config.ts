/**
 * Server-only environment reader for `SUPPORT_EMAIL` (`DEF-G02-06`).
 *
 * Security rule (`S14`, `DEF-G02-06`):
 * - Must ONLY be read on the server (`src/server/` or `src/app/`), never via `NEXT_PUBLIC_*`.
 * - Never fabricates placeholder addresses (`support@lichviet.vn`, `contact@example.com`, etc.).
 * - Returns `null` when unset, empty, or malformed.
 */

const VALID_EMAIL_REGEX = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;

export function readSupportEmailFromEnv(): string | null {
  const raw = process.env.SUPPORT_EMAIL;
  if (typeof raw !== "string") {
    return null;
  }

  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > 254) {
    return null;
  }

  if (/[\r\n]/.test(trimmed) || !VALID_EMAIL_REGEX.test(trimmed)) {
    return null;
  }

  return trimmed;
}
