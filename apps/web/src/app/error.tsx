"use client";

import { StatusErrorView } from "@/features/support";

export interface GlobalErrorProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

export default function GlobalError({ error: _error, reset }: GlobalErrorProps) {
  return <StatusErrorView kind="unexpected-500" onRetry={() => reset()} />;
}
