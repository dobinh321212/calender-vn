"use client";

import { useRef, type KeyboardEvent } from "react";

export interface SegmentedToggleOption<T extends string = string> {
  readonly value: T;
  readonly label: string;
}

export interface SegmentedToggleProps<T extends string = string> {
  readonly options: readonly SegmentedToggleOption<T>[];
  readonly value: T;
  readonly onChange: (nextValue: T) => void;
  readonly ariaLabel: string;
  readonly controlsId?: string;
  readonly idPrefix?: string;
  readonly className?: string;
}

/**
 * Computes next index for WAI-ARIA Tabs keyboard navigation
 * (`ArrowLeft`, `ArrowRight`, `Home`, `End`).
 */
export function resolveSegmentedToggleNextIndex(
  key: string,
  currentIndex: number,
  total: number,
): number | null {
  if (total <= 0) {
    return null;
  }

  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
      return (currentIndex + 1) % total;
    case "ArrowLeft":
    case "ArrowUp":
      return (currentIndex - 1 + total) % total;
    case "Home":
      return 0;
    case "End":
      return total - 1;
    default:
      return null;
  }
}

/**
 * Accessible segmented tab toggle (`role="tablist"` / `role="tab"` / `aria-selected`)
 * with `>= 44px` touch height and WAI-ARIA arrow-key switching.
 */
export function SegmentedToggle<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel,
  controlsId,
  idPrefix = "lv-seg",
  className,
}: SegmentedToggleProps<T>) {
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const nextIndex = resolveSegmentedToggleNextIndex(event.key, index, options.length);
    if (nextIndex === null) {
      return;
    }

    const nextOption = options[nextIndex];
    if (!nextOption) {
      return;
    }

    event.preventDefault();
    buttonRefs.current[nextIndex]?.focus();
    if (nextOption.value !== value) {
      onChange(nextOption.value);
    }
  };

  const classes = ["lv-segmented", className ?? ""].filter(Boolean).join(" ");

  return (
    <div className={classes} role="tablist" aria-label={ariaLabel}>
      {options.map((option, index) => {
        const isSelected = option.value === value;
        return (
          <button
            key={option.value}
            ref={(el) => {
              buttonRefs.current[index] = el;
            }}
            id={`${idPrefix}-tab-${option.value}`}
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-controls={controlsId}
            tabIndex={isSelected ? 0 : -1}
            className={`lv-segmented__tab${isSelected ? " lv-segmented__tab--active" : ""}`}
            onClick={() => {
              if (!isSelected) {
                onChange(option.value);
              }
            }}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
