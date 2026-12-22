import { ArrowLeftRight, Calendar, CalendarCheck, Flag, Moon, Sparkles } from "lucide-react";
import { getHolidayBadgeMeta, type HolidayOccurrenceDto } from "@/lib/calendar";

export interface HolidayBadgeProps {
  readonly occurrence: Pick<
    HolidayOccurrenceDto,
    "category" | "dateBasis" | "significance" | "isOfficialDayOff"
  >;
  readonly className?: string;
}

function renderVariantIcon(variant: ReturnType<typeof getHolidayBadgeMeta>["variant"]) {
  switch (variant) {
    case "official-day-off":
      return <CalendarCheck size={14} strokeWidth={2.2} aria-hidden="true" />;
    case "annotate-swap":
      return <ArrowLeftRight size={14} strokeWidth={2.2} aria-hidden="true" />;
    case "public-holiday":
      return <Calendar size={14} strokeWidth={2.2} aria-hidden="true" />;
    case "commemoration":
      return <Flag size={14} strokeWidth={2.2} aria-hidden="true" />;
    case "monthly-observance":
      return <Moon size={14} strokeWidth={2.2} aria-hidden="true" />;
    case "tradition":
      return <Sparkles size={14} strokeWidth={2.2} aria-hidden="true" />;
  }
}

const VARIANT_MODIFIER_CLASS: Readonly<
  Record<ReturnType<typeof getHolidayBadgeMeta>["variant"], string>
> = Object.freeze({
  "official-day-off": "lv-holiday-badge--official",
  "annotate-swap": "lv-holiday-badge--swap",
  "public-holiday": "lv-holiday-badge--holiday",
  commemoration: "lv-holiday-badge--commemoration",
  "monthly-observance": "lv-holiday-badge--monthly",
  tradition: "lv-holiday-badge--tradition",
});

/**
 * Accessible holiday category badge distinguishing all 6 MVP variants via
 * icon + border style + explicit Vietnamese text label (never color alone).
 */
export function HolidayBadge({ occurrence, className }: HolidayBadgeProps) {
  const meta = getHolidayBadgeMeta(occurrence);
  const classes = ["lv-holiday-badge", VARIANT_MODIFIER_CLASS[meta.variant], className ?? ""]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={classes} data-holiday-variant={meta.variant} title={meta.description}>
      {renderVariantIcon(meta.variant)}
      <span>{meta.label}</span>
    </span>
  );
}
