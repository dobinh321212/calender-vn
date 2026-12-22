import Link from "next/link";
import {
  CULTURAL_DISCLAIMER_TEXT,
  getRuleSourceTypeLabelVi,
  resolveUsedSources,
  type DayInfoDto,
  type RuleSourceDto,
} from "@/lib/calendar";

export interface SourceNoteProps {
  readonly rulesVersion: string;
  readonly sources?: readonly RuleSourceDto[];
  readonly dayInfo?: DayInfoDto;
  readonly sourceIds?: readonly string[];
  readonly headingLevel?: 2 | 3;
  readonly className?: string;
}

/**
 * Transparent provenance & disclaimer card displaying `rulesVersion`, the
 * exact `RuleSourceDto` records actually used by the rendered day (`resolveUsedSources`),
 * the mandatory cultural reference disclaimer, and links to `/gioi-thieu`.
 */
export function SourceNote({
  rulesVersion,
  sources = [],
  dayInfo,
  sourceIds,
  headingLevel = 2,
  className,
}: SourceNoteProps) {
  const HeadingTag = headingLevel === 2 ? "h2" : "h3";
  const usedSources = dayInfo
    ? resolveUsedSources(dayInfo, sources)
    : sourceIds
      ? resolveUsedSources(sourceIds, sources)
      : [];

  const classes = ["lv-source-note", className ?? ""].filter(Boolean).join(" ");

  return (
    <aside className={classes} aria-label="Nguồn dữ liệu và lưu ý văn hóa">
      <div className="lv-source-note__header">
        <HeadingTag className="lv-source-note__heading">Nguồn dữ liệu &amp; Quy chuẩn</HeadingTag>
        <span className="lv-source-note__version lv-tabular">
          Phiên bản quy tắc: {rulesVersion}
        </span>
      </div>

      <p className="lv-source-note__disclaimer">{CULTURAL_DISCLAIMER_TEXT}</p>

      {usedSources.length > 0 ? (
        <ul className="lv-source-note__list">
          {usedSources.map((source) => (
            <li key={source.sourceKey} className="lv-source-note__item">
              <span className="lv-source-note__source-type">
                {getRuleSourceTypeLabelVi(source.sourceType)}
              </span>
              <span className="lv-source-note__source-title">{source.title}</span>
              <span className="lv-source-note__source-meta">
                {source.publisher} · {source.version}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="lv-source-note__empty">
          Dữ liệu dương lịch và âm lịch cốt lõi được tính theo chuẩn múi giờ Việt Nam
          (Asia/Ho_Chi_Minh, UTC+7).
        </p>
      )}

      <div className="lv-source-note__links">
        <Link href="/gioi-thieu#nguon-du-lieu" className="lv-source-note__link">
          Phương pháp &amp; nguồn dữ liệu
        </Link>
        <Link href="/gioi-thieu#van-hoa" className="lv-source-note__link">
          Quy chuẩn văn hóa dân gian
        </Link>
      </div>
    </aside>
  );
}
