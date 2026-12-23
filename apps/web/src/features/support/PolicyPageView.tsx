import Link from "next/link";
import { FileCheck2, Lock, Mail, Scale } from "lucide-react";
import type { BreadcrumbItem, ShellMetaDto } from "@/components/layout";
import { CULTURAL_DISCLAIMER_TEXT, type CalendarMetaDto, type SolarDateDto } from "@/lib/calendar";
import { ArticleLayout, type ArticleTocItem } from "./ArticleLayout";

export interface PolicyPageViewProps {
  readonly meta?: CalendarMetaDto | null;
  readonly vnToday?: SolarDateDto;
  readonly supportEmail?: string | null;
}

export const POLICY_TOC_ITEMS: readonly ArticleTocItem[] = [
  { id: "quyen-rieng-tu", label: "Quyền riêng tư" },
  { id: "du-lieu-nhat-ky", label: "Dữ liệu & Nhật ký" },
  { id: "mien-tru-trach-nhiem", label: "Miễn trừ trách nhiệm" },
  { id: "lien-he-chinh-sach", label: "Liên hệ chính sách" },
];

/**
 * Builds the 2-level breadcrumb trail for `/chinh-sach` matching `BreadcrumbList` JSON-LD 1:1.
 */
export function buildPolicyBreadcrumbs(): readonly BreadcrumbItem[] {
  return [{ label: "Trang chủ", href: "/" }, { label: "Chính sách & Quyền riêng tư" }];
}

/**
 * `SCR-07` Privacy & Disclaimer Policy View (`/chinh-sach`):
 * - Shares `ArticleLayout` with `/gioi-thieu` and sets `activeNav="policy"`.
 * - Every TOC item in `POLICY_TOC_ITEMS` maps 1:1 to a section `id` (`DEF-G02-05`).
 * - Truthfully reflects MVP Privacy-by-Design (no user accounts, zero PII, no 3rd-party ad/tracking).
 */
export function PolicyPageView({ meta = null, vnToday, supportEmail = null }: PolicyPageViewProps) {
  const breadcrumbs = buildPolicyBreadcrumbs();
  const shellMeta: ShellMetaDto | undefined = meta
    ? {
        rulesVersion: meta.rulesVersion,
        supportedSolarRange: meta.supportedSolarRange,
        verifiedSolarRange: meta.verifiedSolarRange,
      }
    : undefined;

  return (
    <ArticleLayout
      pageId="policy"
      activeNav="policy"
      breadcrumbs={breadcrumbs}
      title="Chính sách dữ liệu, quyền riêng tư & miễn trừ trách nhiệm"
      lead="Cam kết không thu thập dữ liệu cá nhân, chỉ sử dụng dữ liệu tham chiếu công khai và công bố rõ phạm vi trách nhiệm đối với nội dung lịch văn hóa."
      eyebrow="Chính sách vận hành"
      tocLabel="Mục lục trang chính sách"
      tocItems={POLICY_TOC_ITEMS}
      crossLink={{
        href: "/gioi-thieu",
        label: "Giới thiệu phương pháp tính lịch & Nguồn dữ liệu",
      }}
      vnToday={vnToday}
      meta={shellMeta}
    >
      <section
        id="quyen-rieng-tu"
        className="lv-article-section"
        aria-labelledby="lv-policy-privacy-heading"
      >
        <div className="lv-article-section__title-row">
          <Lock size={20} strokeWidth={2} aria-hidden="true" className="lv-article-section__icon" />
          <h2 id="lv-policy-privacy-heading" className="lv-article-section__heading">
            1. Quyền riêng tư &amp; Không thu thập dữ liệu cá nhân
          </h2>
        </div>

        <div className="lv-article-section__prose">
          <p>
            Lịch Việt được xây dựng theo nguyên tắc tối giản quyền riêng tư (Privacy-by-Design) cho
            phiên bản tra cứu công khai:
          </p>
          <ul className="lv-article-list">
            <li>
              <strong>Không tạo tài khoản người dùng:</strong> Website không yêu cầu đăng ký, đăng
              nhập hay cung cấp họ tên, số điện thoại, vị trí GPS hoặc thông tin cá nhân (PII).
            </li>
            <li>
              <strong>Không lưu lịch sử tra cứu cá nhân:</strong> Các ngày bạn xem hoặc chuyển đổi
              âm dương không được lưu hồ sơ theo dõi người dùng trên cơ sở dữ liệu hay bộ nhớ trình
              duyệt nhằm mục đích định danh.
            </li>
            <li>
              <strong>Không quảng cáo &amp; không tracking bên thứ ba:</strong> Hệ thống không nhúng
              mạng quảng cáo, pixel theo dõi hành vi chéo trang hoặc SDK phân tích thu thập dữ liệu
              cá nhân.
            </li>
          </ul>
        </div>
      </section>

      <section
        id="du-lieu-nhat-ky"
        className="lv-article-section"
        aria-labelledby="lv-policy-data-heading"
      >
        <div className="lv-article-section__title-row">
          <FileCheck2
            size={20}
            strokeWidth={2}
            aria-hidden="true"
            className="lv-article-section__icon"
          />
          <h2 id="lv-policy-data-heading" className="lv-article-section__heading">
            2. Dữ liệu tham chiếu &amp; Nhật ký kỹ thuật tối thiểu
          </h2>
        </div>

        <div className="lv-article-section__prose">
          <p>
            Mọi dữ liệu hiển thị trên website đều xuất phát từ dữ liệu tham chiếu công khai (
            <code>DATA-REF</code>: văn bản pháp luật, thông báo nghỉ lễ của cơ quan Nhà nước, bảng
            thiên văn đối chiếu và tài liệu lịch pháp) kết hợp tính toán thuần túy phía máy chủ.
          </p>
          <ul className="lv-article-list">
            <li>
              <strong>Nhật ký kỹ thuật bảo mật &amp; vận hành:</strong> Máy chủ chỉ ghi nhận thông
              tin kỹ thuật tối thiểu (mã tham chiếu <code>requestId</code>, mã trạng thái HTTP,
              đường dẫn chuẩn hóa) để phát hiện gián đoạn dịch vụ và chống lạm dụng lưu lượng.
            </li>
            <li>
              <strong>Ẩn danh địa chỉ mạng &amp; không lưu thông tin nhạy cảm:</strong> Nhật ký tầng
              biên không lưu payload cá nhân, che bớt phần định danh địa chỉ IP và tự động xoay vòng
              xóa định kỳ ngắn hạn.
            </li>
          </ul>
        </div>
      </section>

      <section
        id="mien-tru-trach-nhiem"
        className="lv-article-section"
        aria-labelledby="lv-policy-disclaimer-heading"
      >
        <div className="lv-article-section__title-row">
          <Scale
            size={20}
            strokeWidth={2}
            aria-hidden="true"
            className="lv-article-section__icon"
          />
          <h2 id="lv-policy-disclaimer-heading" className="lv-article-section__heading">
            3. Miễn trừ trách nhiệm dữ liệu văn hóa &amp; ngày nghỉ lễ
          </h2>
        </div>

        <div
          className="lv-support-disclaimer-box"
          role="note"
          aria-label="Lưu ý miễn trừ trách nhiệm"
        >
          <p className="lv-support-disclaimer-box__text">{CULTURAL_DISCLAIMER_TEXT}</p>
        </div>

        <div className="lv-article-section__prose">
          <ul className="lv-article-list">
            <li>
              <strong>Nội dung văn hóa dân gian:</strong> Thông tin Can Chi, tiết khí và giờ Hoàng
              đạo/Hắc đạo chỉ mang tính tham khảo văn hóa truyền thống, không phải tư vấn pháp lý,
              tài chính, y tế hay cam kết kết quả cho bất kỳ quyết định cá nhân nào.
            </li>
            <li>
              <strong>Lịch nghỉ lễ, nghỉ bù và hoán đổi:</strong> Lịch Việt tổng hợp ngày lễ theo Bộ
              luật Lao động và thông báo chính thức đã ban hành; các ngày nghỉ bù hoặc hoán đổi chỉ
              mang tính thông tin đối chiếu theo nguồn dẫn. Trong mọi trường hợp áp dụng hành chính
              hoặc lao động, vui lòng căn cứ văn bản quy phạm pháp luật gốc hoặc thông báo chính
              thức của cơ quan Nhà nước và đơn vị sử dụng lao động.
            </li>
          </ul>
        </div>
      </section>

      <section
        id="lien-he-chinh-sach"
        className="lv-article-section"
        aria-labelledby="lv-policy-contact-heading"
      >
        <div className="lv-article-section__title-row">
          <Mail size={20} strokeWidth={2} aria-hidden="true" className="lv-article-section__icon" />
          <h2 id="lv-policy-contact-heading" className="lv-article-section__heading">
            4. Liên hệ về chính sách
          </h2>
        </div>

        <div className="lv-article-section__prose">
          {supportEmail ? (
            <p>
              Mọi thắc mắc liên quan đến chính sách dữ liệu, bản quyền nguồn hoặc báo lỗi kỹ thuật
              xin gửi về địa chỉ:{" "}
              <a
                href={`mailto:${supportEmail}?subject=${encodeURIComponent(
                  "[Lịch Việt] Liên hệ về chính sách & dữ liệu",
                )}`}
                className="lv-article-inline-link"
              >
                {supportEmail}
              </a>
              .
            </p>
          ) : (
            <p>
              Địa chỉ email hỗ trợ chính thức sẽ được công bố trước khi phát hành chính thức. Bạn có
              thể theo dõi thông tin cập nhật kênh tiếp nhận tại mục{" "}
              <Link href="/gioi-thieu#lien-he" className="lv-article-inline-link">
                Liên hệ &amp; Báo lỗi dữ liệu
              </Link>
              .
            </p>
          )}

          {meta ? (
            <p>
              Phiên bản quy tắc dữ liệu đang áp dụng:{" "}
              <strong className="lv-tabular">{meta.rulesVersion}</strong>.
            </p>
          ) : null}
        </div>
      </section>
    </ArticleLayout>
  );
}
