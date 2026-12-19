import type { ReactNode } from "react";
import { Breadcrumb } from "./Breadcrumb";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import type { AppNavKey, BreadcrumbItem, ShellMetaDto, SolarDateDto } from "./types";

export interface AppShellProps {
  readonly activeNav: AppNavKey;
  readonly vnToday?: SolarDateDto;
  readonly meta?: ShellMetaDto;
  readonly breadcrumbs?: readonly BreadcrumbItem[];
  readonly hideBreadcrumb?: boolean;
  readonly children: ReactNode;
}

/**
 * Global responsive App Shell (SCR-00) wrapping SCR-01..SCR-07.
 * Provides skip link, header/mobile drawer, optional breadcrumb, <main>, and footer.
 */
export function AppShell({
  activeNav,
  vnToday,
  meta,
  breadcrumbs,
  hideBreadcrumb = false,
  children,
}: AppShellProps) {
  return (
    <div className="lv-shell">
      <a href="#main-content" className="lv-skip-link">
        Chuyển đến nội dung chính
      </a>

      <SiteHeader activeNav={activeNav} vnToday={vnToday} />

      <div className="lv-container" data-lv-shell-region="content">
        <Breadcrumb items={breadcrumbs} hidden={hideBreadcrumb} />
        <main id="main-content" tabIndex={-1} className="lv-main">
          {children}
        </main>
      </div>

      <SiteFooter meta={meta} />
    </div>
  );
}
