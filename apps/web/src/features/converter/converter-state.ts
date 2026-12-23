import type {
  ApiErrorResponseDto,
  ApiResponseMetaDto,
  ApiSuccessResponseDto,
  LunarDateDto,
  LunarMonthOptionDto,
  LunarMonthsDto,
  LunarToSolarResultDto,
  SolarDateDto,
  SolarRangeDto,
  SolarToLunarResultDto,
} from "@/lib/calendar";
import { DEFAULT_SOLAR_YEAR_BOUNDS, getGregorianDaysInMonth } from "@/lib/date";

export type ConversionDirection = "solar-to-lunar" | "lunar-to-solar";

export type LeapChoice = "regular" | "leap" | null;

export type ConversionRequestState =
  "empty" | "loading" | "success" | "validation-error" | "api-error" | "out-of-range";

export type ConverterFieldName = "day" | "month" | "year" | "isLeapMonth";

export type ConverterFieldErrors = Partial<Record<ConverterFieldName, string>>;

export interface ConverterFormValues {
  readonly day: string;
  readonly month: string;
  readonly year: string;
  readonly leapChoice: LeapChoice;
}

export type ConverterResultData =
  | {
      readonly direction: "solar-to-lunar";
      readonly data: SolarToLunarResultDto;
      readonly meta?: ApiResponseMetaDto;
    }
  | {
      readonly direction: "lunar-to-solar";
      readonly data: LunarToSolarResultDto;
      readonly meta?: ApiResponseMetaDto;
    };

export type ConverterSubmitPayload =
  | {
      readonly direction: "solar-to-lunar";
      readonly solar: SolarDateDto;
    }
  | {
      readonly direction: "lunar-to-solar";
      readonly lunar: LunarDateDto;
    };

export interface ConverterWorkspaceState {
  readonly direction: ConversionDirection;
  readonly values: ConverterFormValues;
  readonly requestState: ConversionRequestState;
  readonly fieldErrors: ConverterFieldErrors;
  readonly formError: string | null;
  readonly result: ConverterResultData | null;
  readonly lastSubmittedPayload: ConverterSubmitPayload | null;
}

export type ConverterValidationResult<T> =
  | {
      readonly ok: true;
      readonly value: T;
    }
  | {
      readonly ok: false;
      readonly requestState: "validation-error" | "out-of-range";
      readonly fieldErrors: ConverterFieldErrors;
      readonly firstErrorField: ConverterFieldName;
    };

export interface ConverterMonthSelectOption {
  readonly value: string;
  readonly month: number;
  readonly label: string;
}

const STRICT_DIGITS_REGEX = /^\d+$/;
const STRICT_FOUR_DIGITS_REGEX = /^\d{4}$/;
const FIELD_FOCUS_ORDER: readonly ConverterFieldName[] = ["day", "month", "year", "isLeapMonth"];

export const CONVERTER_DIRECTION_OPTIONS = Object.freeze([
  { value: "solar-to-lunar" as const, label: "Dương → Âm" },
  { value: "lunar-to-solar" as const, label: "Âm → Dương" },
]);

export const BASE_MONTH_OPTIONS: readonly ConverterMonthSelectOption[] = Object.freeze(
  Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    return Object.freeze({
      value: String(month),
      month,
      label: `Tháng ${String(month).padStart(2, "0")}`,
    });
  }),
);

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function pad4(value: number): string {
  return String(value).padStart(4, "0");
}

function parseStrictNonNegativeInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!STRICT_DIGITS_REGEX.test(trimmed)) {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function getLunarYearBoundsFromSolarRange(
  supportedRange: SolarRangeDto = DEFAULT_SOLAR_YEAR_BOUNDS,
): { readonly minLunarYear: number; readonly maxLunarYear: number } {
  return {
    minLunarYear: supportedRange.minSolarYear - 1,
    maxLunarYear: supportedRange.maxSolarYear,
  };
}

export function getFirstErrorField(fieldErrors: ConverterFieldErrors): ConverterFieldName | null {
  for (const field of FIELD_FOCUS_ORDER) {
    const message = fieldErrors[field];
    if (typeof message === "string" && message.trim().length > 0) {
      return field;
    }
  }
  return null;
}

export function getLeapMonthInYear(
  months: readonly LunarMonthOptionDto[] | null | undefined,
): LunarMonthOptionDto | null {
  if (!months || months.length === 0) {
    return null;
  }
  return months.find((item) => item.isLeapMonth) ?? null;
}

export function hasLeapVariantForMonth(
  months: readonly LunarMonthOptionDto[] | null | undefined,
  month: number,
): boolean {
  if (!months || months.length === 0 || !Number.isInteger(month) || month < 1 || month > 12) {
    return false;
  }
  return months.some((item) => item.month === month && item.isLeapMonth);
}

export function getLunarMonthOption(
  months: readonly LunarMonthOptionDto[] | null | undefined,
  month: number,
  isLeapMonth: boolean,
): LunarMonthOptionDto | null {
  if (!months || months.length === 0 || !Number.isInteger(month) || month < 1 || month > 12) {
    return null;
  }
  return months.find((item) => item.month === month && item.isLeapMonth === isLeapMonth) ?? null;
}

export function getLeapMonthNoteVi(
  months: readonly LunarMonthOptionDto[] | null | undefined,
  lunarYear: number,
): string | null {
  if (!months || months.length === 0) {
    return null;
  }

  const leapMonth = getLeapMonthInYear(months);
  if (leapMonth) {
    return `Năm ${lunarYear} có tháng ${leapMonth.month} nhuận.`;
  }
  return `Năm âm lịch ${lunarYear} không có tháng nhuận.`;
}

export function buildLunarSelectOptions(
  months: readonly LunarMonthOptionDto[] | null | undefined,
): readonly ConverterMonthSelectOption[] {
  if (!months || months.length === 0) {
    return BASE_MONTH_OPTIONS;
  }

  return BASE_MONTH_OPTIONS.map((baseOption) => {
    const regular = getLunarMonthOption(months, baseOption.month, false);
    const leap = getLunarMonthOption(months, baseOption.month, true);
    const hints: string[] = [];
    if (regular) {
      hints.push(`${regular.daysInMonth} ngày`);
    }
    if (leap) {
      hints.push("có tháng nhuận");
    }
    return {
      ...baseOption,
      label: hints.length > 0 ? `${baseOption.label} (${hints.join(", ")})` : baseOption.label,
    };
  });
}

export function createInitialConverterState(
  direction: ConversionDirection = "solar-to-lunar",
  initialValues?: Partial<ConverterFormValues>,
): ConverterWorkspaceState {
  return {
    direction,
    values: {
      day: initialValues?.day ?? "",
      month: initialValues?.month ?? "",
      year: initialValues?.year ?? "",
      leapChoice: initialValues?.leapChoice ?? "regular",
    },
    requestState: "empty",
    fieldErrors: {},
    formError: null,
    result: null,
    lastSubmittedPayload: null,
  };
}

/**
 * Clears any displayed conversion result immediately when input changes,
 * preventing stale results from remaining visible alongside edited inputs.
 */
export function clearStaleResult(state: ConverterWorkspaceState): ConverterWorkspaceState {
  return {
    ...state,
    requestState: "empty",
    formError: null,
    result: null,
  };
}

export function resetConverterState(
  direction: ConversionDirection = "solar-to-lunar",
): ConverterWorkspaceState {
  return createInitialConverterState(direction);
}

/**
 * Strictly validates Gregorian solar date inputs without silent normalization
 * (e.g. rejects `2026-02-30`, `2026-02-29`, `1900-02-29`, `month = 13`, and out-of-range years).
 */
export function validateSolarInput(
  values: Pick<ConverterFormValues, "day" | "month" | "year">,
  supportedRange: SolarRangeDto = DEFAULT_SOLAR_YEAR_BOUNDS,
): ConverterValidationResult<SolarDateDto> {
  const fieldErrors: Partial<Record<ConverterFieldName, string>> = {};
  let hasOutOfRange = false;

  const trimmedDay = values.day.trim();
  const parsedDay = parseStrictNonNegativeInt(trimmedDay);
  if (trimmedDay.length === 0) {
    fieldErrors.day = "Vui lòng nhập ngày.";
  } else if (parsedDay === null || parsedDay < 1 || parsedDay > 31) {
    fieldErrors.day = "Ngày dương lịch phải là số nguyên từ 1 đến 31.";
  }

  const trimmedMonth = values.month.trim();
  const parsedMonth = parseStrictNonNegativeInt(trimmedMonth);
  if (trimmedMonth.length === 0) {
    fieldErrors.month = "Vui lòng chọn tháng.";
  } else if (parsedMonth === 13) {
    fieldErrors.month = "Tháng dương lịch chỉ từ 1 đến 12 (không có tháng 13).";
  } else if (parsedMonth === null || parsedMonth < 1 || parsedMonth > 12) {
    fieldErrors.month = "Tháng dương lịch phải từ 1 đến 12.";
  }

  const trimmedYear = values.year.trim();
  const parsedYear = STRICT_FOUR_DIGITS_REGEX.test(trimmedYear) ? Number(trimmedYear) : null;
  if (trimmedYear.length === 0) {
    fieldErrors.year = "Vui lòng nhập năm.";
  } else if (parsedYear === null || !Number.isSafeInteger(parsedYear)) {
    fieldErrors.year = "Vui lòng nhập năm gồm 4 chữ số.";
  }

  if (
    parsedDay !== null &&
    parsedDay >= 1 &&
    parsedDay <= 31 &&
    parsedMonth !== null &&
    parsedMonth >= 1 &&
    parsedMonth <= 12 &&
    parsedYear !== null
  ) {
    const maxDays = getGregorianDaysInMonth(parsedYear, parsedMonth);
    if (maxDays === null || parsedDay > maxDays) {
      fieldErrors.day = `Ngày ${parsedDay} không tồn tại trong tháng ${parsedMonth} năm ${parsedYear}.`;
    }
  }

  if (
    !fieldErrors.year &&
    parsedYear !== null &&
    (parsedYear < supportedRange.minSolarYear || parsedYear > supportedRange.maxSolarYear)
  ) {
    hasOutOfRange = true;
    fieldErrors.year = `Ngày nằm ngoài phạm vi năm hỗ trợ (${supportedRange.minSolarYear}–${supportedRange.maxSolarYear}).`;
  }

  const firstErrorField = getFirstErrorField(fieldErrors);
  if (firstErrorField !== null) {
    return {
      ok: false,
      requestState:
        hasOutOfRange && firstErrorField === "year" ? "out-of-range" : "validation-error",
      fieldErrors,
      firstErrorField,
    };
  }

  return {
    ok: true,
    value: {
      year: parsedYear!,
      month: parsedMonth!,
      day: parsedDay!,
    },
  };
}

/**
 * Strictly validates Vietnamese lunar date inputs using actual `LunarMonthOptionDto[]`
 * metadata when available:
 * - Forbids `month = 13`
 * - Rejects `day = 31` or `day = 30` in 29-day months
 * - Rejects `isLeapMonth = true` when the lunar year/month has no leap month
 * - Enforces explicit `leapChoice` selection (`null` requires re-confirmation)
 */
export function validateLunarInput(
  values: ConverterFormValues,
  lunarMonths: readonly LunarMonthOptionDto[] | null | undefined,
  supportedRange: SolarRangeDto = DEFAULT_SOLAR_YEAR_BOUNDS,
): ConverterValidationResult<LunarDateDto> {
  const fieldErrors: Partial<Record<ConverterFieldName, string>> = {};
  let hasOutOfRange = false;

  const trimmedDay = values.day.trim();
  const parsedDay = parseStrictNonNegativeInt(trimmedDay);
  if (trimmedDay.length === 0) {
    fieldErrors.day = "Vui lòng nhập ngày.";
  } else if (parsedDay === null || parsedDay < 1 || parsedDay > 30) {
    fieldErrors.day = "Ngày âm lịch phải là số nguyên từ 1 đến 30.";
  }

  const trimmedMonth = values.month.trim();
  const parsedMonth = parseStrictNonNegativeInt(trimmedMonth);
  if (trimmedMonth.length === 0) {
    fieldErrors.month = "Vui lòng chọn tháng.";
  } else if (parsedMonth === 13) {
    fieldErrors.month =
      "Không dùng tháng 13 cho tháng nhuận âm lịch; vui lòng dùng tháng 1–12 kèm Loại tháng.";
  } else if (parsedMonth === null || parsedMonth < 1 || parsedMonth > 12) {
    fieldErrors.month = "Tháng âm lịch phải từ 1 đến 12.";
  }

  const { minLunarYear, maxLunarYear } = getLunarYearBoundsFromSolarRange(supportedRange);
  const trimmedYear = values.year.trim();
  const parsedYear = STRICT_FOUR_DIGITS_REGEX.test(trimmedYear) ? Number(trimmedYear) : null;
  if (trimmedYear.length === 0) {
    fieldErrors.year = "Vui lòng nhập năm.";
  } else if (parsedYear === null || !Number.isSafeInteger(parsedYear)) {
    fieldErrors.year = "Vui lòng nhập năm gồm 4 chữ số.";
  } else if (parsedYear < minLunarYear || parsedYear > maxLunarYear) {
    hasOutOfRange = true;
    fieldErrors.year = `Năm âm lịch hỗ trợ từ ${minLunarYear} đến ${maxLunarYear} (dương lịch ${supportedRange.minSolarYear}–${supportedRange.maxSolarYear}).`;
  }

  if (values.leapChoice === null) {
    fieldErrors.isLeapMonth = "Vui lòng chọn lại loại tháng (Tháng thường hoặc Tháng nhuận).";
  }

  const matchingYearMonths =
    lunarMonths &&
    lunarMonths.length > 0 &&
    parsedYear !== null &&
    lunarMonths[0]?.lunarYear === parsedYear
      ? lunarMonths
      : null;

  const isLeapMonth = values.leapChoice === "leap";

  if (
    matchingYearMonths &&
    parsedYear !== null &&
    parsedMonth !== null &&
    parsedMonth >= 1 &&
    parsedMonth <= 12 &&
    values.leapChoice !== null
  ) {
    if (isLeapMonth && !hasLeapVariantForMonth(matchingYearMonths, parsedMonth)) {
      fieldErrors.isLeapMonth = `Năm âm lịch ${parsedYear} không có tháng ${parsedMonth} nhuận.`;
    } else {
      const targetOption = getLunarMonthOption(matchingYearMonths, parsedMonth, isLeapMonth);
      if (targetOption) {
        if (targetOption.rangeCoverage === "out-of-range") {
          hasOutOfRange = true;
          fieldErrors.year = `Tháng âm lịch đã chọn nằm ngoài phạm vi năm dương lịch hỗ trợ (${supportedRange.minSolarYear}–${supportedRange.maxSolarYear}).`;
        } else if (parsedDay !== null && parsedDay >= 1 && parsedDay <= 30) {
          if (parsedDay > targetOption.daysInMonth) {
            fieldErrors.day = `${targetOption.label} năm âm lịch ${parsedYear} chỉ có ${targetOption.daysInMonth} ngày, không tồn tại ngày ${parsedDay}.`;
          }
        }
      }
    }
  }

  const firstErrorField = getFirstErrorField(fieldErrors);
  if (firstErrorField !== null) {
    return {
      ok: false,
      requestState:
        hasOutOfRange && firstErrorField === "year" ? "out-of-range" : "validation-error",
      fieldErrors,
      firstErrorField,
    };
  }

  return {
    ok: true,
    value: {
      year: parsedYear!,
      month: parsedMonth!,
      day: parsedDay!,
      isLeapMonth,
    },
  };
}

/**
 * Updates a single input field, clears stale conversion results immediately,
 * clears the edited field's error, and preserves non-silent leap month rules
 * when changing month or year in `lunar-to-solar` mode.
 */
export function applyInputFieldChange(
  state: ConverterWorkspaceState,
  field: ConverterFieldName,
  rawValue: string | LeapChoice,
  lunarMonthsForTargetYear?: readonly LunarMonthOptionDto[] | null,
): ConverterWorkspaceState {
  const nextValues: ConverterFormValues =
    field === "isLeapMonth"
      ? {
          ...state.values,
          leapChoice: rawValue === "leap" ? "leap" : rawValue === "regular" ? "regular" : null,
        }
      : {
          ...state.values,
          [field]: typeof rawValue === "string" ? rawValue : "",
        };

  const nextFieldErrors: Partial<Record<ConverterFieldName, string>> = {
    ...state.fieldErrors,
  };
  delete nextFieldErrors[field];

  if (
    state.direction === "lunar-to-solar" &&
    (field === "year" || field === "month") &&
    nextValues.leapChoice === "leap"
  ) {
    const parsedYear = STRICT_FOUR_DIGITS_REGEX.test(nextValues.year.trim())
      ? Number(nextValues.year.trim())
      : null;
    const parsedMonth = parseStrictNonNegativeInt(nextValues.month);

    if (
      lunarMonthsForTargetYear &&
      lunarMonthsForTargetYear.length > 0 &&
      parsedYear !== null &&
      lunarMonthsForTargetYear[0]?.lunarYear === parsedYear
    ) {
      const monthHasLeap =
        parsedMonth !== null &&
        parsedMonth >= 1 &&
        parsedMonth <= 12 &&
        hasLeapVariantForMonth(lunarMonthsForTargetYear, parsedMonth);

      if (!monthHasLeap) {
        const monthNote =
          parsedMonth !== null && parsedMonth >= 1 && parsedMonth <= 12
            ? `Năm âm lịch ${parsedYear} không có tháng ${parsedMonth} nhuận.`
            : `Năm âm lịch ${parsedYear} không khớp tháng nhuận đã chọn.`;

        return {
          ...clearStaleResult(state),
          values: {
            ...nextValues,
            leapChoice: null,
          },
          fieldErrors: {
            ...nextFieldErrors,
            isLeapMonth: `${monthNote} Vui lòng chọn lại Tháng thường hoặc đổi tháng/năm khác.`,
          },
        };
      }
    }
  }

  return {
    ...clearStaleResult(state),
    values: nextValues,
    fieldErrors: nextFieldErrors,
  };
}

/**
 * Reconciles `leapChoice === "leap"` once fresh `LunarMonthOptionDto[]` arrive
 * for the currently entered `lunarYear`. Never silently flips `"leap"` to `"regular"`.
 */
export function reconcileLoadedLunarMonths(
  state: ConverterWorkspaceState,
  loadedLunarYear: number,
  months: readonly LunarMonthOptionDto[],
): ConverterWorkspaceState {
  if (state.direction !== "lunar-to-solar" || state.values.leapChoice !== "leap") {
    return state;
  }

  const currentYear = STRICT_FOUR_DIGITS_REGEX.test(state.values.year.trim())
    ? Number(state.values.year.trim())
    : null;
  if (currentYear !== loadedLunarYear) {
    return state;
  }

  const currentMonth = parseStrictNonNegativeInt(state.values.month);
  if (
    currentMonth !== null &&
    currentMonth >= 1 &&
    currentMonth <= 12 &&
    hasLeapVariantForMonth(months, currentMonth)
  ) {
    return state;
  }

  const message =
    currentMonth !== null && currentMonth >= 1 && currentMonth <= 12
      ? `Năm âm lịch ${loadedLunarYear} không có tháng ${currentMonth} nhuận. Vui lòng chọn lại Tháng thường hoặc đổi tháng/năm khác.`
      : `Vui lòng kiểm tra lại lựa chọn Tháng nhuận cho năm âm lịch ${loadedLunarYear}.`;

  return {
    ...clearStaleResult(state),
    values: {
      ...state.values,
      leapChoice: null,
    },
    fieldErrors: {
      ...state.fieldErrors,
      isLeapMonth: message,
    },
  };
}

export function applyDirectionChange(
  state: ConverterWorkspaceState,
  nextDirection: ConversionDirection,
): ConverterWorkspaceState {
  if (state.direction === nextDirection) {
    return state;
  }

  return {
    direction: nextDirection,
    values: {
      ...state.values,
      leapChoice:
        nextDirection === "lunar-to-solar" && state.values.leapChoice === null
          ? "regular"
          : state.values.leapChoice,
    },
    requestState: "empty",
    fieldErrors: {},
    formError: null,
    result: null,
    lastSubmittedPayload: null,
  };
}

export function mapApiErrorToConverterState(
  state: ConverterWorkspaceState,
  status: number,
  errorPayload: ApiErrorResponseDto["error"] | null,
): ConverterWorkspaceState {
  if (status === 422 && errorPayload) {
    const mappedFields: Partial<Record<ConverterFieldName, string>> = {};
    if (errorPayload.fields) {
      for (const [key, value] of Object.entries(errorPayload.fields)) {
        if (typeof value !== "string" || value.trim().length === 0) {
          continue;
        }
        if (key === "day" || key === "month" || key === "year" || key === "isLeapMonth") {
          mappedFields[key] = value;
        } else if (key === "date") {
          mappedFields[errorPayload.code === "OUT_OF_SUPPORTED_RANGE" ? "year" : "day"] = value;
        }
      }
    }

    if (getFirstErrorField(mappedFields) === null) {
      if (errorPayload.code === "OUT_OF_SUPPORTED_RANGE") {
        mappedFields.year = errorPayload.message;
      } else if (errorPayload.code === "INVALID_LEAP_MONTH") {
        mappedFields.isLeapMonth = errorPayload.message;
      } else {
        mappedFields.day = errorPayload.message;
      }
    }

    return {
      ...state,
      requestState:
        errorPayload.code === "OUT_OF_SUPPORTED_RANGE" ? "out-of-range" : "validation-error",
      fieldErrors: mappedFields,
      formError: errorPayload.message,
      result: null,
    };
  }

  if (status === 429) {
    return {
      ...state,
      requestState: "api-error",
      formError: "Bạn đã thao tác quá nhanh. Vui lòng chờ giây lát rồi thử lại.",
      result: null,
    };
  }

  return {
    ...state,
    requestState: "api-error",
    formError:
      errorPayload?.message && status >= 500
        ? "Chưa thể đổi ngày lúc này. Vui lòng thử lại."
        : (errorPayload?.message ?? "Chưa thể đổi ngày lúc này. Vui lòng thử lại."),
    result: null,
  };
}

export function buildConverterApiPath(payload: ConverterSubmitPayload): string {
  if (payload.direction === "solar-to-lunar") {
    const isoDate = `${pad4(payload.solar.year)}-${pad2(payload.solar.month)}-${pad2(payload.solar.day)}`;
    return `/api/v1/calendar/convert/solar-to-lunar?date=${encodeURIComponent(isoDate)}`;
  }

  const params = new URLSearchParams({
    year: String(payload.lunar.year),
    month: String(payload.lunar.month),
    day: String(payload.lunar.day),
    isLeapMonth: payload.lunar.isLeapMonth ? "1" : "0",
  });
  return `/api/v1/calendar/convert/lunar-to-solar?${params.toString()}`;
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface ConverterAsyncOutcome {
  readonly kind: "applied" | "stale-ignored";
  readonly status?: number;
  readonly result?: ConverterResultData;
  readonly errorStatus?: number;
  readonly errorPayload?: ApiErrorResponseDto["error"] | null;
}

/**
 * Race-safe request coordinator encapsulating `AbortController` + monotonic
 * `requestId` guards for both `/api/v1/calendar/convert/*` and
 * `/api/v1/calendar/lunar-months/[lunarYear]`.
 */
export interface ConverterRequestCoordinator {
  submitConvert(
    payload: ConverterSubmitPayload,
    fetchImpl?: FetchLike,
  ): Promise<ConverterAsyncOutcome>;
  fetchLunarMonths(
    lunarYear: number,
    fetchImpl?: FetchLike,
  ): Promise<
    | { readonly kind: "applied"; readonly data: LunarMonthsDto }
    | { readonly kind: "error"; readonly message: string }
    | { readonly kind: "stale-ignored" }
  >;
  abortAll(): void;
  getActiveConvertRequestId(): number;
  getActiveMonthsRequestId(): number;
}

export function createConverterRequestCoordinator(): ConverterRequestCoordinator {
  let convertSeq = 0;
  let convertAbort: AbortController | null = null;
  let monthsSeq = 0;
  let monthsAbort: AbortController | null = null;

  return {
    getActiveConvertRequestId(): number {
      return convertSeq;
    },

    getActiveMonthsRequestId(): number {
      return monthsSeq;
    },

    abortAll(): void {
      convertSeq += 1;
      monthsSeq += 1;
      convertAbort?.abort();
      convertAbort = null;
      monthsAbort?.abort();
      monthsAbort = null;
    },

    async submitConvert(
      payload: ConverterSubmitPayload,
      fetchImpl: FetchLike = fetch,
    ): Promise<ConverterAsyncOutcome> {
      const requestId = ++convertSeq;
      convertAbort?.abort();
      const controller = new AbortController();
      convertAbort = controller;

      try {
        const response = await fetchImpl(buildConverterApiPath(payload), {
          method: "GET",
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });

        let body: unknown = null;
        try {
          body = await response.json();
        } catch {
          body = null;
        }

        if (controller.signal.aborted || requestId !== convertSeq) {
          return { kind: "stale-ignored" };
        }

        if (!response.ok) {
          const errObj =
            body && typeof body === "object" && "error" in body
              ? (body as ApiErrorResponseDto).error
              : null;
          return {
            kind: "applied",
            errorStatus: response.status,
            errorPayload: errObj,
          };
        }

        if (payload.direction === "solar-to-lunar") {
          const success = body as ApiSuccessResponseDto<SolarToLunarResultDto> | null;
          if (!success?.data?.lunar || !success.data.solar) {
            return {
              kind: "applied",
              errorStatus: 500,
              errorPayload: null,
            };
          }
          return {
            kind: "applied",
            status: response.status,
            result: {
              direction: "solar-to-lunar",
              data: success.data,
              meta: success.meta,
            },
          };
        }

        const success = body as ApiSuccessResponseDto<LunarToSolarResultDto> | null;
        if (!success?.data?.solar || !success.data.lunar) {
          return {
            kind: "applied",
            errorStatus: 500,
            errorPayload: null,
          };
        }
        return {
          kind: "applied",
          status: response.status,
          result: {
            direction: "lunar-to-solar",
            data: success.data,
            meta: success.meta,
          },
        };
      } catch (err) {
        if (
          controller.signal.aborted ||
          requestId !== convertSeq ||
          (err instanceof DOMException && err.name === "AbortError")
        ) {
          return { kind: "stale-ignored" };
        }

        return {
          kind: "applied",
          errorStatus: 503,
          errorPayload: null,
        };
      }
    },

    async fetchLunarMonths(
      lunarYear: number,
      fetchImpl: FetchLike = fetch,
    ): Promise<
      | { readonly kind: "applied"; readonly data: LunarMonthsDto }
      | { readonly kind: "error"; readonly message: string }
      | { readonly kind: "stale-ignored" }
    > {
      const requestId = ++monthsSeq;
      monthsAbort?.abort();
      const controller = new AbortController();
      monthsAbort = controller;

      try {
        const response = await fetchImpl(`/api/v1/calendar/lunar-months/${lunarYear}`, {
          method: "GET",
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });

        let body: unknown = null;
        try {
          body = await response.json();
        } catch {
          body = null;
        }

        if (controller.signal.aborted || requestId !== monthsSeq) {
          return { kind: "stale-ignored" };
        }

        const parsed = body as ApiSuccessResponseDto<LunarMonthsDto> | ApiErrorResponseDto | null;
        if (!response.ok || !parsed || !("data" in parsed) || !Array.isArray(parsed.data?.months)) {
          const message =
            parsed && "error" in parsed && parsed.error?.message
              ? parsed.error.message
              : "Chưa tải được danh sách tháng âm lịch cho năm đã nhập.";
          return { kind: "error", message };
        }

        return { kind: "applied", data: parsed.data };
      } catch (err) {
        if (
          controller.signal.aborted ||
          requestId !== monthsSeq ||
          (err instanceof DOMException && err.name === "AbortError")
        ) {
          return { kind: "stale-ignored" };
        }
        return {
          kind: "error",
          message: "Chưa tải được danh sách tháng âm lịch cho năm đã nhập.",
        };
      }
    },
  };
}
