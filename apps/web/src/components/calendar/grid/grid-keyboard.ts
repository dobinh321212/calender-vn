/**
 * Pure keyboard navigation & roving-tabindex helpers for the 7-column calendar
 * matrix (`SCR-03` MonthGrid & `SCR-01` CompactMonthGrid).
 *
 * Invariants:
 * - Fixed Monday week start (`T2`..`CN`); ONLY `CN` (`weekday === 7`) is weekend.
 * - Boundary-disabled cells (`isBoundaryDisabled || !isInSupportedRange || lunar === null`)
 *   are never focusable targets.
 */

import {
  sameSolarDateDto,
  type MonthCellDto,
  type SolarDateDto,
  type WeekdayDto,
} from "@/lib/calendar";

export interface GridWeekdayHeader {
  readonly weekday: WeekdayDto;
  readonly shortLabel: string;
  readonly fullLabel: string;
  readonly isWeekend: boolean;
}

/**
 * Fixed 7-column weekday headers starting Monday (`T2`) through Sunday (`CN`).
 * Saturday (`T7`) intentionally has `isWeekend: false` (`U06` / `U07`).
 */
export const GRID_WEEKDAY_HEADERS: readonly GridWeekdayHeader[] = Object.freeze([
  { weekday: 1, shortLabel: "T2", fullLabel: "Thứ Hai", isWeekend: false },
  { weekday: 2, shortLabel: "T3", fullLabel: "Thứ Ba", isWeekend: false },
  { weekday: 3, shortLabel: "T4", fullLabel: "Thứ Tư", isWeekend: false },
  { weekday: 4, shortLabel: "T5", fullLabel: "Thứ Năm", isWeekend: false },
  { weekday: 5, shortLabel: "T6", fullLabel: "Thứ Sáu", isWeekend: false },
  { weekday: 6, shortLabel: "T7", fullLabel: "Thứ Bảy", isWeekend: false },
  { weekday: 7, shortLabel: "CN", fullLabel: "Chủ Nhật", isWeekend: true },
]);

export type GridBoundaryAction = "prev-month" | "next-month" | null;

export interface GridKeyboardNavigationResult {
  readonly nextIndex: number;
  readonly boundaryAction: GridBoundaryAction;
  readonly handled: boolean;
}

export function isCellFocusable(cell: MonthCellDto | undefined): boolean {
  if (!cell) {
    return false;
  }
  return !cell.isBoundaryDisabled && cell.isInSupportedRange && cell.lunar !== null;
}

/**
 * Determines which single cell receives `tabIndex={0}` for roving tabindex:
 * 1) `selectedDate` (if present and focusable)
 * 2) `todaySolar` in current month (if present and focusable)
 * 3) first focusable `isCurrentMonth` cell
 * 4) first focusable cell overall, or `-1` if none
 */
export function resolveInitialGridFocusIndex(
  cells: readonly MonthCellDto[],
  selectedDate?: SolarDateDto | null,
  todaySolar?: SolarDateDto | null,
): number {
  if (cells.length === 0) {
    return -1;
  }

  if (selectedDate) {
    const selectedIdx = cells.findIndex(
      (cell) => sameSolarDateDto(cell.solar, selectedDate) && isCellFocusable(cell),
    );
    if (selectedIdx >= 0) {
      return selectedIdx;
    }
  }

  if (todaySolar) {
    const todayIdx = cells.findIndex(
      (cell) =>
        cell.isCurrentMonth && sameSolarDateDto(cell.solar, todaySolar) && isCellFocusable(cell),
    );
    if (todayIdx >= 0) {
      return todayIdx;
    }
  }

  const firstInMonthIdx = cells.findIndex((cell) => cell.isCurrentMonth && isCellFocusable(cell));
  if (firstInMonthIdx >= 0) {
    return firstInMonthIdx;
  }

  return cells.findIndex((cell) => isCellFocusable(cell));
}

function findNextFocusableInStep(
  cells: readonly MonthCellDto[],
  startIndex: number,
  step: number,
  limitInclusive: number,
): number {
  let cursor = startIndex;
  while (step > 0 ? cursor <= limitInclusive : cursor >= limitInclusive) {
    if (isCellFocusable(cells[cursor])) {
      return cursor;
    }
    cursor += step;
  }
  return -1;
}

/**
 * Computes the next focusable cell index in a 7-column grid for keyboard events
 * (`ArrowLeft`, `ArrowRight`, `ArrowUp`, `ArrowDown`, `Home`, `End`, `PageUp`, `PageDown`).
 */
export function getNextGridFocusIndex(
  cells: readonly MonthCellDto[],
  currentIndex: number,
  key: string,
  columns = 7,
): GridKeyboardNavigationResult {
  if (cells.length === 0 || currentIndex < 0 || currentIndex >= cells.length) {
    return { nextIndex: currentIndex, boundaryAction: null, handled: false };
  }

  const safeCols = Math.max(1, columns);
  const lastIndex = cells.length - 1;

  switch (key) {
    case "ArrowLeft": {
      if (currentIndex === 0) {
        return { nextIndex: currentIndex, boundaryAction: "prev-month", handled: true };
      }
      const next = findNextFocusableInStep(cells, currentIndex - 1, -1, 0);
      if (next >= 0) {
        return { nextIndex: next, boundaryAction: null, handled: true };
      }
      return { nextIndex: currentIndex, boundaryAction: "prev-month", handled: true };
    }

    case "ArrowRight": {
      if (currentIndex === lastIndex) {
        return { nextIndex: currentIndex, boundaryAction: "next-month", handled: true };
      }
      const next = findNextFocusableInStep(cells, currentIndex + 1, 1, lastIndex);
      if (next >= 0) {
        return { nextIndex: next, boundaryAction: null, handled: true };
      }
      return { nextIndex: currentIndex, boundaryAction: "next-month", handled: true };
    }

    case "ArrowUp": {
      const target = currentIndex - safeCols;
      if (target < 0) {
        return { nextIndex: currentIndex, boundaryAction: "prev-month", handled: true };
      }
      const next = findNextFocusableInStep(cells, target, -safeCols, 0);
      if (next >= 0) {
        return { nextIndex: next, boundaryAction: null, handled: true };
      }
      return { nextIndex: currentIndex, boundaryAction: "prev-month", handled: true };
    }

    case "ArrowDown": {
      const target = currentIndex + safeCols;
      if (target > lastIndex) {
        return { nextIndex: currentIndex, boundaryAction: "next-month", handled: true };
      }
      const next = findNextFocusableInStep(cells, target, safeCols, lastIndex);
      if (next >= 0) {
        return { nextIndex: next, boundaryAction: null, handled: true };
      }
      return { nextIndex: currentIndex, boundaryAction: "next-month", handled: true };
    }

    case "Home": {
      const rowStart = Math.floor(currentIndex / safeCols) * safeCols;
      const rowEnd = Math.min(lastIndex, rowStart + safeCols - 1);
      const next = findNextFocusableInStep(cells, rowStart, 1, rowEnd);
      return {
        nextIndex: next >= 0 ? next : currentIndex,
        boundaryAction: null,
        handled: true,
      };
    }

    case "End": {
      const rowStart = Math.floor(currentIndex / safeCols) * safeCols;
      const rowEnd = Math.min(lastIndex, rowStart + safeCols - 1);
      const next = findNextFocusableInStep(cells, rowEnd, -1, rowStart);
      return {
        nextIndex: next >= 0 ? next : currentIndex,
        boundaryAction: null,
        handled: true,
      };
    }

    case "PageUp":
      return { nextIndex: currentIndex, boundaryAction: "prev-month", handled: true };

    case "PageDown":
      return { nextIndex: currentIndex, boundaryAction: "next-month", handled: true };

    default:
      return { nextIndex: currentIndex, boundaryAction: null, handled: false };
  }
}
