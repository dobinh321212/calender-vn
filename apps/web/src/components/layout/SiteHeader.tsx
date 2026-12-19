"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrandLogo } from "./BrandLogo";
import { MobileNavDrawer } from "./MobileNavDrawer";
import { buildMvpNavItems, type AppNavKey, type SolarDateDto } from "./types";

export interface SiteHeaderProps {
  readonly activeNav: AppNavKey;
  readonly vnToday?: SolarDateDto;
}

/**
 * Responsive site header (SCR-00):
 * - Desktop (>= 1024px): BrandLogo + 5 MVP links with active underline & bold indicator.
 * - Mobile/Tablet (< 1024px): BrandLogo + quick "Đổi ngày" link + ☰ Menu button opening MobileNavDrawer.
 */
export function SiteHeader({ activeNav, vnToday }: SiteHeaderProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);

  const navItems = buildMvpNavItems(vnToday);

  const handleCloseDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      setIsDrawerOpen(false);
    }
  }, [pathname]);

  return (
    <>
      <header className="lv-header" data-lv-shell-region="header">
        <div className="lv-header__inner">
          <BrandLogo variant="header" href="/" />
          <div className="lv-header__divider" aria-hidden="true" />

          <nav className="lv-desktop-nav" aria-label="Điều hướng chính">
            <ul className="lv-desktop-nav__list" role="list">
              {navItems.map((item) => {
                const isCurrent = activeNav === item.id;
                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      className="lv-desktop-nav__link"
                      aria-current={isCurrent ? "page" : undefined}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="lv-mobile-actions">
            <Link
              href="/doi-ngay-am-duong"
              className="lv-mobile-quick-link"
              aria-current={activeNav === "converter" ? "page" : undefined}
            >
              Đổi ngày
            </Link>
            <button
              ref={triggerRef}
              type="button"
              id="lv-mobile-menu-trigger"
              className="lv-mobile-menu-btn"
              aria-expanded={isDrawerOpen}
              aria-controls="lv-mobile-drawer"
              aria-label="Mở menu điều hướng"
              onClick={() => setIsDrawerOpen(true)}
            >
              <Menu size={24} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <MobileNavDrawer
        isOpen={isDrawerOpen}
        onClose={handleCloseDrawer}
        activeNav={activeNav}
        vnToday={vnToday}
        triggerRef={triggerRef}
      />
    </>
  );
}
