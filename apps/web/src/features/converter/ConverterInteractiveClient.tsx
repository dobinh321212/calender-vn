"use client";

import type { LunarMonthsDto, SolarRangeDto } from "@/lib/calendar";
import { ConverterForm } from "./ConverterForm";
import { ConverterResultCard } from "./ConverterResultCard";

export interface ConverterInteractiveClientProps {
  readonly supportedRange: SolarRangeDto;
  readonly initialLunarMonths?: LunarMonthsDto | null;
}

/**
 * Client Island connecting `ConverterForm` with `ConverterResultCard` (`SCR-05`),
 * receiving preloaded `supportedRange` and current-year `LunarMonthsDto` from SSR.
 */
export function ConverterInteractiveClient({
  supportedRange,
  initialLunarMonths,
}: ConverterInteractiveClientProps) {
  return (
    <ConverterForm
      supportedRange={supportedRange}
      initialLunarMonths={initialLunarMonths}
      headingLevel={1}
      showMotif
      renderResult={(state, actions) => (
        <ConverterResultCard
          state={state}
          supportedRange={supportedRange}
          onRetry={actions.retry}
          onAdjustDate={actions.adjustDate}
        />
      )}
    />
  );
}
