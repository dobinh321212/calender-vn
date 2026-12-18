/**
 * @lich-viet/calendar-engine — Pure TypeScript Calendar Engine (F01 / F03).
 *
 * Calendar domain types, reference data contracts, Gregorian civil-date
 * arithmetic, Vietnamese lunar algorithms, holiday resolution, and verified
 * cultural rules live in this package. It must remain strictly independent of
 * React, Next.js, Prisma, MySQL, DOM/browser APIs, network, and system clock.
 */

export const ENGINE_PACKAGE_NAME = "@lich-viet/calendar-engine" as const;
export const ENGINE_SCHEMA_VERSION = "1.0.0" as const;
export const SUPPORTED_TIMEZONE = "Asia/Ho_Chi_Minh" as const;

export * from "./data";
