import Link from "next/link";
import { BrandLogo } from "./BrandLogo";
import { FOOTER_LINKS, type ShellMetaDto } from "./types";

export interface SiteFooterProps {
  readonly meta?: ShellMetaDto;
}

function formatRangeSummary(meta: ShellMetaDto): string {
  if (meta.verifiedSolarRange) {
    return `${meta.verifiedSolarRange.minSolarYear}–${meta.verifiedSolarRange.maxSolarYear}`;
  }
  return `${meta.supportedSolarRange.minSolarYear}–${meta.supportedSolarRange.maxSolarYear} (đang kiểm chứng)`;
}

/**
 * Responsive site footer (SCR-00) shared across Desktop and Mobile.
 * Displays BrandLogo, 4 transparency links, cultural disclaimer, and dynamic rulesVersion/range metadata.
 */
export function SiteFooter({ meta }: SiteFooterProps) {
  return (
    <footer className="lv-footer" data-lv-shell-region="footer">
      <div className="lv-footer__inner">
        <div className="lv-footer__top">
          <BrandLogo variant="footer" href="/" />
          <nav className="lv-footer__nav" aria-label="Liên kết thông tin và chính sách">
            {FOOTER_LINKS.map((link) => (
              <Link key={link.href} className="lv-footer__link" href={link.href}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="lv-footer__meta">
          <span>
            Nội dung văn hóa dân gian (Can Chi, tiết khí, giờ tốt) chỉ mang tính tham khảo.
          </span>
          {meta ? (
            <span className="lv-tabular">
              Phiên bản quy tắc: {meta.rulesVersion} · Phạm vi: {formatRangeSummary(meta)}
            </span>
          ) : (
            <span>Thông tin phiên bản quy tắc được đồng bộ từ cấu hình hệ thống.</span>
          )}
        </div>
      </div>
    </footer>
  );
}
