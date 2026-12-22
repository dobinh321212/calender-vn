"use client";

import { Check, Copy } from "lucide-react";
import { useCallback, useState } from "react";

export interface CopyLinkButtonProps {
  readonly canonicalUrl: string;
  readonly label?: string;
  readonly className?: string;
}

type CopyStatus = "idle" | "copied" | "fallback";

function resolveAbsoluteUrl(urlOrPath: string): string {
  if (/^https?:\/\//i.test(urlOrPath)) {
    return urlOrPath;
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return new URL(urlOrPath, window.location.origin).toString();
  }
  return urlOrPath;
}

/**
 * Accessible copy-canonical-URL button (`>= 44px` touch target) with
 * `aria-live="polite"` status feedback and manual readonly fallback input
 * when `navigator.clipboard` is unavailable or blocked.
 */
export function CopyLinkButton({
  canonicalUrl,
  label = "Sao chép liên kết",
  className,
}: CopyLinkButtonProps) {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const [resolvedFallbackUrl, setResolvedFallbackUrl] = useState(canonicalUrl);

  const handleCopy = useCallback(async () => {
    const targetUrl = resolveAbsoluteUrl(canonicalUrl);
    setResolvedFallbackUrl(targetUrl);

    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      setStatus("fallback");
      return;
    }

    try {
      await navigator.clipboard.writeText(targetUrl);
      setStatus("copied");
    } catch {
      setStatus("fallback");
    }
  }, [canonicalUrl]);

  const wrapperClasses = ["lv-copy-link", className ?? ""].filter(Boolean).join(" ");

  return (
    <div className={wrapperClasses}>
      <button
        type="button"
        onClick={() => void handleCopy()}
        className="lv-btn lv-btn--secondary lv-copy-link__btn"
        aria-label={`${label}: ${canonicalUrl}`}
      >
        {status === "copied" ? (
          <Check size={16} strokeWidth={2.2} aria-hidden="true" />
        ) : (
          <Copy size={16} strokeWidth={2} aria-hidden="true" />
        )}
        <span>{label}</span>
      </button>

      <div aria-live="polite" className="lv-copy-link__live">
        {status === "copied" ? (
          <span className="lv-copy-link__status lv-copy-link__status--success">
            Đã sao chép liên kết
          </span>
        ) : null}

        {status === "fallback" ? (
          <div className="lv-copy-link__fallback">
            <span className="lv-copy-link__status lv-copy-link__status--warning">
              Không thể sao chép tự động. Bạn có thể sao chép liên kết bên dưới:
            </span>
            <input
              type="text"
              readOnly
              value={resolvedFallbackUrl}
              aria-label="Liên kết ngày cần sao chép"
              className="lv-copy-link__input lv-tabular"
              onFocus={(event) => event.currentTarget.select()}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
