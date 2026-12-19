import type {
  CivilSolarDate,
  DateNavigationTarget,
  DateNavigatorMode,
  SolarYearBounds,
} from "@/lib/date";

export interface DateNavigatorHrefInput {
  readonly mode: DateNavigatorMode;
  readonly year: number;
  readonly month?: number;
  readonly day?: number;
}

export interface DateNavigatorProps {
  readonly mode: DateNavigatorMode;
  readonly vnToday: CivilSolarDate;
  readonly supportedRange?: SolarYearBounds;
  readonly selectedDate?: CivilSolarDate;
  readonly year?: number;
  readonly month?: number;
  readonly compact?: boolean;
  readonly currentLabel?: string;
  readonly prevHref?: string | null;
  readonly nextHref?: string | null;
  readonly todayHref?: string;
  readonly todayButtonLabel?: "Hôm nay" | "Tháng này" | "Năm nay";
  readonly hideTodayButton?: boolean;
  readonly defaultPickerOpen?: boolean;
  readonly ariaLabel?: string;
  readonly className?: string;
  readonly buildHref?: (input: DateNavigatorHrefInput) => string;
  readonly onNavigate?: (target: DateNavigationTarget) => void;
}
