import Link from "next/link";
import type { BreadcrumbItem } from "./types";

export interface BreadcrumbProps {
  readonly items?: readonly BreadcrumbItem[];
  readonly hidden?: boolean;
}

/**
 * Semantic breadcrumb navigation (SCR-00).
 * Hidden on Home (SCR-01) and Error views (SCR-07) by passing `hidden` or omitting `items`.
 */
export function Breadcrumb({ items, hidden = false }: BreadcrumbProps) {
  if (hidden || !items || items.length === 0) {
    return null;
  }

  return (
    <nav className="lv-breadcrumb" aria-label="Breadcrumb">
      <ol className="lv-breadcrumb__list">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="lv-breadcrumb__item">
              {index > 0 ? <span aria-hidden="true">›</span> : null}
              {item.href && !isLast ? (
                <Link className="lv-breadcrumb__link" href={item.href}>
                  {item.label}
                </Link>
              ) : (
                <span className="lv-breadcrumb__current" aria-current="page">
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
