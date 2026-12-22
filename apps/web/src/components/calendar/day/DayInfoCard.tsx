import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  CULTURAL_DISCLAIMER_TEXT,
  formatLunarSubtitleVi,
  formatSolarDateDdMmYyyy,
  formatTransitionTimeUtc7,
  getCanChiConventionLabelVi,
  type DayInfoDto,
} from "@/lib/calendar";
import { CulturalUnavailableBlock } from "./CulturalUnavailableBlock";

export interface DayInfoCardProps {
  readonly dayInfo: DayInfoDto;
  readonly headingLevel?: 2 | 3;
  readonly className?: string;
}

/**
 * Detailed day information card (`SCR-02` Thông tin ngày):
 * - Core Lunar date (`Ngày DD tháng MM [nhuận] năm YYYY`, badge `Tháng nhuận` if leap)
 * - `CanChi` (`verified` with convention label vs `CulturalUnavailableBlock`)
 * - `SolarTermInfo` (`verified` with transition time `+07:00` & `previousTermName` or `startedOn`,
 *   vs `CulturalUnavailableBlock`)
 * - Independent `FR-07` isolation: unavailable cultural fields never break lunar core.
 */
export function DayInfoCard({ dayInfo, headingLevel = 2, className }: DayInfoCardProps) {
  const HeadingTag = headingLevel === 2 ? "h2" : "h3";
  const SubHeadingTag = headingLevel === 2 ? "h3" : "h4";
  const classes = ["lv-day-card", className ?? ""].filter(Boolean).join(" ");

  const lunarSubtitle = formatLunarSubtitleVi(dayInfo.lunar);

  return (
    <section className={classes} aria-label="Thông tin chi tiết ngày">
      <header className="lv-day-card__header">
        <HeadingTag className="lv-day-card__heading">Thông tin ngày</HeadingTag>
        <span className="lv-day-card__subtag">Tham khảo văn hóa</span>
      </header>

      <div className="lv-day-card__section">
        <div className="lv-day-card__section-head">
          <SubHeadingTag className="lv-day-card__subheading">
            Âm lịch (Chuẩn Việt Nam)
          </SubHeadingTag>
          {dayInfo.lunar.isLeapMonth ? <span className="lv-leap-badge">Tháng nhuận</span> : null}
        </div>
        <p className="lv-day-card__lunar-value lv-tabular">{lunarSubtitle}</p>
      </div>

      <div className="lv-day-card__section">
        <SubHeadingTag className="lv-day-card__subheading">Can Chi</SubHeadingTag>
        {dayInfo.canChi.status === "verified" ? (
          <div className="lv-day-card__verified">
            <dl className="lv-day-card__dl">
              <div className="lv-day-card__row">
                <dt className="lv-day-card__dt">Can Chi năm</dt>
                <dd className="lv-day-card__dd">{dayInfo.canChi.value.year}</dd>
              </div>
              <div className="lv-day-card__row">
                <dt className="lv-day-card__dt">Can Chi tháng</dt>
                <dd className="lv-day-card__dd">{dayInfo.canChi.value.month}</dd>
              </div>
              <div className="lv-day-card__row">
                <dt className="lv-day-card__dt">Can Chi ngày</dt>
                <dd className="lv-day-card__dd">{dayInfo.canChi.value.day}</dd>
              </div>
            </dl>
            <p className="lv-day-card__convention">
              Quy ước: {getCanChiConventionLabelVi(dayInfo.canChi.value.conventionId)}
            </p>
          </div>
        ) : (
          <CulturalUnavailableBlock title="Can Chi" reason={dayInfo.canChi.reason} />
        )}
      </div>

      <div className="lv-day-card__section">
        <SubHeadingTag className="lv-day-card__subheading">Tiết khí (UTC+7)</SubHeadingTag>
        {dayInfo.solarTerm.status === "verified" ? (
          <div className="lv-day-card__verified">
            <dl className="lv-day-card__dl">
              <div className="lv-day-card__row">
                <dt className="lv-day-card__dt">Tiết khí</dt>
                <dd className="lv-day-card__dd">{dayInfo.solarTerm.value.name}</dd>
              </div>

              {dayInfo.solarTerm.value.isTransitionDay ? (
                <>
                  {dayInfo.solarTerm.value.transitionAt ? (
                    <div className="lv-day-card__row">
                      <dt className="lv-day-card__dt">Giờ chuyển tiết</dt>
                      <dd className="lv-day-card__dd lv-tabular">
                        {formatTransitionTimeUtc7(dayInfo.solarTerm.value.transitionAt)}
                      </dd>
                    </div>
                  ) : null}
                  {dayInfo.solarTerm.value.previousTermName ? (
                    <div className="lv-day-card__row">
                      <dt className="lv-day-card__dt">Trước giờ chuyển</dt>
                      <dd className="lv-day-card__dd">
                        {dayInfo.solarTerm.value.previousTermName}
                      </dd>
                    </div>
                  ) : null}
                </>
              ) : dayInfo.solarTerm.value.startedOn ? (
                <div className="lv-day-card__row">
                  <dt className="lv-day-card__dt">Bắt đầu từ ngày</dt>
                  <dd className="lv-day-card__dd lv-tabular">
                    {formatSolarDateDdMmYyyy(dayInfo.solarTerm.value.startedOn)}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        ) : (
          <CulturalUnavailableBlock title="Tiết khí" reason={dayInfo.solarTerm.reason} />
        )}
      </div>

      <footer className="lv-day-card__footer">
        <p className="lv-day-card__disclaimer">{CULTURAL_DISCLAIMER_TEXT}</p>
        <div className="lv-day-card__links">
          <Link href="/gioi-thieu#nguon-du-lieu" className="lv-day-card__link">
            <span>Phương pháp &amp; nguồn dữ liệu</span>
            <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
      </footer>
    </section>
  );
}
