import Link from "next/link";

export interface BrandLogoProps {
  readonly variant?: "header" | "drawer" | "footer";
  readonly href?: string | null;
}

/**
 * Unified Lịch Việt brand mark (AST-BRAND-01: calendar sheet + crescent moon).
 * Never wraps the wordmark in <h1> so pages retain a single semantic <h1>.
 */
export function BrandLogo({ variant = "header", href = "/" }: BrandLogoProps) {
  const iconSize = variant === "header" ? 32 : 28;
  const content = (
    <>
      <svg
        className="lv-brand__svg"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 32 32"
        width={iconSize}
        height={iconSize}
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <rect x="9" y="2.5" width="3" height="5" rx="1.5" fill="#A52B33" />
        <rect x="20" y="2.5" width="3" height="5" rx="1.5" fill="#A52B33" />
        <rect x="4" y="5.5" width="24" height="23" rx="4.5" fill="#A52B33" />
        <path
          d="M4 10C4 7.51472 6.01472 5.5 8.5 5.5H23.5C25.9853 5.5 28 7.51472 28 10V11.5H4V10Z"
          fill="#84232A"
        />
        <path
          d="M18.2 14.5C15.1072 14.5 12.6 17.0072 12.6 20.1C12.6 23.1928 15.1072 25.7 18.2 25.7C19.62 25.7 20.916 25.171 21.903 24.299C20.986 24.621 19.991 24.797 18.953 24.797C15.86 24.797 13.353 22.29 13.353 19.197C13.353 17.326 14.271 15.669 15.68 14.649C16.469 14.551 17.323 14.5 18.2 14.5Z"
          fill="#FFFFFF"
        />
        <circle cx="20.8" cy="18.2" r="1.2" fill="#FFFFFF" />
      </svg>
      <span>Lịch Việt</span>
    </>
  );

  if (href === null) {
    return <span className="lv-brand">{content}</span>;
  }

  return (
    <Link className="lv-brand" href={href} aria-label="Lịch Việt — Về trang chủ Hôm nay">
      {content}
    </Link>
  );
}
