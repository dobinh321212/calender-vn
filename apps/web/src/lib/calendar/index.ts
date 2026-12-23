/**
 * Pure UI presentation and formatting helpers for calendar DTOs (`apps/web/src/lib/calendar`).
 *
 * Strictly pure TypeScript: contains ZERO calendar calculation algorithms and
 * ZERO imports from `@lich-viet/calendar-engine` or `src/server/**`.
 */

import type {
  CalendarCellVisualState,
  CanChiConventionIdDto,
  CellHolidayMarkerMeta,
  DayInfoDto,
  HolidayBadgeMeta,
  HolidayBadgeVariant,
  HolidayOccurrenceDto,
  HourSegmentRoleDto,
  LunarDateDto,
  MonthCellDto,
  OfficialDayOffScopeDto,
  RuleSourceDto,
  RuleSourceTypeDto,
  SolarDateDto,
  WeekdayDto,
} from "./types";

export type {
  ApiErrorCodeDto,
  ApiErrorResponseDto,
  ApiResponseMetaDto,
  ApiSuccessResponseDto,
  CalendarCellVisualState,
  CalendarMetaDto,
  CanChiConventionIdDto,
  CanChiDto,
  CellHolidayMarkerMeta,
  CulturalInfoDto,
  DataStatusDto,
  DayInfoDto,
  DayNavigationLinksDto,
  DayViewDto,
  HolidayBadgeMeta,
  HolidayBadgeVariant,
  HolidayBasisDto,
  HolidayCategoryCountsDto,
  HolidayCategoryDto,
  HolidayCategoryFilterDto,
  HolidayOccurrenceDto,
  HolidaySignificanceDto,
  HolidaysViewDto,
  HomeViewDto,
  HourChiNameDto,
  HourGroupKeyDto,
  HourRangeDto,
  HourRangeTypeDto,
  HourSegmentRoleDto,
  LunarDateDto,
  LunarMonthOptionDto,
  LunarMonthsDto,
  LunarRangeCoverageDto,
  LunarToSolarResultDto,
  MonthCellDto,
  MonthGridDto,
  MonthNavigationLinksDto,
  MonthViewDto,
  OfficialDayOffScopeDto,
  RuleLifecycleStatusDto,
  RuleSourceDto,
  RuleSourceTypeDto,
  SolarDateDto,
  SolarRangeDto,
  SolarTermInfoDto,
  SolarToLunarResultDto,
  UnavailableCulturalInfoDto,
  UpcomingHolidayDto,
  VerifiedCulturalInfoDto,
  WeekdayDto,
  YearMonthSummaryDto,
  YearOverviewDto,
  YearViewDto,
} from "./types";

export const CULTURAL_DISCLAIMER_TEXT =
  "Thông tin ngày tốt, giờ tốt dựa trên quan niệm văn hóa dân gian, chỉ mang tính tham khảo." as const;

const WEEKDAY_LABELS_VI: Readonly<Record<WeekdayDto, string>> = Object.freeze({
  1: "Thứ Hai",
  2: "Thứ Ba",
  3: "Thứ Tư",
  4: "Thứ Năm",
  5: "Thứ Sáu",
  6: "Thứ Bảy",
  7: "Chủ Nhật",
});

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function pad4(value: number): string {
  return String(value).padStart(4, "0");
}

/**
 * Formats an ISO weekday (`1..7`, Monday=1 .. Sunday=7) to its Vietnamese label.
 */
export function getWeekdayLabelVi(weekday: WeekdayDto): string {
  return WEEKDAY_LABELS_VI[weekday];
}

/**
 * Formats a `SolarDateDto` as `DD/MM/YYYY`.
 */
export function formatSolarDateDdMmYyyy(solar: SolarDateDto): string {
  return `${pad2(solar.day)}/${pad2(solar.month)}/${pad4(solar.year)}`;
}

/**
 * Formats a `SolarDateDto` as compact `DD/MM`.
 */
export function formatSolarDateDdMm(solar: SolarDateDto): string {
  return `${pad2(solar.day)}/${pad2(solar.month)}`;
}

/**
 * Formats a `SolarDateDto` as canonical ISO `YYYY-MM-DD`.
 */
export function formatSolarDateIso(solar: SolarDateDto): string {
  return `${pad4(solar.year)}-${pad2(solar.month)}-${pad2(solar.day)}`;
}

/**
 * Formats a `LunarDateDto` as `"Ngày DD tháng MM [nhuận] năm YYYY"`.
 * Rejects `month = 13` or invalid month/day ranges to guard against corrupted DTOs.
 */
export function formatLunarSubtitleVi(lunar: LunarDateDto): string {
  if (!Number.isInteger(lunar.month) || lunar.month < 1 || lunar.month > 12) {
    throw new RangeError("Tháng âm lịch không hợp lệ (chỉ chấp nhận 1..12 kèm isLeapMonth).");
  }
  const leapSuffix = lunar.isLeapMonth ? " nhuận" : "";
  return `Ngày ${pad2(lunar.day)} tháng ${pad2(lunar.month)}${leapSuffix} năm ${lunar.year}`;
}

/**
 * Formats a minute-of-day (`0..1440`) as `HH:MM`.
 */
export function formatMinuteOfDay(minute: number): string {
  const clamped = Math.max(0, Math.min(1440, Math.floor(minute)));
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${pad2(hours)}:${pad2(mins)}`;
}

/**
 * Formats an `HourRangeDto` interval as `HH:MM–HH:MM`.
 */
export function formatHourInterval(startMinute: number, endMinuteExclusive: number): string {
  return `${formatMinuteOfDay(startMinute)}–${formatMinuteOfDay(endMinuteExclusive)}`;
}

/**
 * Formats a `transitionAt` ISO-8601 string (`YYYY-MM-DDTHH:mm:ss+07:00`) into `HH:mm (UTC+7)`
 * without touching `Date` or host timezone.
 */
export function formatTransitionTimeUtc7(transitionAt: string): string {
  const match = /T(\d{2}):(\d{2})/.exec(transitionAt);
  if (match === null) {
    return transitionAt;
  }
  return `${match[1]}:${match[2]} (UTC+7)`;
}

/**
 * Maps a Can Chi convention identifier to its readable Vietnamese label.
 */
export function getCanChiConventionLabelVi(conventionId: CanChiConventionIdDto): string {
  if (conventionId === "vn-canchi-tet-lunar-v1") {
    return "Hệ A · Đổi năm theo Tết Âm lịch (vn-canchi-tet-lunar-v1)";
  }
  return "Đổi năm theo Tiết Lập xuân (vn-canchi-tietkhi-v1)";
}

/**
 * Returns the readable Vietnamese label for an `HourSegmentRoleDto`, or `null` for full segments.
 */
export function getHourSegmentRoleLabelVi(role?: HourSegmentRoleDto): string | null {
  switch (role) {
    case "after-midnight":
      return "Đầu ngày · sau nửa đêm";
    case "before-midnight":
      return "Cuối ngày · nối sang hôm sau";
    default:
      return null;
  }
}

/**
 * Returns the Vietnamese label for an `OfficialDayOffScopeDto`, or `null` if omitted.
 */
export function getOfficialDayOffScopeLabelVi(appliesTo?: OfficialDayOffScopeDto): string | null {
  switch (appliesTo) {
    case "all":
      return "Áp dụng toàn quốc";
    case "public-sector":
      return "Áp dụng cho cán bộ, công chức, viên chức";
    case "note-enterprise":
      return "Lưu ý: Doanh nghiệp bố trí theo quy định";
    default:
      return null;
  }
}

/**
 * Resolves the 6 distinct UI badge variants for `HolidayOccurrenceDto` per
 * `state-matrix.md` and `DEF-G02-05`.
 */
export function getHolidayBadgeMeta(
  occurrence: Pick<
    HolidayOccurrenceDto,
    "category" | "dateBasis" | "significance" | "isOfficialDayOff"
  >,
): HolidayBadgeMeta {
  if (occurrence.category === "public-holiday") {
    if (occurrence.isOfficialDayOff) {
      return {
        variant: "official-day-off",
        label: "Ngày lễ · Nghỉ lễ",
        description: "Ngày nghỉ lễ chính thức theo quy định",
      };
    }
    if (occurrence.dateBasis === "official-announcement") {
      return {
        variant: "annotate-swap",
        label: "Ngày làm việc (Hoán đổi)",
        description: "Ngày làm việc bù / hoán đổi theo thông báo chính thức",
      };
    }
    return {
      variant: "public-holiday",
      label: "Ngày lễ",
      description: "Ngày lễ quốc gia (không phải ngày nghỉ chính thức)",
    };
  }

  if (occurrence.category === "commemoration") {
    return {
      variant: "commemoration",
      label: "Kỷ niệm",
      description: "Ngày kỷ niệm lịch sử, văn hóa",
    };
  }

  if (occurrence.significance === "monthly-observance") {
    return {
      variant: "monthly-observance",
      label: "Ngày âm lịch",
      description: "Ngày Mùng 1 hoặc Rằm âm lịch hằng tháng",
    };
  }

  return {
    variant: "tradition",
    label: "Truyền thống",
    description: "Ngày lễ, phong tục truyền thống Việt Nam",
  };
}

/**
 * Maps `RuleSourceTypeDto` to its Vietnamese display label.
 */
export function getRuleSourceTypeLabelVi(sourceType: RuleSourceTypeDto): string {
  switch (sourceType) {
    case "legal-statute":
      return "Văn bản pháp luật";
    case "gov-announcement":
      return "Thông báo cơ quan Nhà nước";
    case "astronomical-ephemeris":
      return "Lịch thiên văn";
    case "editorial-reference":
      return "Tài liệu đối chiếu";
  }
}

/**
 * Collects all unique `sourceIds` actually referenced by verified cultural fields
 * and published holiday occurrences on a `DayInfoDto`.
 */
export function collectDaySourceIds(dayInfo: DayInfoDto): readonly string[] {
  const ids = new Set<string>();

  if (dayInfo.canChi.status === "verified") {
    for (const id of dayInfo.canChi.sourceIds) {
      ids.add(id);
    }
  }
  if (dayInfo.solarTerm.status === "verified") {
    for (const id of dayInfo.solarTerm.sourceIds) {
      ids.add(id);
    }
  }
  if (dayInfo.auspiciousHours.status === "verified") {
    for (const id of dayInfo.auspiciousHours.sourceIds) {
      ids.add(id);
    }
  }
  for (const holiday of dayInfo.holidays) {
    for (const id of holiday.sourceIds) {
      ids.add(id);
    }
  }

  return Array.from(ids);
}

/**
 * Resolves the `RuleSourceDto` records actually referenced by either a list of
 * `sourceIds` or a `DayInfoDto`. Only returns sources with `status === "published"`.
 */
export function resolveUsedSources(
  sourceIdsOrDayInfo: readonly string[] | DayInfoDto,
  sources: readonly RuleSourceDto[],
): readonly RuleSourceDto[] {
  const targetIds = Array.isArray(sourceIdsOrDayInfo)
    ? new Set(sourceIdsOrDayInfo)
    : new Set(collectDaySourceIds(sourceIdsOrDayInfo as DayInfoDto));

  if (targetIds.size === 0 || sources.length === 0) {
    return [];
  }

  const resolved: RuleSourceDto[] = [];
  const seenKeys = new Set<string>();

  for (const source of sources) {
    if (source.status !== "published") {
      continue;
    }
    const matches = targetIds.has(source.sourceKey) || targetIds.has(source.id);
    if (matches && !seenKeys.has(source.sourceKey)) {
      seenKeys.add(source.sourceKey);
      resolved.push(source);
    }
  }

  return resolved;
}

/**
 * Checks structural equality between two `SolarDateDto` civil dates.
 */
export function sameSolarDateDto(
  a: SolarDateDto | null | undefined,
  b: SolarDateDto | null | undefined,
): boolean {
  if (!a || !b) {
    return false;
  }
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

/**
 * Formats a compact lunar label for month grid cells (`SCR-01` & `SCR-03`):
 * - `lunar === null` (boundary-disabled cell): `""`
 * - `lunar.day === 1`: `"1/MM"` (or `"1/MM N"` when `isLeapMonth === true`)
 * - other days: `String(lunar.day)`
 * Rejects `month = 13` or invalid month numbers.
 */
export function formatLunarCellLabel(lunar: LunarDateDto | null): string {
  if (lunar === null) {
    return "";
  }
  if (!Number.isInteger(lunar.month) || lunar.month < 1 || lunar.month > 12) {
    throw new RangeError("Tháng âm lịch không hợp lệ (chỉ chấp nhận 1..12 kèm isLeapMonth).");
  }
  if (lunar.day === 1) {
    const leapSuffix = lunar.isLeapMonth ? " N" : "";
    return `1/${pad2(lunar.month)}${leapSuffix}`;
  }
  return String(lunar.day);
}

const CELL_HOLIDAY_PRIORITY: Readonly<Record<HolidayBadgeVariant, number>> = Object.freeze({
  "official-day-off": 0,
  "public-holiday": 1,
  tradition: 2,
  commemoration: 3,
  "annotate-swap": 4,
  "monthly-observance": 5,
});

/**
 * Classifies holiday occurrences on a calendar cell for non-color-only rendering
 * (separating `isOfficialDayOff` vs `annotate-swap` vs other commemorations/traditions).
 */
export function getCellHolidayMarkerMeta(
  holidays: readonly HolidayOccurrenceDto[],
): CellHolidayMarkerMeta | null {
  if (holidays.length === 0) {
    return null;
  }

  let primary = holidays[0]!;
  let primaryMeta = getHolidayBadgeMeta(primary);
  let bestPriority = CELL_HOLIDAY_PRIORITY[primaryMeta.variant];

  let hasOfficialDayOff = false;
  let hasAnnotateSwap = false;
  const summaryParts: string[] = [];

  for (const occ of holidays) {
    const meta = getHolidayBadgeMeta(occ);
    if (meta.variant === "official-day-off") {
      hasOfficialDayOff = true;
    } else if (meta.variant === "annotate-swap") {
      hasAnnotateSwap = true;
    }

    const priority = CELL_HOLIDAY_PRIORITY[meta.variant];
    if (priority < bestPriority) {
      bestPriority = priority;
      primary = occ;
      primaryMeta = meta;
    }

    summaryParts.push(`${occ.title} (${meta.label})`);
  }

  const totalCount = holidays.length;
  const extraCount = totalCount - 1;
  const compactText = extraCount > 0 ? `${primary.title} (+${extraCount})` : primary.title;

  return {
    variant: primaryMeta.variant,
    primaryHoliday: primary,
    totalCount,
    extraCount,
    badgeLabel: primaryMeta.label,
    compactText,
    ariaSummary: summaryParts.join("; "),
    hasOfficialDayOff,
    hasAnnotateSwap,
  };
}

/**
 * Resolves the primary visual state for a `MonthCellDto` per `state-matrix.md`.
 */
export function resolveCalendarCellVisualState(
  cell: MonthCellDto,
  options: { readonly isToday?: boolean; readonly isSelected?: boolean } = {},
): CalendarCellVisualState {
  if (cell.isBoundaryDisabled || !cell.isInSupportedRange || cell.lunar === null) {
    return "boundary-disabled";
  }

  const isToday = Boolean(options.isToday ?? cell.isToday);
  const isSelected = Boolean(options.isSelected);

  if (isToday && isSelected) {
    return "today-selected";
  }
  if (isSelected) {
    return "selected";
  }
  if (isToday) {
    return "today";
  }
  if (!cell.isCurrentMonth) {
    return "outside-month";
  }
  if (cell.hasHoliday || cell.holidays.length > 0) {
    return "holiday";
  }
  return "default";
}

/**
 * Builds a complete, accessible Vietnamese `aria-label` for a calendar cell,
 * describing solar date, lunar date (including `"nhuận"`), today/selected/outside/boundary
 * status, and holiday titles/classifications without relying on color or hover.
 */
export function buildCalendarCellAriaLabel(
  cell: MonthCellDto,
  options: { readonly isToday?: boolean; readonly isSelected?: boolean } = {},
): string {
  const parts: string[] = [
    `${getWeekdayLabelVi(cell.weekday)}, ${formatSolarDateDdMmYyyy(cell.solar)}`,
  ];

  if (cell.isBoundaryDisabled || !cell.isInSupportedRange || cell.lunar === null) {
    parts.push("Ngoài phạm vi hỗ trợ");
    return parts.join(", ");
  }

  parts.push(`Âm lịch ${formatLunarSubtitleVi(cell.lunar)}`);

  if (!cell.isCurrentMonth) {
    parts.push("Ngày tháng liền kề");
  }

  const isToday = Boolean(options.isToday ?? cell.isToday);
  const isSelected = Boolean(options.isSelected);

  if (isToday) {
    parts.push("Hôm nay");
  }
  if (isSelected) {
    parts.push("Đang chọn");
  }

  const markerMeta = getCellHolidayMarkerMeta(cell.holidays);
  if (markerMeta) {
    parts.push(`Sự kiện: ${markerMeta.ariaSummary}`);
  }

  return parts.join(", ");
}
