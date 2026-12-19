"use client";

import Link from "next/link";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { DEFAULT_SOLAR_YEAR_BOUNDS, type DateNavigationTarget } from "@/lib/date";
import type { DateNavigatorProps } from "./types";
import {
  handlePickerKeyDown,
  PICKER_MONTH_OPTIONS,
  resolveDateNavigatorState,
  validateDayPickerInput,
  validateMonthPickerInput,
  validateYearPickerInput,
  type PickerValidationField,
} from "./validation";

function getPickerHeading(mode: DateNavigatorProps["mode"]): string {
  switch (mode) {
    case "day":
      return "Chọn ngày dương lịch";
    case "month":
      return "Chọn tháng & năm";
    case "holidays":
    case "year":
    default:
      return "Chọn năm dương lịch";
  }
}

/**
 * Shared accessible DateNavigator + DatePicker component for SCR-01, SCR-02,
 * SCR-03, SCR-04, and SCR-06.
 *
 * - Supports `day`, `month`, `year`, and `holidays` modes.
 * - Renders `<button disabled aria-disabled="true">` at range boundaries.
 * - Validates picker input strictly without normalizing invalid dates (e.g. 31/02).
 * - Restores focus to the picker trigger button on Escape or dialog close.
 */
export function DateNavigator(props: DateNavigatorProps) {
  const {
    mode,
    vnToday,
    supportedRange = DEFAULT_SOLAR_YEAR_BOUNDS,
    selectedDate,
    year,
    month,
    compact = false,
    hideTodayButton = false,
    defaultPickerOpen = false,
    ariaLabel = "Điều hướng thời gian",
    className,
    buildHref,
    onNavigate,
  } = props;

  const router = useRouter();
  const state = resolveDateNavigatorState(props);

  const initialDate = selectedDate ?? vnToday;
  const initialYear = year ?? initialDate.year;
  const initialMonth = month ?? initialDate.month;
  const initialDay = initialDate.day;

  const [isPickerOpen, setIsPickerOpen] = useState(defaultPickerOpen);
  const [dayInput, setDayInput] = useState(String(initialDay));
  const [monthInput, setMonthInput] = useState(String(initialMonth));
  const [yearInput, setYearInput] = useState(String(initialYear));
  const [pickerError, setPickerError] = useState<{
    readonly field: PickerValidationField;
    readonly message: string;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dayInputRef = useRef<HTMLInputElement | null>(null);
  const monthSelectRef = useRef<HTMLSelectElement | null>(null);
  const yearInputRef = useRef<HTMLInputElement | null>(null);
  const shouldRestoreFocusRef = useRef(false);
  const wasOpenRef = useRef(false);

  const baseId = useId();
  const triggerId = `${baseId}-trigger`;
  const dialogId = `${baseId}-dialog`;
  const dialogTitleId = `${baseId}-title`;
  const dayFieldId = `${baseId}-day`;
  const monthFieldId = `${baseId}-month`;
  const yearFieldId = `${baseId}-year`;
  const errorId = `${baseId}-error`;

  const syncInputsToProps = useCallback(() => {
    setDayInput(String(initialDay));
    setMonthInput(String(initialMonth));
    setYearInput(String(initialYear));
    setPickerError(null);
  }, [initialDay, initialMonth, initialYear]);

  const openPicker = useCallback(() => {
    syncInputsToProps();
    setIsPickerOpen(true);
  }, [syncInputsToProps]);

  const closePicker = useCallback((restoreFocus: boolean) => {
    shouldRestoreFocusRef.current = restoreFocus;
    setIsPickerOpen(false);
    setPickerError(null);
  }, []);

  useEffect(() => {
    if (!isPickerOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        if (shouldRestoreFocusRef.current) {
          shouldRestoreFocusRef.current = false;
          triggerRef.current?.focus();
        }
      }
      return;
    }

    wasOpenRef.current = true;

    const frameId = window.requestAnimationFrame(() => {
      if (mode === "day") {
        dayInputRef.current?.focus();
      } else if (mode === "month") {
        monthSelectRef.current?.focus();
      } else {
        yearInputRef.current?.focus();
      }
    });

    const onDocumentKeyDown = (event: KeyboardEvent) => {
      handlePickerKeyDown(event, () => closePicker(true));
    };

    const onDocumentPointerDown = (event: MouseEvent) => {
      const targetNode = event.target as Node | null;
      if (containerRef.current && targetNode && !containerRef.current.contains(targetNode)) {
        closePicker(false);
      }
    };

    document.addEventListener("keydown", onDocumentKeyDown);
    document.addEventListener("mousedown", onDocumentPointerDown);

    return () => {
      window.cancelAnimationFrame(frameId);
      document.removeEventListener("keydown", onDocumentKeyDown);
      document.removeEventListener("mousedown", onDocumentPointerDown);
    };
  }, [closePicker, isPickerOpen, mode]);

  const dispatchTarget = useCallback(
    (target: DateNavigationTarget) => {
      closePicker(false);
      if (onNavigate) {
        onNavigate(target);
        return;
      }
      router.push(target.href);
    },
    [closePicker, onNavigate, router],
  );

  const focusErrorField = useCallback((field: PickerValidationField) => {
    if (field === "day") {
      dayInputRef.current?.focus();
    } else if (field === "month") {
      monthSelectRef.current?.focus();
    } else if (field === "year") {
      yearInputRef.current?.focus();
    }
  }, []);

  const handlePickerSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validation =
      mode === "day"
        ? validateDayPickerInput(dayInput, monthInput, yearInput, supportedRange, buildHref)
        : mode === "month"
          ? validateMonthPickerInput(monthInput, yearInput, supportedRange, buildHref)
          : validateYearPickerInput(yearInput, mode, supportedRange, buildHref);

    if (!validation.ok) {
      setPickerError({ field: validation.field, message: validation.message });
      focusErrorField(validation.field);
      return;
    }

    dispatchTarget(validation.target);
  };

  const navClasses = ["lv-date-nav", compact ? "lv-date-nav--compact" : "", className ?? ""]
    .filter(Boolean)
    .join(" ");

  const triggerText = compact ? state.compactLabel : state.currentLabel;

  return (
    <div ref={containerRef} className={navClasses} data-mode={mode}>
      <nav aria-label={ariaLabel} className="lv-date-nav__bar">
        <div className="lv-date-nav__primary">
          {state.isPrevDisabled || state.prevHref === null ? (
            <button
              type="button"
              disabled
              aria-disabled="true"
              aria-label={state.prevLabel}
              className="lv-date-nav__btn lv-date-nav__btn--prev lv-date-nav__btn--disabled"
            >
              <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
              <span className={compact ? "lv-sr-only" : "lv-date-nav__btn-text"}>
                {state.prevLabel}
              </span>
            </button>
          ) : (
            <Link
              href={state.prevHref}
              aria-label={state.prevLabel}
              className="lv-date-nav__btn lv-date-nav__btn--prev"
              onClick={(event) => {
                if (onNavigate && state.prevTarget) {
                  event.preventDefault();
                  onNavigate(state.prevTarget);
                }
              }}
            >
              <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
              <span className={compact ? "lv-sr-only" : "lv-date-nav__btn-text"}>
                {state.prevLabel}
              </span>
            </Link>
          )}

          <button
            ref={triggerRef}
            id={triggerId}
            type="button"
            className="lv-date-nav__trigger"
            aria-haspopup="dialog"
            aria-expanded={isPickerOpen}
            aria-controls={dialogId}
            aria-label={`Mở bảng chọn ${mode === "day" ? "ngày" : mode === "month" ? "tháng" : "năm"} (${state.currentLabel})`}
            onClick={() => (isPickerOpen ? closePicker(true) : openPicker())}
          >
            <Calendar
              size={18}
              strokeWidth={2}
              aria-hidden="true"
              className="lv-date-nav__trigger-icon"
            />
            <span className="lv-date-nav__trigger-label lv-tabular">{triggerText}</span>
            <ChevronDown
              size={16}
              strokeWidth={2}
              aria-hidden="true"
              className="lv-date-nav__trigger-chevron"
            />
          </button>

          {state.isNextDisabled || state.nextHref === null ? (
            <button
              type="button"
              disabled
              aria-disabled="true"
              aria-label={state.nextLabel}
              className="lv-date-nav__btn lv-date-nav__btn--next lv-date-nav__btn--disabled"
            >
              <span className={compact ? "lv-sr-only" : "lv-date-nav__btn-text"}>
                {state.nextLabel}
              </span>
              <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          ) : (
            <Link
              href={state.nextHref}
              aria-label={state.nextLabel}
              className="lv-date-nav__btn lv-date-nav__btn--next"
              onClick={(event) => {
                if (onNavigate && state.nextTarget) {
                  event.preventDefault();
                  onNavigate(state.nextTarget);
                }
              }}
            >
              <span className={compact ? "lv-sr-only" : "lv-date-nav__btn-text"}>
                {state.nextLabel}
              </span>
              <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
            </Link>
          )}
        </div>

        {!hideTodayButton ? (
          <div className="lv-date-nav__secondary">
            <Link
              href={state.todayHref}
              className={`lv-date-nav__today${state.isTodayActive ? " lv-date-nav__today--active" : ""}`}
              aria-current={state.isTodayActive ? "date" : undefined}
              onClick={(event) => {
                if (onNavigate) {
                  event.preventDefault();
                  onNavigate(state.todayTarget);
                }
              }}
            >
              {state.todayLabel}
            </Link>
          </div>
        ) : null}
      </nav>

      {isPickerOpen ? (
        <div
          id={dialogId}
          role="dialog"
          aria-modal="false"
          aria-labelledby={dialogTitleId}
          className="lv-date-picker__popover"
        >
          <div className="lv-date-picker__header">
            <h2 id={dialogTitleId} className="lv-date-picker__title">
              {getPickerHeading(mode)}
            </h2>
            <button
              type="button"
              className="lv-date-picker__close"
              aria-label="Đóng bảng chọn"
              onClick={() => closePicker(true)}
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>

          <form noValidate onSubmit={handlePickerSubmit} className="lv-date-picker__form">
            <div className="lv-date-picker__fields">
              {mode === "day" ? (
                <div className="lv-date-picker__field">
                  <label htmlFor={dayFieldId} className="lv-date-picker__label">
                    Ngày
                  </label>
                  <input
                    ref={dayInputRef}
                    id={dayFieldId}
                    name="day"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={2}
                    value={dayInput}
                    onChange={(event) => {
                      setDayInput(event.target.value);
                      if (pickerError) {
                        setPickerError(null);
                      }
                    }}
                    className="lv-date-picker__input lv-tabular"
                    aria-invalid={pickerError?.field === "day" ? "true" : undefined}
                    aria-describedby={pickerError ? errorId : undefined}
                  />
                </div>
              ) : null}

              {mode === "day" || mode === "month" ? (
                <div className="lv-date-picker__field">
                  <label htmlFor={monthFieldId} className="lv-date-picker__label">
                    Tháng
                  </label>
                  <select
                    ref={monthSelectRef}
                    id={monthFieldId}
                    name="month"
                    value={monthInput}
                    onChange={(event) => {
                      setMonthInput(event.target.value);
                      if (pickerError) {
                        setPickerError(null);
                      }
                    }}
                    className="lv-date-picker__select lv-tabular"
                    aria-invalid={pickerError?.field === "month" ? "true" : undefined}
                    aria-describedby={pickerError ? errorId : undefined}
                  >
                    {PICKER_MONTH_OPTIONS.map((option) => (
                      <option key={option.value} value={String(option.value)}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <div className="lv-date-picker__field">
                <label htmlFor={yearFieldId} className="lv-date-picker__label">
                  Năm ({supportedRange.minSolarYear}–{supportedRange.maxSolarYear})
                </label>
                <input
                  ref={yearInputRef}
                  id={yearFieldId}
                  name="year"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={4}
                  value={yearInput}
                  onChange={(event) => {
                    setYearInput(event.target.value);
                    if (pickerError) {
                      setPickerError(null);
                    }
                  }}
                  className="lv-date-picker__input lv-tabular"
                  aria-invalid={pickerError?.field === "year" ? "true" : undefined}
                  aria-describedby={pickerError ? errorId : undefined}
                />
              </div>
            </div>

            {pickerError ? (
              <p id={errorId} role="alert" className="lv-date-picker__error">
                {pickerError.message}
              </p>
            ) : null}

            <div className="lv-date-picker__actions">
              <button type="submit" className="lv-date-picker__submit">
                {mode === "day" ? "Đi tới ngày" : mode === "month" ? "Đi tới tháng" : "Đi tới năm"}
              </button>
              <button
                type="button"
                className="lv-date-picker__cancel"
                onClick={() => closePicker(true)}
              >
                Đóng
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
