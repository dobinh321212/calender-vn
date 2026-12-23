"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CalendarOff,
  Check,
  ChevronRight,
  FileText,
  Info,
  RefreshCw,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DateNavigator } from "@/components/calendar/DateNavigator";
import { HolidayBadge } from "@/components/calendar/day";
import {
  getHolidayBadgeMeta,
  getOfficialDayOffScopeLabelVi,
  type HolidayBadgeVariant,
  type HolidayCategoryCountsDto,
  type HolidayCategoryFilterDto,
  type HolidayOccurrenceDto,
  type SolarDateDto,
  type SolarRangeDto,
} from "@/lib/calendar";
import { buildDayPath, buildHolidaysPath } from "@/lib/date";
import {
  buildHolidaysFilterPath,
  countHolidaysByCategory,
  filterHolidayOccurrences,
  groupHolidaysByMonth,
  HOLIDAY_CATEGORY_FILTERS,
} from "./holidays-filter";

export interface HolidaysInteractiveClientProps {
  readonly year: number;
  readonly items: readonly HolidayOccurrenceDto[];
  readonly hasOfficialOverrides: boolean;
  readonly counts: HolidayCategoryCountsDto;
  readonly vnToday: SolarDateDto;
  readonly supportedRange: SolarRangeDto;
  readonly rulesVersion: string;
  readonly initialCategory: HolidayCategoryFilterDto;
  readonly initialIncludeMonthly: boolean;
  readonly invalidFilterQuery?: boolean;
}

interface HolidaysApiPayload {
  readonly data?: {
    readonly year: number;
    readonly occurrences: readonly HolidayOccurrenceDto[];
    readonly hasOfficialOverridesForYear: boolean;
  };
  readonly error?: {
    readonly message?: string;
  };
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function formatHolidayLunarLine(occurrence: HolidayOccurrenceDto): string {
  const { lunarDate, isLeapMonthOccurrence } = occurrence;
  if (!Number.isInteger(lunarDate.month) || lunarDate.month < 1 || lunarDate.month > 12) {
    throw new RangeError("Tháng âm lịch không hợp lệ (chỉ chấp nhận 1..12 kèm isLeapMonth).");
  }
  const dd = pad2(lunarDate.day);
  const mm = pad2(lunarDate.month);
  const isLeap = isLeapMonthOccurrence || lunarDate.isLeapMonth;
  return isLeap ? `${dd}/${mm} Âm lịch (Tháng nhuận)` : `${dd}/${mm} Âm lịch`;
}

function getDatePillModifierClass(variant: HolidayBadgeVariant): string {
  switch (variant) {
    case "official-day-off":
    case "public-holiday":
      return "lv-holidays-item-card__date--official";
    case "annotate-swap":
      return "lv-holidays-item-card__date--swap";
    case "tradition":
      return "lv-holidays-item-card__date--tradition";
    case "commemoration":
    case "monthly-observance":
    default:
      return "lv-holidays-item-card__date--neutral";
  }
}

function getCacheKey(rulesVersion: string, year: number, includeMonthly: boolean): string {
  return `${rulesVersion}:${year}:monthly=${includeMonthly ? "1" : "0"}`;
}

function isValidOccurrencesPayload(
  candidate: unknown,
  expectedYear: number,
): candidate is NonNullable<HolidaysApiPayload["data"]> {
  if (!candidate || typeof candidate !== "object") {
    return false;
  }
  const data = candidate as Partial<NonNullable<HolidaysApiPayload["data"]>>;
  return data.year === expectedYear && Array.isArray(data.occurrences);
}

/**
 * Interactive client controller for `SCR-06` (`/ngay-le/YYYY`):
 * - Synchronizes `?category=` and `?includeMonthly=` to URL via `window.history.replaceState`
 *   while rendering `<a href>` filter links for full SSR / non-JS navigation.
 * - Fetches `/api/v1/calendar/holidays/[year]` with `AbortController`, monotonic `requestId`,
 *   in-memory cache, `aria-busy` skeleton, and retry fallback when switching `includeMonthly`
 *   or expanding from a filtered initial SSR load.
 */
export function HolidaysInteractiveClient({
  year,
  items,
  hasOfficialOverrides,
  counts: initialCounts,
  vnToday,
  supportedRange,
  rulesVersion,
  initialCategory,
  initialIncludeMonthly,
  invalidFilterQuery = false,
}: HolidaysInteractiveClientProps) {
  const [category, setCategory] = useState<HolidayCategoryFilterDto>(initialCategory);
  const [includeMonthly, setIncludeMonthly] = useState<boolean>(initialIncludeMonthly);
  const [fullYearItems, setFullYearItems] = useState<readonly HolidayOccurrenceDto[] | null>(
    initialCategory === "all" ? items : null,
  );
  const [visibleItems, setVisibleItems] = useState<readonly HolidayOccurrenceDto[]>(items);
  const [counts, setCounts] = useState<HolidayCategoryCountsDto>(initialCounts);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [showInvalidFilterBanner, setShowInvalidFilterBanner] =
    useState<boolean>(invalidFilterQuery);

  const cacheRef = useRef<Map<string, readonly HolidayOccurrenceDto[]>>(new Map());
  const abortRef = useRef<AbortController | null>(null);
  const latestRequestIdRef = useRef<number>(0);

  useEffect(() => {
    abortRef.current?.abort();
    if (initialCategory === "all") {
      cacheRef.current.set(getCacheKey(rulesVersion, year, initialIncludeMonthly), items);
      setFullYearItems(items);
    } else {
      setFullYearItems(null);
    }

    setCategory(initialCategory);
    setIncludeMonthly(initialIncludeMonthly);
    setVisibleItems(items);
    setCounts(initialCounts);
    setIsLoading(false);
    setFetchError(null);
    setShowInvalidFilterBanner(invalidFilterQuery);
  }, [
    initialCategory,
    initialCounts,
    initialIncludeMonthly,
    invalidFilterQuery,
    items,
    rulesVersion,
    year,
  ]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const syncBrowserUrl = useCallback(
    (nextCategory: HolidayCategoryFilterDto, nextIncludeMonthly: boolean) => {
      if (typeof window !== "undefined") {
        const nextUrl = buildHolidaysFilterPath(year, {
          category: nextCategory,
          includeMonthly: nextIncludeMonthly,
        });
        window.history.replaceState(window.history.state, "", nextUrl);
      }
    },
    [year],
  );

  const loadFullYearOccurrences = useCallback(
    async (
      targetCategory: HolidayCategoryFilterDto,
      targetIncludeMonthly: boolean,
      forceRefresh = false,
    ) => {
      const cacheKey = getCacheKey(rulesVersion, year, targetIncludeMonthly);
      if (!forceRefresh) {
        const cached = cacheRef.current.get(cacheKey);
        if (cached) {
          abortRef.current?.abort();
          setFullYearItems(cached);
          setCounts(countHolidaysByCategory(cached, targetIncludeMonthly));
          setVisibleItems(
            filterHolidayOccurrences(cached, {
              category: targetCategory,
              includeMonthly: targetIncludeMonthly,
            }),
          );
          setIsLoading(false);
          setFetchError(null);
          return;
        }
      }

      const requestId = ++latestRequestIdRef.current;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoading(true);
      setFetchError(null);

      try {
        const response = await fetch(
          `/api/v1/calendar/holidays/${year}?includeMonthly=${targetIncludeMonthly ? "1" : "0"}`,
          {
            method: "GET",
            signal: controller.signal,
            headers: {
              Accept: "application/json",
            },
          },
        );

        let payload: HolidaysApiPayload | null = null;
        try {
          payload = (await response.json()) as HolidaysApiPayload;
        } catch {
          payload = null;
        }

        if (controller.signal.aborted || requestId !== latestRequestIdRef.current) {
          return;
        }

        if (!response.ok || !payload?.data || !isValidOccurrencesPayload(payload.data, year)) {
          throw new Error(
            payload?.error?.message ?? "Không thể tải danh sách ngày lễ. Vui lòng thử lại.",
          );
        }

        const occurrences = payload.data.occurrences;
        cacheRef.current.set(cacheKey, occurrences);
        setFullYearItems(occurrences);
        setCounts(countHolidaysByCategory(occurrences, targetIncludeMonthly));
        setVisibleItems(
          filterHolidayOccurrences(occurrences, {
            category: targetCategory,
            includeMonthly: targetIncludeMonthly,
          }),
        );
        setFetchError(null);
      } catch (err) {
        if (
          controller.signal.aborted ||
          requestId !== latestRequestIdRef.current ||
          (err instanceof DOMException && err.name === "AbortError")
        ) {
          return;
        }
        setFetchError("Không thể cập nhật danh sách ngày lễ. Vui lòng thử lại.");
      } finally {
        if (!controller.signal.aborted && requestId === latestRequestIdRef.current) {
          setIsLoading(false);
        }
      }
    },
    [rulesVersion, year],
  );

  const handleSelectCategory = useCallback(
    (nextCategory: HolidayCategoryFilterDto) => {
      setShowInvalidFilterBanner(false);
      setCategory(nextCategory);
      syncBrowserUrl(nextCategory, includeMonthly);

      const cacheKey = getCacheKey(rulesVersion, year, includeMonthly);
      const cached = cacheRef.current.get(cacheKey) ?? fullYearItems;

      if (cached) {
        setVisibleItems(
          filterHolidayOccurrences(cached, {
            category: nextCategory,
            includeMonthly,
          }),
        );
        setFetchError(null);
        return;
      }

      void loadFullYearOccurrences(nextCategory, includeMonthly);
    },
    [fullYearItems, includeMonthly, loadFullYearOccurrences, rulesVersion, syncBrowserUrl, year],
  );

  const handleToggleMonthly = useCallback(
    (nextIncludeMonthly: boolean) => {
      setShowInvalidFilterBanner(false);
      setIncludeMonthly(nextIncludeMonthly);
      syncBrowserUrl(category, nextIncludeMonthly);
      void loadFullYearOccurrences(category, nextIncludeMonthly);
    },
    [category, loadFullYearOccurrences, syncBrowserUrl],
  );

  const handleResetFilters = useCallback(() => {
    setShowInvalidFilterBanner(false);
    setCategory("all");
    setIncludeMonthly(false);
    syncBrowserUrl("all", false);

    const cacheKey = getCacheKey(rulesVersion, year, false);
    const cached = cacheRef.current.get(cacheKey);
    if (cached) {
      setFullYearItems(cached);
      setCounts(countHolidaysByCategory(cached, false));
      setVisibleItems(cached);
      setFetchError(null);
      return;
    }

    void loadFullYearOccurrences("all", false);
  }, [loadFullYearOccurrences, rulesVersion, syncBrowserUrl, year]);

  const monthGroups = useMemo(() => groupHolidaysByMonth(visibleItems), [visibleItems]);
  const cleanYearHref = buildHolidaysPath(year);

  return (
    <div className="lv-holidays-page" data-lv-screen="SCR-06" data-lv-holidays-year={year}>
      <DateNavigator
        mode="holidays"
        vnToday={vnToday}
        year={year}
        supportedRange={supportedRange}
        ariaLabel="Điều hướng năm tra cứu ngày lễ"
        className="lv-holidays-page__nav"
      />

      <section className="lv-holidays-card" aria-labelledby="lv-holidays-heading">
        <svg
          className="lv-motif lv-holidays-card__motif"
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

        <header className="lv-holidays-card__header">
          <h1 id="lv-holidays-heading" className="lv-holidays-card__heading lv-tabular">
            <CalendarDays
              size={24}
              strokeWidth={2}
              aria-hidden="true"
              className="lv-holidays-card__icon"
            />
            <span>Ngày lễ &amp; Sự kiện năm {year}</span>
          </h1>
        </header>

        <div className="lv-holidays-controls">
          <div
            role="group"
            aria-label="Lọc theo nhóm ngày lễ"
            className="lv-holidays-filters"
            data-lv-holidays-filters="category"
          >
            {HOLIDAY_CATEGORY_FILTERS.map((opt) => {
              const isActive = category === opt.value;
              const href = buildHolidaysFilterPath(year, {
                category: opt.value,
                includeMonthly,
              });
              const count = counts[opt.value];

              return (
                <a
                  key={opt.value}
                  href={href}
                  role="button"
                  aria-pressed={isActive ? "true" : "false"}
                  data-lv-filter-category={opt.value}
                  data-active={isActive ? "true" : "false"}
                  className={`lv-holidays-filter-pill${
                    isActive ? " lv-holidays-filter-pill--active" : ""
                  }`}
                  onClick={(event) => {
                    event.preventDefault();
                    handleSelectCategory(opt.value);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === " ") {
                      event.preventDefault();
                      handleSelectCategory(opt.value);
                    }
                  }}
                >
                  {isActive ? <Check size={14} strokeWidth={2.5} aria-hidden="true" /> : null}
                  <span>{opt.label}</span>
                  <span className="lv-holidays-filter-pill__count lv-tabular">{count}</span>
                </a>
              );
            })}
          </div>

          <div className="lv-holidays-monthly-row">
            <label className="lv-holidays-toggle">
              <input
                type="checkbox"
                checked={includeMonthly}
                onChange={(event) => handleToggleMonthly(event.target.checked)}
                className="lv-holidays-toggle__input"
                data-lv-holidays-toggle="include-monthly"
              />
              <span className="lv-holidays-toggle__label">Bao gồm Mùng 1 &amp; Rằm âm lịch</span>
            </label>
          </div>
        </div>

        {showInvalidFilterBanner ? (
          <div
            className="lv-status-banner lv-status-banner--info lv-holidays-invalid-banner"
            role="status"
            data-lv-holidays-banner="invalid-filter-query"
          >
            <Info size={18} strokeWidth={2} aria-hidden="true" className="lv-status-banner__icon" />
            <p className="lv-status-banner__text">
              Bộ lọc trên liên kết không hợp lệ; đang hiển thị danh sách phù hợp cho năm {year}.
            </p>
            <button
              type="button"
              aria-label="Đóng thông báo bộ lọc"
              className="lv-holidays-banner__close"
              onClick={() => setShowInvalidFilterBanner(false)}
            >
              <X size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {hasOfficialOverrides ? (
          <div
            className="lv-status-banner lv-status-banner--info lv-holidays-notice"
            role="note"
            data-lv-holidays-banner="official-overrides"
          >
            <Info size={18} strokeWidth={2} aria-hidden="true" className="lv-status-banner__icon" />
            <div className="lv-holidays-notice__body">
              <p className="lv-status-banner__text">
                Lịch nghỉ bù và ngày làm việc hoán đổi được hiển thị theo thông báo chính thức của
                cơ quan Nhà nước, phân biệt rõ đối tượng áp dụng.
              </p>
              <Link href="/gioi-thieu#nguon-du-lieu" className="lv-holidays-notice__link">
                <span>Nguồn &amp; phương pháp</span>
                <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          <div
            className="lv-status-banner lv-status-banner--warning lv-holidays-notice"
            role="status"
            data-lv-holidays-banner="no-official-overrides"
          >
            <AlertTriangle
              size={18}
              strokeWidth={2}
              aria-hidden="true"
              className="lv-status-banner__icon"
            />
            <div className="lv-holidays-notice__body">
              <p className="lv-status-banner__text">
                Chưa có thông báo chính thức về lịch nghỉ bù / hoán đổi của cơ quan Nhà nước cho năm{" "}
                {year}; hệ thống không tự suy đoán lịch nghỉ. Danh sách dưới đây chỉ hiển thị các
                mốc ngày lễ cố định theo luật và ngày kỷ niệm/truyền thống.
              </p>
              <Link href="/gioi-thieu#nguon-du-lieu" className="lv-holidays-notice__link">
                <span>Nguồn &amp; phương pháp</span>
                <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

        {fetchError ? (
          <div className="lv-status-banner lv-status-banner--error" role="alert">
            <div className="lv-holidays-notice__error-head">
              <AlertTriangle
                size={18}
                strokeWidth={2}
                aria-hidden="true"
                className="lv-status-banner__icon"
              />
              <p className="lv-status-banner__text">{fetchError}</p>
            </div>
            <button
              type="button"
              className="lv-btn lv-btn--secondary"
              onClick={() => void loadFullYearOccurrences(category, includeMonthly, true)}
            >
              <RefreshCw size={15} strokeWidth={2} aria-hidden="true" />
              <span>Thử lại</span>
            </button>
          </div>
        ) : null}

        <p className="lv-sr-only" aria-live="polite" aria-atomic="true">
          {isLoading
            ? `Đang tải danh sách ngày lễ năm ${year}...`
            : `Đang hiển thị ${visibleItems.length} sự kiện năm ${year}${includeMonthly ? " (bao gồm Mùng 1 và Rằm âm lịch)" : ""}.`}
        </p>

        <div
          className="lv-holidays-results"
          aria-busy={isLoading ? "true" : undefined}
          data-lv-holidays-results={year}
        >
          {isLoading ? (
            <div className="lv-holidays-skeleton" aria-label="Đang tải danh sách ngày lễ">
              <div className="lv-holidays-skeleton__row" />
              <div className="lv-holidays-skeleton__row" />
              <div className="lv-holidays-skeleton__row" />
            </div>
          ) : monthGroups.length === 0 ? (
            <div className="lv-holidays-empty" data-lv-holidays-state="empty">
              <CalendarOff
                size={32}
                strokeWidth={1.75}
                aria-hidden="true"
                className="lv-holidays-empty__icon"
              />
              <p className="lv-holidays-empty__title">
                Không có sự kiện thuộc nhóm này trong năm {year}.
              </p>
              <p className="lv-holidays-empty__desc">
                Vui lòng chọn nhóm khác hoặc xóa bộ lọc để xem đầy đủ danh sách ngày lễ năm {year}.
              </p>
              <a
                href={cleanYearHref}
                className="lv-btn lv-btn--primary"
                onClick={(event) => {
                  event.preventDefault();
                  handleResetFilters();
                }}
              >
                <span>Xem tất cả sự kiện</span>
              </a>
            </div>
          ) : (
            <div className="lv-holidays-groups">
              {monthGroups.map((group) => (
                <section
                  key={group.month}
                  className="lv-holidays-month"
                  aria-labelledby={`lv-holidays-month-${group.month}`}
                  data-lv-holidays-month={group.month}
                >
                  <h2
                    id={`lv-holidays-month-${group.month}`}
                    className="lv-holidays-month__heading lv-tabular"
                  >
                    {group.label}
                  </h2>

                  <ul className="lv-holidays-month__list">
                    {group.items.map((occurrence) => {
                      const badgeMeta = getHolidayBadgeMeta(occurrence);
                      const datePillMod = getDatePillModifierClass(badgeMeta.variant);
                      const ddmm = `${pad2(occurrence.solarDate.day)}/${pad2(occurrence.solarDate.month)}`;
                      const yyyy = String(occurrence.solarDate.year).padStart(4, "0");
                      const lunarLine = formatHolidayLunarLine(occurrence);
                      const appliesToLabel = getOfficialDayOffScopeLabelVi(occurrence.appliesTo);
                      const dayHref = buildDayPath(occurrence.solarDate);

                      return (
                        <li key={occurrence.id} className="lv-holidays-month__row">
                          <Link
                            href={dayHref}
                            className="lv-holidays-item-card"
                            data-lv-holiday-rule={occurrence.ruleKey}
                          >
                            <span
                              className={`lv-holidays-item-card__date ${datePillMod} lv-tabular`}
                            >
                              <span className="lv-holidays-item-card__ddmm">{ddmm}</span>
                              <span className="lv-holidays-item-card__yyyy">/{yyyy}</span>
                            </span>

                            <span className="lv-holidays-item-card__body">
                              <span className="lv-holidays-item-card__title">
                                {occurrence.title}
                              </span>

                              <span className="lv-holidays-item-card__lunar lv-tabular">
                                {lunarLine}
                              </span>

                              {occurrence.shortNote ? (
                                <span className="lv-holidays-item-card__note">
                                  {occurrence.shortNote}
                                </span>
                              ) : null}

                              {appliesToLabel || occurrence.announcementRef ? (
                                <span className="lv-holidays-item-card__meta">
                                  {appliesToLabel ? (
                                    <span className="lv-holidays-item-card__scope">
                                      {appliesToLabel}
                                    </span>
                                  ) : null}
                                  {occurrence.announcementRef ? (
                                    <span className="lv-holidays-item-card__ref">
                                      <FileText size={13} strokeWidth={2} aria-hidden="true" />
                                      <span>
                                        {occurrence.announcementRef} · Hiệu lực năm{" "}
                                        {occurrence.solarDate.year}
                                      </span>
                                    </span>
                                  ) : null}
                                </span>
                              ) : null}
                            </span>

                            <span className="lv-holidays-item-card__aside">
                              <HolidayBadge occurrence={occurrence} />
                              <ChevronRight
                                size={18}
                                strokeWidth={2}
                                aria-hidden="true"
                                className="lv-holidays-item-card__chevron"
                              />
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
