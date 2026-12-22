import { CalendarCheck } from "lucide-react";

export type CalendarLegendVariant = "full" | "compact" | "mini-year";

export interface CalendarLegendProps {
  readonly variant?: CalendarLegendVariant;
  readonly className?: string;
}

/**
 * Shared accessible symbol legend matching the exact visual shapes/borders/icons
 * used inside `CalendarCell` and `MiniMonthCalendar` (`AC-03` / `SCR-01` / `SCR-03` / `SCR-04`).
 */
export function CalendarLegend({ variant = "full", className }: CalendarLegendProps) {
  const classes = ["lv-legend", `lv-legend--${variant}`, className ?? ""].filter(Boolean).join(" ");

  if (variant === "mini-year") {
    return (
      <div className={classes} role="note" aria-label="Chú giải ký hiệu lịch năm">
        <span className="lv-legend__title">Chú giải:</span>
        <ul className="lv-legend__list">
          <li className="lv-legend__item">
            <span className="lv-legend__swatch lv-legend__swatch--mini-today" aria-hidden="true" />
            <span>Hôm nay</span>
          </li>
          <li className="lv-legend__item">
            <span
              className="lv-legend__swatch lv-legend__swatch--current-month"
              aria-hidden="true"
            />
            <span>Tháng hiện tại</span>
          </li>
          <li className="lv-legend__item">
            <span className="lv-legend__swatch lv-legend__swatch--mini-holiday" aria-hidden="true">
              <span className="lv-legend__mini-dot" />
            </span>
            <span>Ngày lễ / Sự kiện</span>
          </li>
        </ul>
      </div>
    );
  }

  return (
    <div className={classes} role="note" aria-label="Chú giải ký hiệu lịch tháng">
      <span className="lv-legend__title">Chú giải:</span>
      <ul className="lv-legend__list">
        <li className="lv-legend__item">
          <span className="lv-legend__swatch lv-legend__swatch--today" aria-hidden="true" />
          <span>Hôm nay</span>
        </li>

        {variant === "full" ? (
          <>
            <li className="lv-legend__item">
              <span className="lv-legend__swatch lv-legend__swatch--selected" aria-hidden="true" />
              <span>Đang chọn</span>
            </li>
            <li className="lv-legend__item">
              <span
                className="lv-legend__swatch lv-legend__swatch--today-selected"
                aria-hidden="true"
              />
              <span>Hôm nay &amp; đang chọn</span>
            </li>
          </>
        ) : null}

        <li className="lv-legend__item">
          <span className="lv-legend__swatch lv-legend__swatch--outside" aria-hidden="true" />
          <span>Ngày liền kề</span>
        </li>

        <li className="lv-legend__item">
          <span className="lv-legend__swatch lv-legend__swatch--holiday" aria-hidden="true">
            <CalendarCheck size={12} strokeWidth={2.2} />
          </span>
          <span>Ngày lễ / Sự kiện</span>
        </li>

        <li className="lv-legend__item">
          <span className="lv-legend__leap-sample" aria-hidden="true">
            Nhuận
          </span>
          <span>Tháng nhuận</span>
        </li>
      </ul>
    </div>
  );
}
