"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { useEffect, useRef, type RefObject } from "react";
import { BrandLogo } from "./BrandLogo";
import { handleDrawerKeyDown, setShellRegionsInert } from "./drawer-a11y";
import {
  buildMvpNavItems,
  DRAWER_INFO_NAV_ITEMS,
  type AppNavKey,
  type SolarDateDto,
} from "./types";

export interface MobileNavDrawerProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly activeNav: AppNavKey;
  readonly vnToday?: SolarDateDto;
  readonly triggerRef?: RefObject<HTMLButtonElement | null>;
}

/**
 * Accessible slide-over navigation drawer for < 1024px viewports (SCR-00).
 * Implements Escape close, Tab/Shift+Tab focus trap, background inert/scroll lock,
 * close-on-select, and focus restoration to the menu trigger button.
 */
export function MobileNavDrawer({
  isOpen,
  onClose,
  activeNav,
  vnToday,
  triggerRef,
}: MobileNavDrawerProps) {
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        triggerRef?.current?.focus();
      }
      return;
    }

    wasOpenRef.current = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const backgroundNodes = Array.from(
      document.querySelectorAll<HTMLElement>("[data-lv-shell-region]"),
    );
    setShellRegionsInert(backgroundNodes, true);

    const frameId = window.requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    const onKeyDown = (event: KeyboardEvent) => {
      const container = drawerRef.current;
      if (!container) {
        return;
      }
      handleDrawerKeyDown(event, {
        container,
        activeElement: document.activeElement as HTMLElement | null,
        onClose,
      });
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.cancelAnimationFrame(frameId);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      setShellRegionsInert(backgroundNodes, false);
    };
  }, [isOpen, onClose, triggerRef]);

  if (!isOpen) {
    return null;
  }

  const primaryItems = buildMvpNavItems(vnToday);

  return (
    <div
      className="lv-drawer-backdrop"
      id="lv-drawer-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={drawerRef}
        className="lv-drawer"
        id="lv-mobile-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lv-drawer-title"
      >
        <div className="lv-drawer__header">
          <BrandLogo variant="drawer" href={null} />
          <h2 id="lv-drawer-title" className="lv-sr-only">
            Menu điều hướng
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            className="lv-drawer__close"
            id="lv-drawer-close"
            aria-label="Đóng menu điều hướng"
            onClick={onClose}
          >
            <X size={22} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Menu di động">
          <ul className="lv-drawer__list" role="list">
            {primaryItems.map((item) => {
              const isCurrent = activeNav === item.id;
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="lv-drawer__link"
                    aria-current={isCurrent ? "page" : undefined}
                    onClick={onClose}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <hr className="lv-drawer__sep" />

          <ul className="lv-drawer__list" role="list">
            {DRAWER_INFO_NAV_ITEMS.map((item) => {
              const isCurrent = activeNav === item.id;
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="lv-drawer__link"
                    aria-current={isCurrent ? "page" : undefined}
                    onClick={onClose}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
