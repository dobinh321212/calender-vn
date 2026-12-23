import Link from "next/link";
import {
  BookOpen,
  CalendarRange,
  Compass,
  Database,
  ExternalLink,
  Mail,
  Sparkles,
} from "lucide-react";
import type { BreadcrumbItem, ShellMetaDto } from "@/components/layout";
import {
  CULTURAL_DISCLAIMER_TEXT,
  getRuleSourceTypeLabelVi,
  type CalendarMetaDto,
  type DataStatusDto,
  type SolarDateDto,
} from "@/lib/calendar";
import { ArticleLayout, type ArticleTocItem } from "./ArticleLayout";
import { StatusErrorView } from "./StatusErrorView";

export interface AboutPageViewProps {
  readonly meta: CalendarMetaDto | null;
  readonly vnToday?: SolarDateDto;
  readonly supportEmail?: string | null;
  readonly errorMessage?: string;
}

export const ABOUT_TOC_ITEMS: readonly ArticleTocItem[] = [
  { id: "phuong-phap", label: "Phương pháp" },
  { id: "nguon-du-lieu", label: "Nguồn dữ liệu" },
  { id: "pham-vi", label: "Phạm vi" },
  { id: "van-hoa", label: "Văn hóa" },
  { id: "lien-he", label: "Liên hệ" },
];

/**
 * Builds the 2-level breadcrumb trail for `/gioi-thieu` matching `BreadcrumbList` JSON-LD 1:1.
 */
export function buildAboutBreadcrumbs(): readonly BreadcrumbItem[] {
  return [{ label: "Trang chủ", href: "/" }, { label: "Giới thiệu" }];
}

function getSafeExternalUrl(rawUrl?: string): string | null {
  if (!rawUrl) {
    return null;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function getCulturalStatusLabel(status: DataStatusDto): string {
  return status === "verified" ? "Đã kiểm chứng" : "Đang xác minh (tạm ẩn)";
}

/**
 * `SCR-07` About & Methodology View (`/gioi-thieu`):
 * - Uses `ArticleLayout` with `activeNav="about"` (0 desktop nav items underlined; mobile drawer highlights "Giới thiệu").
 * - Contains all 5 required sections & anchors (`#phuong-phap`, `#nguon-du-lieu`, `#pham-vi`, `#van-hoa`, `#lien-he`).
 * - Dynamically renders `rulesVersion`, `verifiedSolarRange` vs `supportedSolarRange`, `culturalAvailability`,
 *   published `sources`, `CULTURAL_DISCLAIMER_TEXT`, and server-injected `supportEmail` (`null` -> no fake email).
 */
export function AboutPageView({
  meta,
  vnToday,
  supportEmail = null,
  errorMessage,
}: AboutPageViewProps) {
  if (!meta) {
    return (
      <StatusErrorView
        kind="service-unavailable-503"
        vnToday={vnToday}
        title="Chưa thể tải thông tin giới thiệu và nguồn dữ liệu"
        message={
          errorMessage ??
          "Dữ liệu quy tắc lịch tạm thời chưa sẵn sàng. Bạn vui lòng thử lại sau ít phút."
        }
        retryHref="/gioi-thieu"
        headingId="lv-about-unavailable-title"
      />
    );
  }

  const breadcrumbs = buildAboutBreadcrumbs();
  const shellMeta: ShellMetaDto = {
    rulesVersion: meta.rulesVersion,
    supportedSolarRange: meta.supportedSolarRange,
    verifiedSolarRange: meta.verifiedSolarRange,
  };
  const publishedSources = meta.sources.filter((source) => source.status === "published");
  const supportedRangeText = `${meta.supportedSolarRange.minSolarYear}–${meta.supportedSolarRange.maxSolarYear}`;
  const verifiedRangeText = meta.verifiedSolarRange
    ? `${meta.verifiedSolarRange.minSolarYear}–${meta.verifiedSolarRange.maxSolarYear}`
    : null;

  return (
    <ArticleLayout
      pageId="about"
      activeNav="about"
      breadcrumbs={breadcrumbs}
      title="Giới thiệu Lịch Việt & Phương pháp tính lịch"
      lead="Minh bạch phương pháp tính lịch âm dương Việt Nam theo múi giờ chuẩn UTC+7, nguồn dữ liệu đối chiếu, phạm vi năm hỗ trợ và ranh giới dữ liệu văn hóa dân gian."
      eyebrow="Tài liệu minh bạch"
      tocLabel="Mục lục trang giới thiệu"
      tocItems={ABOUT_TOC_ITEMS}
      crossLink={{
        href: "/chinh-sach",
        label: "Chính sách dữ liệu, quyền riêng tư & miễn trừ trách nhiệm",
      }}
      vnToday={vnToday}
      meta={shellMeta}
    >
      <section
        id="phuong-phap"
        className="lv-article-section"
        aria-labelledby="lv-about-method-heading"
      >
        <div className="lv-article-section__title-row">
          <Compass
            size={20}
            strokeWidth={2}
            aria-hidden="true"
            className="lv-article-section__icon"
          />
          <h2 id="lv-about-method-heading" className="lv-article-section__heading">
            1. Phương pháp tính lịch
          </h2>
        </div>

        <div className="lv-article-section__prose">
          <p>
            Lịch Việt thực hiện quy đổi dương lịch và âm lịch Việt Nam bằng lõi tính toán thuần túy
            (tách biệt hoàn toàn khỏi giao diện và cơ sở dữ liệu) dựa trên tính toán thiên văn Mặt
            Trời và Mặt Trăng từ thư viện mã nguồn mở <code>astronomy-engine</code> (giấy phép MIT).
          </p>
          <ul className="lv-article-list">
            <li>
              <strong>Giao hội Sóc &amp; chuẩn múi giờ Việt Nam:</strong> Thời điểm Sóc (New Moon)
              và 24 Tiết khí được quy đổi trực tiếp sang ngày dân dụng theo múi giờ chuẩn{" "}
              <strong>{meta.timezone} (UTC+7)</strong>. Tuần lịch luôn bắt đầu từ{" "}
              <strong>Thứ Hai</strong>.
            </li>
            <li>
              <strong>Biểu diễn tháng nhuận âm lịch:</strong> Tháng nhuận được biểu diễn tường minh
              bằng thuộc tính logic <code>isLeapMonth: boolean</code> đi kèm số tháng{" "}
              <span className="lv-tabular">1..12</span>; hệ thống tuyệt đối <strong>không</strong>{" "}
              dùng <code>month = 13</code> và không tự ý nắn ngày dương lịch vô nghĩa (như{" "}
              <code>31/02</code>) sang tháng khác.
            </li>
            <li>
              <strong>Quy ước Can Chi, Tiết khí &amp; Giờ Hoàng đạo:</strong> Can Chi áp dụng theo{" "}
              <strong>Hệ A (vn-canchi-tet-lunar-v1)</strong> (đổi Can Chi năm tại Mùng 1 Tết Âm
              lịch); 24 Tiết khí tính theo kinh độ Mặt Trời ở <code>UTC+7</code>; 12 Giờ Hoàng đạo
              sử dụng mô hình <strong>H1-civil-day</strong> chia ngày dân dụng thành{" "}
              <span className="lv-tabular">13</span> phân đoạn từ{" "}
              <span className="lv-tabular">00:00</span> đến{" "}
              <span className="lv-tabular">24:00</span> (tách hai phần Giờ Tý đầu ngày và cuối
              ngày).
            </li>
          </ul>
        </div>
      </section>

      <section
        id="nguon-du-lieu"
        className="lv-article-section"
        aria-labelledby="lv-about-sources-heading"
      >
        <div className="lv-article-section__title-row">
          <Database
            size={20}
            strokeWidth={2}
            aria-hidden="true"
            className="lv-article-section__icon"
          />
          <h2 id="lv-about-sources-heading" className="lv-article-section__heading">
            2. Nguồn dữ liệu &amp; Phiên bản quy tắc
          </h2>
        </div>

        <div className="lv-article-section__prose">
          <p>
            Toàn bộ dữ liệu quy tắc ngày lễ, lịch nghỉ chính thức theo năm và cấu hình hiển thị được
            quản lý theo phiên bản công bố có chữ ký kiểm tra tính toàn vẹn.
          </p>
        </div>

        <dl className="lv-support-kv-grid">
          <div className="lv-support-kv-card">
            <dt className="lv-support-kv-card__term">Phiên bản quy tắc hiện hành</dt>
            <dd className="lv-support-kv-card__val lv-tabular">{meta.rulesVersion}</dd>
          </div>
          <div className="lv-support-kv-card">
            <dt className="lv-support-kv-card__term">Phiên bản lõi tính lịch</dt>
            <dd className="lv-support-kv-card__val lv-tabular">{meta.engineVersion}</dd>
          </div>
          <div className="lv-support-kv-card">
            <dt className="lv-support-kv-card__term">Trạng thái FR-07 (Dữ liệu văn hóa)</dt>
            <dd className="lv-support-kv-card__val">
              Can Chi: {getCulturalStatusLabel(meta.culturalAvailability.canChi)} · Tiết khí:{" "}
              {getCulturalStatusLabel(meta.culturalAvailability.solarTerm)} · Giờ Hoàng đạo:{" "}
              {getCulturalStatusLabel(meta.culturalAvailability.auspiciousHours)}
            </dd>
          </div>
        </dl>

        {publishedSources.length > 0 ? (
          <div className="lv-support-sources-wrap">
            <h3 className="lv-article-section__subheading">
              Danh mục nguồn đã kiểm duyệt (
              <span className="lv-tabular">{publishedSources.length}</span> nguồn)
            </h3>
            <ul className="lv-support-sources" role="list">
              {publishedSources.map((source) => {
                const safeHref = getSafeExternalUrl(source.referenceUrl);
                return (
                  <li key={source.sourceKey} className="lv-support-source-card">
                    <div className="lv-support-source-card__top">
                      <span className="lv-support-source-card__type">
                        {getRuleSourceTypeLabelVi(source.sourceType)}
                      </span>
                      <span className="lv-support-source-card__version lv-tabular">
                        Phiên bản: {source.version}
                      </span>
                    </div>

                    <p className="lv-support-source-card__title">{source.title}</p>

                    <p className="lv-support-source-card__meta">
                      <span>Đơn vị công bố: {source.publisher}</span>
                      <span> · Giấy phép/Phạm vi: {source.license}</span>
                      {source.reviewedAt ? (
                        <span className="lv-tabular"> · Rà soát: {source.reviewedAt}</span>
                      ) : null}
                    </p>

                    {safeHref ? (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="lv-support-source-card__link"
                      >
                        <span>Tham chiếu nguồn</span>
                        <ExternalLink size={14} strokeWidth={2} aria-hidden="true" />
                      </a>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <p className="lv-article-section__prose">
            Chưa có danh mục nguồn công bố cho phiên bản quy tắc hiện tại.
          </p>
        )}
      </section>

      <section id="pham-vi" className="lv-article-section" aria-labelledby="lv-about-range-heading">
        <span id="pham-vi-nam" className="lv-sr-only" aria-hidden="true" />
        <div className="lv-article-section__title-row">
          <CalendarRange
            size={20}
            strokeWidth={2}
            aria-hidden="true"
            className="lv-article-section__icon"
          />
          <h2 id="lv-about-range-heading" className="lv-article-section__heading">
            3. Phạm vi hỗ trợ &amp; Quy ước múi giờ
          </h2>
        </div>

        <div className="lv-support-range-cards">
          <div className="lv-support-range-card">
            <p className="lv-support-range-card__label">Phạm vi mục tiêu (Supported Range)</p>
            <p className="lv-support-range-card__value lv-tabular">{supportedRangeText}</p>
            <p className="lv-support-range-card__note">
              Khoảng năm dương lịch mà giao diện và các đường dẫn tra cứu chấp nhận xử lý.
            </p>
          </div>

          <div className="lv-support-range-card">
            <p className="lv-support-range-card__label">Phạm vi đã kiểm chứng (Verified Range)</p>
            <p className="lv-support-range-card__value lv-tabular">
              {verifiedRangeText ?? "Đang kiểm chứng"}
            </p>
            <p className="lv-support-range-card__note">
              {verifiedRangeText
                ? `Đã đối chiếu độc lập với bảng lịch thiên văn và tài liệu chuẩn trên dải ${verifiedRangeText}.`
                : "Đang trong quá trình đối chiếu fixture độc lập; hệ thống chưa công bố phạm vi kiểm chứng toàn phần."}
            </p>
          </div>
        </div>

        <div className="lv-article-section__prose">
          <p>
            <strong>Quy ước hồi tố UTC+7 (trước năm 1975):</strong> Hệ thống áp dụng thống nhất múi
            giờ chuẩn Việt Nam <code>Asia/Ho_Chi_Minh (UTC+7)</code> theo{" "}
            <strong>quy ước hồi tố</strong> cho các mốc thời gian lịch sử trước năm 1975. Đây là quy
            ước tính toán đồng nhất trên phần mềm, không cam kết tái hiện đầy đủ mọi thay đổi lịch
            pháp hoặc múi giờ hành chính theo từng thời kỳ lịch sử.
          </p>
        </div>
      </section>

      <section
        id="van-hoa"
        className="lv-article-section"
        aria-labelledby="lv-about-culture-heading"
      >
        <div className="lv-article-section__title-row">
          <Sparkles
            size={20}
            strokeWidth={2}
            aria-hidden="true"
            className="lv-article-section__icon"
          />
          <h2 id="lv-about-culture-heading" className="lv-article-section__heading">
            4. Văn hóa dân gian &amp; Tuyên bố miễn trừ
          </h2>
        </div>

        <div
          className="lv-support-disclaimer-box"
          role="note"
          aria-label="Tuyên bố văn hóa dân gian"
        >
          <BookOpen
            size={18}
            strokeWidth={2}
            aria-hidden="true"
            className="lv-support-disclaimer-box__icon"
          />
          <p className="lv-support-disclaimer-box__text">{CULTURAL_DISCLAIMER_TEXT}</p>
        </div>

        <div className="lv-article-section__prose">
          <p>
            Lịch Việt phân tách rạch ròi 3 lớp dữ liệu nhằm tránh nhầm lẫn giữa thông tin lịch pháp,
            pháp luật và văn hóa truyền thống:
          </p>
          <ul className="lv-article-list">
            <li>
              <strong>Dữ liệu lịch lõi (DATA-CORE):</strong> Ngày dương lịch, thứ trong tuần, ngày
              âm lịch và cờ tháng nhuận (<code>isLeapMonth</code>).
            </li>
            <li>
              <strong>Dữ liệu văn hóa dân gian (DATA-CULT):</strong> Can Chi, 24 Tiết khí và 12 Giờ
              Hoàng đạo/Hắc đạo. Từng thành phần chỉ hiển thị khi đã qua kiểm chứng nguồn (
              <span className="lv-tabular">
                Can Chi: {getCulturalStatusLabel(meta.culturalAvailability.canChi)}; Tiết khí:{" "}
                {getCulturalStatusLabel(meta.culturalAvailability.solarTerm)}; Giờ Hoàng đạo:{" "}
                {getCulturalStatusLabel(meta.culturalAvailability.auspiciousHours)}
              </span>
              ) và luôn mang tính tham khảo truyền thống.
            </li>
            <li>
              <strong>Ngày lễ &amp; lịch nghỉ chính thức theo pháp luật:</strong> Ngày nghỉ lễ hằng
              năm tuân theo Bộ luật Lao động và thông báo chính thức của cơ quan Nhà nước (
              <code>HolidayOverride</code>). Ngày làm việc bù hoặc hoán đổi được gắn nhãn riêng (
              <code>annotate-swap</code>); hệ thống không tự suy đoán lịch nghỉ bù khi chưa có văn
              bản công bố.
            </li>
          </ul>
        </div>
      </section>

      <section
        id="lien-he"
        className="lv-article-section"
        aria-labelledby="lv-about-contact-heading"
      >
        <div className="lv-article-section__title-row">
          <Mail size={20} strokeWidth={2} aria-hidden="true" className="lv-article-section__icon" />
          <h2 id="lv-about-contact-heading" className="lv-article-section__heading">
            5. Liên hệ &amp; Báo lỗi dữ liệu
          </h2>
        </div>

        <div className="lv-article-section__prose">
          {supportEmail ? (
            <p>
              Nếu bạn phát hiện sai lệch về ngày âm dương, ngày lễ hoặc nguồn văn bản, vui lòng gửi
              phản hồi qua email hỗ trợ chính thức:{" "}
              <a
                href={`mailto:${supportEmail}?subject=${encodeURIComponent(
                  `[Lịch Việt] Báo lỗi dữ liệu (${meta.rulesVersion})`,
                )}`}
                className="lv-article-inline-link"
              >
                {supportEmail}
              </a>
              .
            </p>
          ) : (
            <p>
              Kênh email tiếp nhận góp ý và báo lỗi dữ liệu chính thức hiện chưa được cấu hình và sẽ
              được công bố trước khi phát hành chính thức. Trong thời gian này, toàn bộ dữ liệu được
              rà soát theo danh mục nguồn công bố ở mục Nguồn dữ liệu.
            </p>
          )}

          <p>Để đội ngũ kỹ thuật kiểm chứng nhanh, khi báo lỗi bạn nên đính kèm:</p>
          <ul className="lv-article-list">
            <li>Đường dẫn (URL) trang ngày, tháng hoặc năm lễ đang xem.</li>
            <li>
              Ngày dương lịch hoặc ngày âm lịch (kèm thông tin có phải tháng nhuận hay không).
            </li>
            <li>
              Phiên bản quy tắc hiển thị ở cuối trang (hiện tại là{" "}
              <strong className="lv-tabular">{meta.rulesVersion}</strong>) và tài liệu đối chiếu nếu
              có.
            </li>
          </ul>

          <p>
            Chi tiết về quyền riêng tư và giới hạn trách nhiệm xem tại{" "}
            <Link href="/chinh-sach" className="lv-article-inline-link">
              Chính sách dữ liệu &amp; Quyền riêng tư
            </Link>
            .
          </p>
        </div>
      </section>
    </ArticleLayout>
  );
}
