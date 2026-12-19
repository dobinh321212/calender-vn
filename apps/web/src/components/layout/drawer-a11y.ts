export interface FocusableElementLike {
  focus(): void;
  hasAttribute?(name: string): boolean;
  getAttribute?(name: string): string | null;
}

export interface FocusContainerLike<T extends FocusableElementLike = FocusableElementLike> {
  querySelectorAll(selector: string): Iterable<T>;
  contains?(node: unknown): boolean;
}

export interface DrawerKeyEventLike {
  key: string;
  shiftKey: boolean;
  preventDefault(): void;
}

export interface DrawerKeyHandlerOptions<T extends FocusableElementLike> {
  readonly container: FocusContainerLike<T>;
  readonly activeElement: T | null;
  readonly onClose: () => void;
}

export const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

/**
 * Returns keyboard-focusable descendants inside a drawer container.
 */
export function getFocusableElements<T extends FocusableElementLike>(
  container: FocusContainerLike<T>,
): T[] {
  const candidates = Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR));
  return candidates.filter((el) => {
    if (el.getAttribute && el.getAttribute("aria-hidden") === "true") {
      return false;
    }
    if (el.hasAttribute && el.hasAttribute("disabled")) {
      return false;
    }
    return true;
  });
}

/**
 * Handles Escape and Tab / Shift+Tab focus trapping inside the mobile drawer.
 * Returns true if the key event was handled.
 */
export function handleDrawerKeyDown<T extends FocusableElementLike>(
  event: DrawerKeyEventLike,
  options: DrawerKeyHandlerOptions<T>,
): boolean {
  if (event.key === "Escape") {
    event.preventDefault();
    options.onClose();
    return true;
  }

  if (event.key !== "Tab") {
    return false;
  }

  const focusables = getFocusableElements(options.container);
  const first = focusables.at(0);
  const last = focusables.at(-1);
  if (!first || !last) {
    event.preventDefault();
    return true;
  }
  const isInside =
    options.activeElement !== null &&
    (options.container.contains
      ? options.container.contains(options.activeElement)
      : focusables.includes(options.activeElement));

  if (event.shiftKey) {
    if (!isInside || options.activeElement === first) {
      event.preventDefault();
      last.focus();
      return true;
    }
    return false;
  }

  if (!isInside || options.activeElement === last) {
    event.preventDefault();
    first.focus();
    return true;
  }

  return false;
}

export interface InertTargetLike {
  inert?: boolean;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
}

/**
 * Toggles `inert` and `aria-hidden` on background shell regions while the modal drawer is open.
 */
export function setShellRegionsInert(targets: readonly InertTargetLike[], isOpen: boolean): void {
  for (const target of targets) {
    if (isOpen) {
      target.inert = true;
      target.setAttribute("aria-hidden", "true");
    } else {
      target.inert = false;
      target.removeAttribute("aria-hidden");
    }
  }
}
