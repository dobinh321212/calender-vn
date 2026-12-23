"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  Copy,
  FileText,
  Info,
  RefreshCw,
} from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { HolidayBadge } from "@/components/calendar/day";
import {
  CULTURAL_DISCLAIMER_TEXT,
  formatLunarSubtitleVi,
  formatSolarDateDdMmYyyy,
  getWeekdayLabelVi,
  type SolarRangeDto,
} from "@/lib/calendar";
import { DEFAULT_SOLAR_YEAR_BOUNDS } from "@/lib/date";
import type { ConverterResultData, ConverterWorkspaceState } from "./converter-state";

export interface ConverterResultCardProps {
  readonly state: ConverterWorkspaceState;
  readonly supportedRange?: SolarRangeDto;
  readonly onRetry?: () => void;
  readonly onAdjustDate?: () => void;
  readonly className?: string;
}

type CopyStatus = "idle" | "copied" | "fallback";

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function pad4(value: number): string {
  return String(value).padStart(4, "0");
}

function formatLunarNumeric(lunar: {
  readonly day: number;
  readonly month: number;
  readonly year: number;
}): string {
  if (!Number.isInteger(lunar.month) || lunar.month < 1 || lunar.month > 12) {
    throw new RangeError("Tháng âm lịch không hợp lệ (chỉ chấp nhận 1..12 kèm isLeapMonth).");
  }
  return `${pad2(lunar.day)}/${pad2(lunar.month)}/${pad4(lunar.year)}`;
}

function resolveDetailUrl(dayDetailPath: string, origin?: string): string {
  if (origin && origin.trim().length > 0) {
    try {
      return new URL(dayDetailPath, origin).toString();
    } catch {
      return dayDetailPath;
    }
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    try {
      return new URL(dayDetailPath, window.location.origin).toString();
    } catch {
      return dayDetailPath;
    }
  }
  return dayDetailPath;
}

/**
 * Builds a complete Vietnamese plain-text summary for the copy-result action,
 * explicitly labeling solar/lunar dates, leap-month status (never `month = 13`),
 * and the canonical `/lich-ngay/YYYY-MM-DD` path.
 */
export function buildCopyResultSummary(result: ConverterResultData, origin?: string): string {
  const { data } = result;
  const solarStr = formatSolarDateDdMmYyyy(data.solar);
  const lunarStr = formatLunarNumeric(data.lunar);
  const weekdayLabel = getWeekdayLabelVi(data.weekday);
  const lunarSubtitle = formatLunarSubtitleVi(data.lunar);
  const leapSuffix = data.lunar.isLeapMonth ? " · Tháng nhuận" : "";
  const detailUrl = resolveDetailUrl(data.dayDetailPath, origin);

  if (result.direction === "solar-to-lunar") {
    return `Dương lịch: ${weekdayLabel}, ${solarStr} → Âm lịch: ${lunarStr}${leapSuffix} (${lunarSubtitle}) — Xem lịch ngày: ${detailUrl}`;
  }

  return `Âm lịch: ${lunarStr}${leapSuffix} (${lunarSubtitle}) → Dương lịch: ${weekdayLabel}, ${solarStr} — Xem lịch ngày: ${detailUrl}`;
}

/**
 * Result card (`SCR-05`) covering all 6 interaction states (`empty`, `loading`,
 * `validation-error`, `out-of-range`, `api-error`, `success`) inside a persistent
 * `role="region"` + `aria-live="polite"` container. Primary action buttons
 * (`Xem lịch ngày` and `Sao chép kết quả`) remain disabled unless `requestState === "success"`.
 */
export function ConverterResultCard({
  state,
  supportedRange = DEFAULT_SOLAR_YEAR_BOUNDS,
  onRetry,
  onAdjustDate,
  className,
}: ConverterResultCardProps) {
  const headingId = useId();
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");
  const [copyFallbackText, setCopyFallbackText] = useState("");

  useEffect(() => {
    setCopyStatus("idle");
    setCopyFallbackText("");
  }, [state.requestState, state.result]);

  const isSuccess = state.requestState === "success" && state.result !== null;
  const activeResult = isSuccess ? state.result : null;

  const handleCopy = useCallback(async () => {
    if (!activeResult) {
      return;
    }

    const summary = buildCopyResultSummary(activeResult);
    setCopyFallbackText(summary);

    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      setCopyStatus("fallback");
      return;
    }

    try {
      await navigator.clipboard.writeText(summary);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("fallback");
    }
  }, [activeResult]);

  const classes = ["lv-converter-result", className ?? ""].filter(Boolean).join(" ");

  return (
    <section
      className={classes}
      aria-labelledby={headingId}
      data-lv-converter-result={state.requestState}
    >
      <header className="lv-converter-result__header">
        <h2 id={headingId} className="lv-converter-result__heading">
          <FileText
            size={20}
            strokeWidth={2}
            aria-hidden="true"
            className="lv-converter-result__icon"
          />
          <span>Kết quả chuyển đổi</span>
        </h2>

        {activeResult ? (
          <span className="lv-converter-result__direction-pill">
            {activeResult.direction === "solar-to-lunar" ? "Dương → Âm" : "Âm → Dương"}
          </span>
        ) : null}
      </header>

      <div
        role="region"
        aria-live="polite"
        aria-label="Nội dung kết quả chuyển đổi"
        aria-busy={state.requestState === "loading" || undefined}
        className="lv-converter-result__live"
      >
        {state.requestState === "empty" ? (
          <div className="lv-converter-result__state lv-converter-result__state--empty">
            <Calendar
              size={28}
              strokeWidth={1.8}
              aria-hidden="true"
              className="lv-converter-result__state-icon"
            />
            <p className="lv-converter-result__state-title">Chưa có kết quả</p>
            <p className="lv-converter-result__state-desc">
              Nhập ngày, tháng, năm và bấm <strong>Đổi ngày</strong> để xem kết quả chuyển đổi.
            </p>
          </div>
        ) : null}

        {state.requestState === "loading" ? (
          <div
            className="lv-converter-result__state lv-converter-result__state--loading"
            data-lv-result-skeleton="true"
          >
            <p className="lv-converter-result__loading-text">Đang chuyển đổi ngày...</p>
            <div className="lv-converter-result__skeleton-bar lv-converter-result__skeleton-bar--sm" />
            <div className="lv-converter-result__skeleton-bar lv-converter-result__skeleton-bar--lg" />
            <div className="lv-converter-result__skeleton-bar lv-converter-result__skeleton-bar--md" />
          </div>
        ) : null}

        {state.requestState === "validation-error" ? (
          <div className="lv-converter-result__state lv-converter-result__state--error">
            <AlertTriangle
              size={24}
              strokeWidth={2}
              aria-hidden="true"
              className="lv-converter-result__error-icon"
            />
            <p className="lv-converter-result__state-title">Vui lòng kiểm tra ngày đã nhập</p>
            <p className="lv-converter-result__state-desc">
              Các trường chưa hợp lệ đã được đánh dấu ngay trên biểu mẫu. Không có kết quả nào được
              tạo cho ngày không tồn tại.
            </p>
          </div>
        ) : null}

        {state.requestState === "out-of-range" ? (
          <div className="lv-converter-result__state lv-converter-result__state--warning">
            <AlertTriangle
              size={24}
              strokeWidth={2}
              aria-hidden="true"
              className="lv-converter-result__warning-icon"
            />
            <p className="lv-converter-result__state-title">Ngày nằm ngoài phạm vi hỗ trợ</p>
            <p className="lv-converter-result__state-desc">
              Phạm vi dương lịch hỗ trợ hiện tại từ năm{" "}
              <strong className="lv-tabular">
                {supportedRange.minSolarYear}–{supportedRange.maxSolarYear}
              </strong>
              .
              {state.formError &&
              !state.formError.includes(
                `${supportedRange.minSolarYear}–${supportedRange.maxSolarYear}`,
              )
                ? ` ${state.formError}`
                : ""}
            </p>
            {onAdjustDate ? (
              <button
                type="button"
                onClick={onAdjustDate}
                className="lv-btn lv-btn--secondary lv-converter-result__inline-btn"
              >
                Điều chỉnh lại ngày
              </button>
            ) : null}
          </div>
        ) : null}

        {state.requestState === "api-error" ? (
          <div
            className="lv-converter-result__state lv-converter-result__state--api-error"
            role="alert"
          >
            <AlertTriangle
              size={24}
              strokeWidth={2}
              aria-hidden="true"
              className="lv-converter-result__error-icon"
            />
            <p className="lv-converter-result__state-title">Không thể chuyển đổi lúc này</p>
            <p className="lv-converter-result__state-desc">
              {state.formError ?? "Chưa thể đổi ngày lúc này. Vui lòng thử lại."}
            </p>
            {onRetry ? (
              <button type="button" onClick={onRetry} className="lv-converter__retry">
                <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
                <span>Thử lại</span>
              </button>
            ) : null}
          </div>
        ) : null}

        {activeResult ? (
          <div className="lv-converter-result__success">
            <p className="lv-converter-result__input-summary lv-tabular">
              {activeResult.direction === "solar-to-lunar"
                ? `Dương lịch: ${formatSolarDateDdMmYyyy(activeResult.data.solar)}`
                : `Âm lịch: ${formatLunarNumeric(activeResult.data.lunar)} · ${
                    activeResult.data.lunar.isLeapMonth ? "Tháng nhuận" : "Tháng thường"
                  }`}
            </p>

            <div className="lv-converter-result__primary-box">
              <p className="lv-converter-result__primary-date lv-tabular">
                {activeResult.direction === "solar-to-lunar"
                  ? formatLunarNumeric(activeResult.data.lunar)
                  : formatSolarDateDdMmYyyy(activeResult.data.solar)}
              </p>

              {activeResult.data.lunar.isLeapMonth ? (
                <span className="lv-leap-badge">Tháng nhuận</span>
              ) : null}
            </div>

            <p className="lv-converter-result__subtitle">
              {activeResult.direction === "solar-to-lunar"
                ? `${getWeekdayLabelVi(activeResult.data.weekday)} · ${activeResult.data.lunarLabelVi}`
                : `${getWeekdayLabelVi(activeResult.data.weekday)} · Dương lịch`}
            </p>

            {activeResult.direction === "lunar-to-solar" ? (
              <p className="lv-converter-result__lunar-note lv-tabular">
                {activeResult.data.lunarLabelVi}
              </p>
            ) : null}

            {activeResult.data.holidays.length > 0 ? (
              <div className="lv-converter-result__holidays" aria-label="Ngày lễ trong ngày">
                <ul className="lv-converter-result__holiday-list">
                  {activeResult.data.holidays.map((occ) => (
                    <li key={occ.id} className="lv-converter-result__holiday-item">
                      <HolidayBadge occurrence={occ} />
                      <span className="lv-converter-result__holiday-title">{occ.title}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="lv-converter-result__cultural">
              {activeResult.data.canChi.status === "verified" ? (
                <div className="lv-converter-result__canchi">
                  <p className="lv-converter-result__canchi-text">
                    <strong>Can Chi (tham khảo):</strong> Ngày {activeResult.data.canChi.value.day}{" "}
                    · Tháng {activeResult.data.canChi.value.month} · Năm{" "}
                    {activeResult.data.canChi.value.year}
                  </p>
                  <p className="lv-converter-result__canchi-disclaimer">
                    {CULTURAL_DISCLAIMER_TEXT}
                  </p>
                </div>
              ) : (
                <p
                  className="lv-converter-result__cultural-unavailable"
                  data-lv-cultural-status="unavailable"
                >
                  <Info size={16} strokeWidth={2} aria-hidden="true" />
                  <span>
                    Thông tin Can Chi đang được xác minh.{" "}
                    <Link href="/gioi-thieu#van-hoa" className="lv-converter-result__inline-link">
                      Xem quy chuẩn kiểm chứng
                    </Link>
                  </span>
                </p>
              )}
            </div>
          </div>
        ) : null}
      </div>

      <div className="lv-converter-result__actions">
        {activeResult ? (
          <Link
            href={activeResult.data.dayDetailPath}
            className="lv-btn lv-btn--primary lv-converter-result__action"
          >
            <span>Xem lịch ngày</span>
            <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
          </Link>
        ) : (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="lv-btn lv-btn--disabled lv-converter-result__action"
          >
            <span>Xem lịch ngày</span>
            <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          disabled={!activeResult}
          aria-disabled={!activeResult || undefined}
          onClick={() => void handleCopy()}
          className={`lv-btn ${
            activeResult ? "lv-btn--secondary" : "lv-btn--disabled"
          } lv-converter-result__action`}
        >
          {copyStatus === "copied" ? (
            <Check size={16} strokeWidth={2.2} aria-hidden="true" />
          ) : (
            <Copy size={16} strokeWidth={2} aria-hidden="true" />
          )}
          <span>Sao chép kết quả</span>
        </button>
      </div>

      <div aria-live="polite" className="lv-converter-result__copy-live">
        {copyStatus === "copied" ? (
          <span className="lv-copy-link__status lv-copy-link__status--success">
            Đã sao chép kết quả
          </span>
        ) : null}

        {copyStatus === "fallback" ? (
          <div className="lv-copy-link__fallback">
            <span className="lv-copy-link__status lv-copy-link__status--warning">
              Không thể sao chép tự động. Bạn có thể sao chép kết quả bên dưới:
            </span>
            <input
              type="text"
              readOnly
              value={copyFallbackText}
              aria-label="Kết quả chuyển đổi cần sao chép"
              className="lv-copy-link__input lv-tabular"
              onFocus={(event) => event.currentTarget.select()}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
