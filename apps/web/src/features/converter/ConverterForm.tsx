"use client";

import { AlertTriangle, ArrowLeftRight, Calendar, Loader2, RotateCcw } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { FormField, SegmentedToggle } from "@/components/form";
import type { LunarMonthOptionDto, LunarMonthsDto, SolarRangeDto } from "@/lib/calendar";
import { DEFAULT_SOLAR_YEAR_BOUNDS } from "@/lib/date";
import {
  applyDirectionChange,
  applyInputFieldChange,
  buildLunarSelectOptions,
  CONVERTER_DIRECTION_OPTIONS,
  createConverterRequestCoordinator,
  createInitialConverterState,
  getFirstErrorField,
  getLeapMonthNoteVi,
  getLunarYearBoundsFromSolarRange,
  hasLeapVariantForMonth,
  mapApiErrorToConverterState,
  reconcileLoadedLunarMonths,
  resetConverterState,
  validateLunarInput,
  validateSolarInput,
  type ConversionDirection,
  type ConverterFieldName,
  type ConverterFormValues,
  type ConverterSubmitPayload,
  type ConverterWorkspaceState,
} from "./converter-state";

export interface ConverterFormProps {
  readonly supportedRange?: SolarRangeDto;
  readonly initialDirection?: ConversionDirection;
  readonly initialValues?: Partial<ConverterFormValues>;
  readonly initialLunarMonths?: LunarMonthsDto | null;
  readonly headingLevel?: 1 | 2;
  readonly showMotif?: boolean;
  readonly className?: string;
  readonly onStateChange?: (state: ConverterWorkspaceState) => void;
  readonly renderResult?: (
    state: ConverterWorkspaceState,
    actions: { readonly retry: () => void; readonly adjustDate: () => void },
  ) => ReactNode;
}

const FOUR_DIGITS_REGEX = /^\d{4}$/;

/**
 * Interactive two-way converter form (`SCR-05` Đổi ngày âm dương):
 * - Directions: `Dương → Âm` (`solar-to-lunar`) & `Âm → Dương` (`lunar-to-solar`).
 * - Dynamically fetches `/api/v1/calendar/lunar-months/[lunarYear]` when converting
 *   from lunar to solar, exposing explicit `Tháng thường` / `Tháng nhuận` (`isLeapMonth`).
 * - Clears stale conversion results immediately on any input or direction edit.
 * - Guards against async race conditions via `AbortController` + monotonic `requestId`.
 * - Never disables the submit button for validation errors and focuses the first invalid field.
 */
export function ConverterForm({
  supportedRange = DEFAULT_SOLAR_YEAR_BOUNDS,
  initialDirection = "solar-to-lunar",
  initialValues,
  initialLunarMonths,
  headingLevel = 1,
  showMotif = true,
  className,
  onStateChange,
  renderResult,
}: ConverterFormProps) {
  const [state, setState] = useState<ConverterWorkspaceState>(() =>
    createInitialConverterState(initialDirection, initialValues),
  );
  const [lunarMonthsByYear, setLunarMonthsByYear] = useState<
    Readonly<Record<number, readonly LunarMonthOptionDto[]>>
  >(() =>
    initialLunarMonths ? { [initialLunarMonths.lunarYear]: initialLunarMonths.months } : {},
  );
  const [loadingLunarYear, setLoadingLunarYear] = useState<number | null>(null);
  const [lunarMonthsError, setLunarMonthsError] = useState<string | null>(null);

  const coordinatorRef = useRef(createConverterRequestCoordinator());
  const monthsCacheRef = useRef<Map<number, readonly LunarMonthOptionDto[]>>(
    new Map(initialLunarMonths ? [[initialLunarMonths.lunarYear, initialLunarMonths.months]] : []),
  );
  const pendingFocusFieldRef = useRef<ConverterFieldName | null>(null);

  const dayInputRef = useRef<HTMLInputElement | null>(null);
  const monthSelectRef = useRef<HTMLSelectElement | null>(null);
  const yearInputRef = useRef<HTMLInputElement | null>(null);
  const regularRadioRef = useRef<HTMLInputElement | null>(null);

  const baseId = useId();
  const panelId = `${baseId}-panel`;
  const dayId = `${baseId}-day`;
  const monthId = `${baseId}-month`;
  const yearId = `${baseId}-year`;
  const leapGroupName = `${baseId}-leap-type`;
  const leapErrorId = `${baseId}-leap-error`;
  const leapHintId = `${baseId}-leap-hint`;

  useEffect(() => {
    onStateChange?.(state);
  }, [onStateChange, state]);

  useEffect(() => {
    const coordinator = coordinatorRef.current;
    return () => {
      coordinator.abortAll();
    };
  }, []);

  const focusField = useCallback((field: ConverterFieldName | null) => {
    if (!field) {
      return;
    }
    const focusTarget = () => {
      switch (field) {
        case "day":
          dayInputRef.current?.focus();
          break;
        case "month":
          monthSelectRef.current?.focus();
          break;
        case "year":
          yearInputRef.current?.focus();
          break;
        case "isLeapMonth":
          regularRadioRef.current?.focus();
          break;
      }
    };

    if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(focusTarget);
    } else {
      focusTarget();
    }
  }, []);

  const { minLunarYear, maxLunarYear } = useMemo(
    () => getLunarYearBoundsFromSolarRange(supportedRange),
    [supportedRange],
  );

  const trimmedYear = state.values.year.trim();
  const parsedFourDigitYear = FOUR_DIGITS_REGEX.test(trimmedYear) ? Number(trimmedYear) : null;
  const activeLunarMonths =
    parsedFourDigitYear !== null ? (lunarMonthsByYear[parsedFourDigitYear] ?? null) : null;

  useEffect(() => {
    if (state.direction !== "lunar-to-solar") {
      setLoadingLunarYear(null);
      setLunarMonthsError(null);
      return;
    }

    if (
      parsedFourDigitYear === null ||
      parsedFourDigitYear < minLunarYear ||
      parsedFourDigitYear > maxLunarYear
    ) {
      setLoadingLunarYear(null);
      setLunarMonthsError(null);
      return;
    }

    const cached = monthsCacheRef.current.get(parsedFourDigitYear);
    if (cached) {
      setLoadingLunarYear(null);
      setLunarMonthsError(null);
      setLunarMonthsByYear((prev) =>
        prev[parsedFourDigitYear] ? prev : { ...prev, [parsedFourDigitYear]: cached },
      );
      setState((prev) => reconcileLoadedLunarMonths(prev, parsedFourDigitYear, cached));
      return;
    }

    let cancelled = false;
    setLoadingLunarYear(parsedFourDigitYear);
    setLunarMonthsError(null);

    void coordinatorRef.current.fetchLunarMonths(parsedFourDigitYear).then((outcome) => {
      if (cancelled || outcome.kind === "stale-ignored") {
        return;
      }

      setLoadingLunarYear(null);

      if (outcome.kind === "error") {
        setLunarMonthsError(outcome.message);
        return;
      }

      monthsCacheRef.current.set(outcome.data.lunarYear, outcome.data.months);
      setLunarMonthsByYear((prev) => ({
        ...prev,
        [outcome.data.lunarYear]: outcome.data.months,
      }));
      setLunarMonthsError(null);
      setState((prev) =>
        reconcileLoadedLunarMonths(prev, outcome.data.lunarYear, outcome.data.months),
      );
    });

    return () => {
      cancelled = true;
    };
  }, [maxLunarYear, minLunarYear, parsedFourDigitYear, state.direction]);

  const executeConversion = useCallback(async (payload: ConverterSubmitPayload) => {
    pendingFocusFieldRef.current = null;
    setState((prev) => ({
      ...prev,
      requestState: "loading",
      fieldErrors: {},
      formError: null,
      result: null,
      lastSubmittedPayload: payload,
    }));

    const outcome = await coordinatorRef.current.submitConvert(payload);
    if (outcome.kind === "stale-ignored") {
      return;
    }

    if (outcome.result) {
      pendingFocusFieldRef.current = null;
      setState((prev) => ({
        ...prev,
        requestState: "success",
        fieldErrors: {},
        formError: null,
        result: outcome.result ?? null,
      }));
      return;
    }

    setState((prev) => {
      const nextState = mapApiErrorToConverterState(
        prev,
        outcome.errorStatus ?? 500,
        outcome.errorPayload ?? null,
      );
      pendingFocusFieldRef.current = getFirstErrorField(nextState.fieldErrors);
      return nextState;
    });
  }, []);

  useEffect(() => {
    const targetField = pendingFocusFieldRef.current;
    if (
      targetField !== null &&
      (state.requestState === "validation-error" || state.requestState === "out-of-range")
    ) {
      pendingFocusFieldRef.current = null;
      focusField(targetField);
    }
  }, [focusField, state.fieldErrors, state.requestState]);

  const handleFieldChange = (field: ConverterFieldName, nextValue: string | "regular" | "leap") => {
    pendingFocusFieldRef.current = null;
    setState((prev) => {
      const nextYearTrimmed =
        field === "year" && typeof nextValue === "string"
          ? nextValue.trim()
          : prev.values.year.trim();
      const targetYear = FOUR_DIGITS_REGEX.test(nextYearTrimmed) ? Number(nextYearTrimmed) : null;
      const targetMonths =
        targetYear !== null
          ? (monthsCacheRef.current.get(targetYear) ?? lunarMonthsByYear[targetYear] ?? null)
          : null;
      return applyInputFieldChange(prev, field, nextValue, targetMonths);
    });
  };

  const handleDirectionChange = (nextDirection: ConversionDirection) => {
    coordinatorRef.current.abortAll();
    pendingFocusFieldRef.current = null;
    setLunarMonthsError(null);
    setState((prev) => applyDirectionChange(prev, nextDirection));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (state.direction === "solar-to-lunar") {
      const validation = validateSolarInput(state.values, supportedRange);
      if (!validation.ok) {
        pendingFocusFieldRef.current = validation.firstErrorField;
        setState((prev) => ({
          ...prev,
          requestState: validation.requestState,
          fieldErrors: validation.fieldErrors,
          formError: null,
          result: null,
        }));
        return;
      }

      void executeConversion({
        direction: "solar-to-lunar",
        solar: validation.value,
      });
      return;
    }

    const validation = validateLunarInput(state.values, activeLunarMonths, supportedRange);
    if (!validation.ok) {
      pendingFocusFieldRef.current = validation.firstErrorField;
      setState((prev) => ({
        ...prev,
        requestState: validation.requestState,
        fieldErrors: validation.fieldErrors,
        formError: null,
        result: null,
      }));
      return;
    }

    void executeConversion({
      direction: "lunar-to-solar",
      lunar: validation.value,
    });
  };

  const handleReset = () => {
    coordinatorRef.current.abortAll();
    pendingFocusFieldRef.current = null;
    setLunarMonthsError(null);
    setLoadingLunarYear(null);
    setState((prev) => resetConverterState(prev.direction));
    focusField("day");
  };

  const handleRetry = useCallback(() => {
    if (state.lastSubmittedPayload) {
      void executeConversion(state.lastSubmittedPayload);
    }
  }, [executeConversion, state.lastSubmittedPayload]);

  const handleAdjustDate = useCallback(() => {
    focusField(state.requestState === "out-of-range" ? "year" : "day");
  }, [focusField, state.requestState]);

  const monthSelectOptions = useMemo(
    () =>
      state.direction === "lunar-to-solar"
        ? buildLunarSelectOptions(activeLunarMonths)
        : buildLunarSelectOptions(null),
    [activeLunarMonths, state.direction],
  );

  const selectedMonthNum = Number(state.values.month);
  const hasSelectedValidMonth =
    Number.isInteger(selectedMonthNum) && selectedMonthNum >= 1 && selectedMonthNum <= 12;

  const isLeapOptionDisabled = useMemo(() => {
    if (state.direction !== "lunar-to-solar" || !activeLunarMonths) {
      return false;
    }
    if (hasSelectedValidMonth) {
      return !hasLeapVariantForMonth(activeLunarMonths, selectedMonthNum);
    }
    return !activeLunarMonths.some((m) => m.isLeapMonth);
  }, [activeLunarMonths, hasSelectedValidMonth, selectedMonthNum, state.direction]);

  const leapMonthNote = useMemo(() => {
    if (state.direction !== "lunar-to-solar" || parsedFourDigitYear === null) {
      return null;
    }
    if (loadingLunarYear === parsedFourDigitYear) {
      return `Đang kiểm tra tháng nhuận năm âm lịch ${parsedFourDigitYear}...`;
    }
    if (activeLunarMonths) {
      const yearNote = getLeapMonthNoteVi(activeLunarMonths, parsedFourDigitYear);
      if (hasSelectedValidMonth && isLeapOptionDisabled && yearNote) {
        return `${yearNote} Tháng ${selectedMonthNum} không có tháng nhuận.`;
      }
      return yearNote;
    }
    return lunarMonthsError;
  }, [
    activeLunarMonths,
    hasSelectedValidMonth,
    isLeapOptionDisabled,
    loadingLunarYear,
    lunarMonthsError,
    parsedFourDigitYear,
    selectedMonthNum,
    state.direction,
  ]);

  const isSubmitting = state.requestState === "loading";
  const HeadingTag = headingLevel === 1 ? "h1" : "h2";
  const yearHint =
    state.direction === "solar-to-lunar"
      ? `Phạm vi dương lịch hỗ trợ: ${supportedRange.minSolarYear}–${supportedRange.maxSolarYear}`
      : `Phạm vi năm âm lịch: ${minLunarYear}–${maxLunarYear}`;

  const classes = ["lv-converter", className ?? ""].filter(Boolean).join(" ");

  return (
    <div className={classes} data-lv-screen="SCR-05" data-lv-converter-state={state.requestState}>
      <section className="lv-converter__card" aria-labelledby={`${baseId}-heading`}>
        {showMotif ? (
          <svg
            className="lv-motif lv-converter__motif"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 80 80"
            width={80}
            height={80}
            fill="none"
            aria-hidden="true"
            focusable="false"
          >
            <circle cx="58" cy="22" r="18" stroke="currentColor" strokeWidth="1" />
            <circle
              cx="58"
              cy="22"
              r="12"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <path d="M18 22C30 14 44 30 58 22" stroke="currentColor" strokeWidth="1" />
            <path d="M36 44C46 38 56 50 68 44" stroke="currentColor" strokeWidth="1" />
          </svg>
        ) : null}
        <header className="lv-converter__header">
          <HeadingTag id={`${baseId}-heading`} className="lv-converter__heading">
            <Calendar size={22} strokeWidth={2} aria-hidden="true" className="lv-converter__icon" />
            <span>Đổi ngày âm dương</span>
          </HeadingTag>
        </header>

        <SegmentedToggle
          options={CONVERTER_DIRECTION_OPTIONS}
          value={state.direction}
          onChange={handleDirectionChange}
          ariaLabel="Chiều chuyển đổi lịch"
          controlsId={panelId}
          idPrefix={`${baseId}-dir`}
          className="lv-converter__toggle"
        />

        <div
          id={panelId}
          role="tabpanel"
          aria-labelledby={`${baseId}-dir-tab-${state.direction}`}
          className="lv-converter__panel"
        >
          <form onSubmit={handleSubmit} noValidate className="lv-converter__form">
            <div className="lv-converter__fields">
              <FormField
                id={dayId}
                label="Ngày"
                required
                error={state.fieldErrors.day}
                className="lv-converter__field"
              >
                {(ariaProps) => (
                  <input
                    {...ariaProps}
                    ref={dayInputRef}
                    name="day"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={2}
                    autoComplete="off"
                    placeholder={state.direction === "solar-to-lunar" ? "1–31" : "1–30"}
                    value={state.values.day}
                    onChange={(event) => handleFieldChange("day", event.target.value)}
                    className="lv-form-input lv-tabular"
                  />
                )}
              </FormField>

              <FormField
                id={monthId}
                label="Tháng"
                required
                error={state.fieldErrors.month}
                className="lv-converter__field"
              >
                {(ariaProps) => (
                  <select
                    {...ariaProps}
                    ref={monthSelectRef}
                    name="month"
                    value={state.values.month}
                    onChange={(event) => handleFieldChange("month", event.target.value)}
                    className="lv-form-select"
                  >
                    <option value="">Chọn tháng</option>
                    {monthSelectOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>

              <FormField
                id={yearId}
                label="Năm"
                required
                error={state.fieldErrors.year}
                hint={yearHint}
                className="lv-converter__field"
              >
                {(ariaProps) => (
                  <input
                    {...ariaProps}
                    ref={yearInputRef}
                    name="year"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={4}
                    autoComplete="off"
                    placeholder="YYYY"
                    value={state.values.year}
                    onChange={(event) => handleFieldChange("year", event.target.value)}
                    className="lv-form-input lv-tabular"
                  />
                )}
              </FormField>
            </div>

            {state.direction === "lunar-to-solar" ? (
              <fieldset
                className={`lv-converter__leap-fieldset${
                  state.fieldErrors.isLeapMonth ? " lv-converter__leap-fieldset--error" : ""
                }`}
                aria-describedby={
                  [
                    leapMonthNote ? leapHintId : null,
                    state.fieldErrors.isLeapMonth ? leapErrorId : null,
                  ]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
              >
                <legend className="lv-form-field__label">
                  <span>Loại tháng</span>
                  <span className="lv-form-field__required" aria-hidden="true">
                    *
                  </span>
                  <span className="lv-sr-only"> (bắt buộc)</span>
                </legend>

                <div className="lv-converter__leap-options">
                  <label className="lv-form-radio">
                    <input
                      ref={regularRadioRef}
                      type="radio"
                      name={leapGroupName}
                      value="regular"
                      checked={state.values.leapChoice === "regular"}
                      onChange={() => handleFieldChange("isLeapMonth", "regular")}
                      aria-invalid={state.fieldErrors.isLeapMonth ? true : undefined}
                    />
                    <span>Tháng thường</span>
                  </label>

                  <label
                    className={`lv-form-radio${
                      isLeapOptionDisabled ? " lv-form-radio--disabled" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name={leapGroupName}
                      value="leap"
                      checked={state.values.leapChoice === "leap"}
                      disabled={isLeapOptionDisabled}
                      aria-disabled={isLeapOptionDisabled || undefined}
                      onChange={() => handleFieldChange("isLeapMonth", "leap")}
                      aria-invalid={state.fieldErrors.isLeapMonth ? true : undefined}
                    />
                    <span>Tháng nhuận</span>
                  </label>
                </div>

                {leapMonthNote ? (
                  <p id={leapHintId} className="lv-form-field__hint">
                    {leapMonthNote}
                  </p>
                ) : (
                  <p id={leapHintId} className="lv-form-field__hint">
                    Chọn đúng tháng âm lịch (Tháng nhuận chỉ bật khi năm và tháng có tháng nhuận).
                  </p>
                )}

                {state.fieldErrors.isLeapMonth ? (
                  <p id={leapErrorId} className="lv-form-field__error" role="alert">
                    <AlertTriangle
                      size={16}
                      strokeWidth={2}
                      aria-hidden="true"
                      className="lv-form-field__error-icon"
                    />
                    <span>{state.fieldErrors.isLeapMonth}</span>
                  </p>
                ) : null}
              </fieldset>
            ) : null}

            <div className="lv-converter__actions">
              <button
                type="submit"
                disabled={isSubmitting}
                aria-busy={isSubmitting || undefined}
                className="lv-converter__submit"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={18} strokeWidth={2} aria-hidden="true" className="lv-spin" />
                    <span>Đang đổi ngày...</span>
                  </>
                ) : (
                  <>
                    <ArrowLeftRight size={18} strokeWidth={2} aria-hidden="true" />
                    <span>Đổi ngày</span>
                  </>
                )}
              </button>

              <button type="button" onClick={handleReset} className="lv-converter__reset">
                <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
                <span>Đặt lại</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      {renderResult ? (
        renderResult(state, { retry: handleRetry, adjustDate: handleAdjustDate })
      ) : state.requestState === "api-error" && state.formError ? (
        <div className="lv-status-banner lv-status-banner--error" role="alert">
          <AlertTriangle
            size={18}
            strokeWidth={2}
            aria-hidden="true"
            className="lv-status-banner__icon"
          />
          <p className="lv-status-banner__text">{state.formError}</p>
          <button type="button" onClick={handleRetry} className="lv-converter__retry">
            Thử lại
          </button>
        </div>
      ) : null}
    </div>
  );
}
