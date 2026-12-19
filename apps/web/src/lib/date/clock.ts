/**
 * Server/shared Vietnam civil-clock adapter (`Asia/Ho_Chi_Minh`, UTC+7).
 *
 * Pure TypeScript only: zero imports from `@lich-viet/calendar-engine` or
 * `src/server/**` (enforced by `eslint.config.mjs` Boundary Rule 2).
 */

export const VIETNAM_TIMEZONE = "Asia/Ho_Chi_Minh" as const;
export const VIETNAM_UTC_OFFSET_MINUTES = 420 as const;

const SECONDS_PER_DAY = 86_400;
const EDGE_SAFETY_MARGIN_SECONDS = 2;
const EDGE_NO_CACHE_THRESHOLD_SECONDS = 5;
const DEFAULT_MAX_EDGE_TTL_SECONDS = 300;

export interface CivilSolarDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

export interface VietnamClockSnapshot {
  readonly solar: CivilSolarDate;
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
  readonly isoString: string;
  readonly secondsUntilMidnight: number;
  readonly safeEdgeTtlSeconds: number;
  readonly nextMidnightUtcMs: number;
}

export interface ClockAdapter {
  getTodaySolar(): CivilSolarDate;
  getNowIsoVn(): string;
  getSecondsUntilVnMidnight(): number;
  getClockSnapshot(maxEdgeTtlSeconds?: number): VietnamClockSnapshot;
}

const vietnamFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: VIETNAM_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function pad4(value: number): string {
  return String(value).padStart(4, "0");
}

function assertValidDate(now: Date): number {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new RangeError("Thời gian đầu vào cho đồng hồ Việt Nam không hợp lệ.");
  }
  return now.getTime();
}

function extractVietnamParts(now: Date): {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
} {
  const parts = vietnamFormatter.formatToParts(now);
  const values: Record<string, string> = {};

  for (const part of parts) {
    if (part.type !== "literal") {
      values[part.type] = part.value;
    }
  }

  const year = Number(values.year);
  const month = Number(values.month);
  const day = Number(values.day);
  const rawHour = Number(values.hour);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(values.minute);
  const second = Number(values.second);

  if (
    !Number.isSafeInteger(year) ||
    !Number.isSafeInteger(month) ||
    !Number.isSafeInteger(day) ||
    !Number.isSafeInteger(hour) ||
    !Number.isSafeInteger(minute) ||
    !Number.isSafeInteger(second)
  ) {
    throw new RangeError("Không thể phân giải thời gian theo múi giờ Asia/Ho_Chi_Minh.");
  }

  return { year, month, day, hour, minute, second };
}

/**
 * Computes a safe HTTP/Edge cache TTL (in seconds) that never crosses
 * `00:00:00 Asia/Ho_Chi_Minh` (`S13` §2.2).
 */
export function computeSafeEdgeTtlSeconds(
  secondsUntilMidnight: number,
  maxTtlSeconds: number = DEFAULT_MAX_EDGE_TTL_SECONDS,
): number {
  if (
    !Number.isFinite(secondsUntilMidnight) ||
    !Number.isFinite(maxTtlSeconds) ||
    secondsUntilMidnight <= EDGE_NO_CACHE_THRESHOLD_SECONDS ||
    maxTtlSeconds <= 0
  ) {
    return 0;
  }

  const boundedMax = Math.floor(maxTtlSeconds);
  const safeRemaining = Math.floor(secondsUntilMidnight) - EDGE_SAFETY_MARGIN_SECONDS;
  return Math.max(0, Math.min(boundedMax, safeRemaining));
}

/**
 * Returns the full `Asia/Ho_Chi_Minh` civil clock snapshot for `now` (defaults to `new Date()`),
 * independent of the host OS/Node process `TZ`.
 */
export function getVietnamClockSnapshot(
  now: Date = new Date(),
  maxEdgeTtlSeconds: number = DEFAULT_MAX_EDGE_TTL_SECONDS,
): VietnamClockSnapshot {
  const nowMs = assertValidDate(now);
  const { year, month, day, hour, minute, second } = extractVietnamParts(now);

  const solar: CivilSolarDate = Object.freeze({ year, month, day });
  const elapsedSeconds = hour * 3600 + minute * 60 + second;
  const secondsUntilMidnight = SECONDS_PER_DAY - elapsedSeconds;
  const safeEdgeTtlSeconds = computeSafeEdgeTtlSeconds(secondsUntilMidnight, maxEdgeTtlSeconds);

  const msInSecond = ((nowMs % 1000) + 1000) % 1000;
  const nextMidnightUtcMs = nowMs - msInSecond + secondsUntilMidnight * 1000;

  const isoString = `${pad4(year)}-${pad2(month)}-${pad2(day)}T${pad2(hour)}:${pad2(minute)}:${pad2(second)}+07:00`;

  return Object.freeze({
    solar,
    hour,
    minute,
    second,
    isoString,
    secondsUntilMidnight,
    safeEdgeTtlSeconds,
    nextMidnightUtcMs,
  });
}

/**
 * Returns today's Gregorian civil date (`{ year, month, day }`) in `Asia/Ho_Chi_Minh`.
 */
export function getVietnamToday(now: Date = new Date()): CivilSolarDate {
  return getVietnamClockSnapshot(now).solar;
}

/**
 * Returns the integer number of seconds (1..86400) remaining until `00:00:00`
 * the next day in `Asia/Ho_Chi_Minh`.
 */
export function getSecondsUntilVietnamMidnight(now: Date = new Date()): number {
  return getVietnamClockSnapshot(now).secondsUntilMidnight;
}

/**
 * Returns a safe HTTP/Edge cache TTL (`s-maxage`) in seconds capped before
 * `00:00:00 Asia/Ho_Chi_Minh` (`0` when `<= 5s` remain).
 */
export function getSafeEdgeTtlUntilVietnamMidnight(
  now: Date = new Date(),
  maxTtlSeconds: number = DEFAULT_MAX_EDGE_TTL_SECONDS,
): number {
  return getVietnamClockSnapshot(now, maxTtlSeconds).safeEdgeTtlSeconds;
}

/**
 * Creates a deterministic or live `ClockAdapter` bound to `nowProvider`.
 */
export function createVietnamClockAdapter(
  nowProvider: () => Date = () => new Date(),
): ClockAdapter {
  return {
    getTodaySolar(): CivilSolarDate {
      return getVietnamToday(nowProvider());
    },
    getNowIsoVn(): string {
      return getVietnamClockSnapshot(nowProvider()).isoString;
    },
    getSecondsUntilVnMidnight(): number {
      return getSecondsUntilVietnamMidnight(nowProvider());
    },
    getClockSnapshot(maxEdgeTtlSeconds?: number): VietnamClockSnapshot {
      return getVietnamClockSnapshot(nowProvider(), maxEdgeTtlSeconds);
    },
  };
}
