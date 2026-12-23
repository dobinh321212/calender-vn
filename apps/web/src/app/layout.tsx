import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import type { ReactNode } from "react";
import { resolveSiteUrl } from "@/lib/seo";
import "../styles/globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-be-vietnam-pro",
});

export const metadata: Metadata = {
  metadataBase: new URL(resolveSiteUrl()),
  title: "Lịch Việt — Tra cứu Lịch Vạn Niên Việt Nam",
  description:
    "Website tra cứu Lịch Vạn Niên Việt Nam theo chuẩn múi giờ Asia/Ho_Chi_Minh: lịch âm dương, lịch tháng, lịch năm, đổi ngày và ngày lễ.",
};

export const viewport: Viewport = {
  themeColor: "#F8F5EF",
  colorScheme: "light",
};

type RootLayoutProps = {
  readonly children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
