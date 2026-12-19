export type AppNavKey =
  "today" | "month" | "year" | "converter" | "holidays" | "about" | "policy" | "none";

export interface SolarDateDto {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

export interface SolarRangeDto {
  readonly minSolarYear: number;
  readonly maxSolarYear: number;
}

export interface ShellMetaDto {
  readonly rulesVersion: string;
  readonly supportedSolarRange: SolarRangeDto;
  readonly verifiedSolarRange?: SolarRangeDto | null;
}

export interface BreadcrumbItem {
  readonly label: string;
  readonly href?: string;
}

export interface NavItemConfig {
  readonly id: Exclude<AppNavKey, "none">;
  readonly label: string;
  readonly href: string;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Builds the 5 primary MVP navigation links.
 * Uses canonical year/month URLs when `vnToday` is supplied by the server clock adapter.
 */
export function buildMvpNavItems(vnToday?: SolarDateDto): readonly NavItemConfig[] {
  const monthHref = vnToday ? `/lich-thang/${vnToday.year}/${pad2(vnToday.month)}` : "/lich-thang";
  const yearHref = vnToday ? `/lich-nam/${vnToday.year}` : "/lich-nam";

  return [
    { id: "today", label: "Hôm nay", href: "/" },
    { id: "month", label: "Lịch tháng", href: monthHref },
    { id: "year", label: "Lịch năm", href: yearHref },
    { id: "converter", label: "Đổi ngày", href: "/doi-ngay-am-duong" },
    { id: "holidays", label: "Ngày lễ", href: "/ngay-le" },
  ];
}

export const DRAWER_INFO_NAV_ITEMS: readonly NavItemConfig[] = [
  { id: "about", label: "Giới thiệu", href: "/gioi-thieu" },
  { id: "policy", label: "Chính sách", href: "/chinh-sach" },
];

export interface FooterLinkItem {
  readonly label: string;
  readonly href: string;
}

export const FOOTER_LINKS: readonly FooterLinkItem[] = [
  { label: "Giới thiệu", href: "/gioi-thieu" },
  { label: "Phương pháp & nguồn", href: "/gioi-thieu#nguon-du-lieu" },
  { label: "Chính sách", href: "/chinh-sach" },
  { label: "Báo lỗi dữ liệu", href: "/gioi-thieu#lien-he" },
];
