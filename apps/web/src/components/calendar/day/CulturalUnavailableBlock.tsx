import Link from "next/link";
import { Info } from "lucide-react";

export interface CulturalUnavailableBlockProps {
  readonly title?: string;
  readonly reason?: string;
  readonly guideHref?: string;
  readonly className?: string;
}

const DEFAULT_UNAVAILABLE_REASON =
  "Thông tin này đang được xác minh theo quy chuẩn kiểm chứng độc lập.";

/**
 * Standard neutral presentation block for gated `FR-07` cultural fields whose
 * `status === "unavailable"`. Keeps core solar/lunar/holiday data intact.
 */
export function CulturalUnavailableBlock({
  title,
  reason,
  guideHref = "/gioi-thieu#van-hoa",
  className,
}: CulturalUnavailableBlockProps) {
  const resolvedReason =
    reason && reason.trim().length > 0 ? reason.trim() : DEFAULT_UNAVAILABLE_REASON;
  const classes = ["lv-unavailable", className ?? ""].filter(Boolean).join(" ");

  return (
    <div className={classes} data-lv-cultural-status="unavailable">
      <div className="lv-unavailable__header">
        <Info size={18} strokeWidth={2} aria-hidden="true" className="lv-unavailable__icon" />
        <div className="lv-unavailable__title-wrap">
          {title ? <span className="lv-unavailable__title">{title}</span> : null}
          <span className="lv-unavailable__badge">Chưa xác minh</span>
        </div>
      </div>
      <p className="lv-unavailable__reason">{resolvedReason}</p>
      <Link href={guideHref} className="lv-unavailable__link">
        Tìm hiểu quy chuẩn kiểm chứng
      </Link>
    </div>
  );
}
