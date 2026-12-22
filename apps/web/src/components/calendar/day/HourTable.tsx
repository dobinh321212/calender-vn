import { CheckCircle2, Info, MoonStar } from "lucide-react";
import {
  CULTURAL_DISCLAIMER_TEXT,
  formatHourInterval,
  getHourSegmentRoleLabelVi,
  type CulturalInfoDto,
  type HourRangeDto,
} from "@/lib/calendar";
import { CulturalUnavailableBlock } from "./CulturalUnavailableBlock";

export interface HourTableProps {
  readonly auspiciousHours: CulturalInfoDto<readonly HourRangeDto[]>;
  readonly headingLevel?: 2 | 3;
  readonly className?: string;
}

/**
 * Renders the 12 Auspicious / Inauspicious Hours table (`H1-civil-day`, 13 segments
 * covering `[0, 1440)` minutes) with explicit text labels (`"Hoàng đạo"` / `"Hắc đạo"`),
 * distinct icons/borders, separated midnight `Tý` segments, and mandatory cultural disclaimer.
 * Renders `CulturalUnavailableBlock` when `status === "unavailable"`.
 */
export function HourTable({ auspiciousHours, headingLevel = 2, className }: HourTableProps) {
  const HeadingTag = headingLevel === 2 ? "h2" : "h3";
  const classes = ["lv-hour-table", className ?? ""].filter(Boolean).join(" ");

  return (
    <section className={classes} aria-label="Bảng giờ hoàng đạo và hắc đạo">
      <header className="lv-hour-table__header">
        <HeadingTag className="lv-hour-table__heading">12 Giờ Hoàng đạo / Hắc đạo</HeadingTag>
        <span className="lv-hour-table__subtitle">Theo quy ước H1 · Tham khảo</span>
      </header>

      <div className="lv-hour-table__disclaimer" role="note">
        <Info size={18} strokeWidth={2} aria-hidden="true" className="lv-hour-table__info-icon" />
        <p className="lv-hour-table__disclaimer-text">{CULTURAL_DISCLAIMER_TEXT}</p>
      </div>

      {auspiciousHours.status === "unavailable" ? (
        <CulturalUnavailableBlock title="Giờ Hoàng đạo / Hắc đạo" reason={auspiciousHours.reason} />
      ) : (
        <>
          <div className="lv-hour-table__wrap">
            <table className="lv-hour-table__table">
              <caption className="lv-sr-only">
                Bảng 12 giờ Hoàng đạo và Hắc đạo gồm 13 phân đoạn giờ dân dụng trong ngày theo giờ
                Việt Nam (UTC+7)
              </caption>
              <thead>
                <tr>
                  <th scope="col">Khung giờ</th>
                  <th scope="col">Giờ</th>
                  <th scope="col">Phân đoạn</th>
                  <th scope="col">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {auspiciousHours.value.map((segment) => {
                  const interval = formatHourInterval(
                    segment.startMinute,
                    segment.endMinuteExclusive,
                  );
                  const roleLabel = getHourSegmentRoleLabelVi(segment.segmentRole);
                  const isGood = segment.type === "good";
                  const rowKey = `${segment.startMinute}-${segment.endMinuteExclusive}-${segment.chiName}`;

                  return (
                    <tr
                      key={rowKey}
                      className={`lv-hour-table__row ${
                        isGood ? "lv-hour-table__row--good" : "lv-hour-table__row--other"
                      }`}
                    >
                      <td className="lv-hour-table__cell lv-tabular">{interval}</td>
                      <td className="lv-hour-table__cell lv-hour-table__chi">{segment.chiName}</td>
                      <td className="lv-hour-table__cell lv-hour-table__role">
                        {roleLabel ?? "Khung giờ đầy đủ"}
                      </td>
                      <td className="lv-hour-table__cell">
                        <span
                          className={`lv-hour-badge ${
                            isGood ? "lv-hour-badge--good" : "lv-hour-badge--other"
                          }`}
                        >
                          {isGood ? (
                            <CheckCircle2 size={14} strokeWidth={2.2} aria-hidden="true" />
                          ) : (
                            <MoonStar size={14} strokeWidth={2} aria-hidden="true" />
                          )}
                          <span>{isGood ? "Hoàng đạo" : "Hắc đạo"}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="lv-hour-table__daty-note">
            <strong>Ghi chú giờ Dạ Tý (H1-civil-day):</strong> Giờ Tý được tách rõ làm hai phân đoạn{" "}
            <strong>00:00–01:00</strong> (Đầu ngày · sau nửa đêm) và <strong>23:00–24:00</strong>{" "}
            (Cuối ngày · nối sang hôm sau), cùng tra theo Địa Chi của ngày dương lịch đang xem.
          </p>
        </>
      )}
    </section>
  );
}
