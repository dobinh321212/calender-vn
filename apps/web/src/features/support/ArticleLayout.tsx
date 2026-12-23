import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import type { ReactNode } from "react";
import {
  AppShell,
  type AppNavKey,
  type BreadcrumbItem,
  type ShellMetaDto,
} from "@/components/layout";
import type { SolarDateDto } from "@/lib/calendar";

export interface ArticleTocItem {
  readonly id: string;
  readonly label: string;
}

export interface ArticleCrossLink {
  readonly href: string;
  readonly label: string;
}

export interface ArticleLayoutProps {
  readonly pageId: "about" | "policy";
  readonly activeNav: Extract<AppNavKey, "about" | "policy" | "none">;
  readonly breadcrumbs: readonly BreadcrumbItem[];
  readonly title: string;
  readonly lead: string;
  readonly eyebrow?: string;
  readonly tocLabel: string;
  readonly tocItems: readonly ArticleTocItem[];
  readonly crossLink: ArticleCrossLink;
  readonly vnToday?: SolarDateDto;
  readonly meta?: ShellMetaDto;
  readonly children: ReactNode;
}

/**
 * Shared `SCR-07` documentation article layout for `/gioi-thieu` and `/chinh-sach`:
 * - Wraps `AppShell` with 2-level Breadcrumb, `max-width: 960px` card, and `max-width: 70ch` prose.
 * - Includes decorative `AST-MOTIF-01` hidden automatically `< 768px` via `.lv-motif`.
 * - Renders accessible in-page anchor TOC (`min-height: 44px`) and internal cross-link without external icons.
 */
export function ArticleLayout({
  pageId,
  activeNav,
  breadcrumbs,
  title,
  lead,
  eyebrow,
  tocLabel,
  tocItems,
  crossLink,
  vnToday,
  meta,
  children,
}: ArticleLayoutProps) {
  return (
    <AppShell activeNav={activeNav} breadcrumbs={breadcrumbs} vnToday={vnToday} meta={meta}>
      <article className="lv-article-card" data-lv-screen="SCR-07" data-lv-article={pageId}>
        <svg
          className="lv-motif lv-article-card__motif"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 80 80"
          width={80}
          height={80}
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <circle cx="58" cy="22" r="18" stroke="currentColor" strokeWidth="1" />
          <circle
            cx="58"
            cy="22"
            r="12"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <path d="M18 22C30 14 44 30 58 22" stroke="currentColor" strokeWidth="1" />
          <path d="M36 44C46 38 56 50 68 44" stroke="currentColor" strokeWidth="1" />
        </svg>

        <header className="lv-article-card__header">
          {eyebrow ? <p className="lv-article-card__eyebrow">{eyebrow}</p> : null}
          <h1 className="lv-article-card__title">{title}</h1>
          <p className="lv-article-card__lead">{lead}</p>

          {tocItems.length > 0 ? (
            <nav className="lv-article-toc" aria-label={tocLabel}>
              <span className="lv-article-toc__label">Mục lục:</span>
              <ul className="lv-article-toc__list" role="list">
                {tocItems.map((item) => (
                  <li key={item.id} className="lv-article-toc__item">
                    <a href={`#${item.id}`} className="lv-article-toc__link">
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </header>

        <div className="lv-article-card__body">{children}</div>

        <aside className="lv-article-crosslink" aria-label="Tài liệu liên quan">
          <Info
            size={18}
            strokeWidth={2}
            aria-hidden="true"
            className="lv-article-crosslink__icon"
          />
          <span className="lv-article-crosslink__prefix">Xem thêm:</span>
          <Link href={crossLink.href} className="lv-article-crosslink__anchor">
            <span>{crossLink.label}</span>
            <ArrowRight size={17} strokeWidth={2} aria-hidden="true" />
          </Link>
        </aside>
      </article>
    </AppShell>
  );
}
