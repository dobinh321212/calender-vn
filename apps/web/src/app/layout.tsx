import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../styles/globals.css";

export const metadata: Metadata = {
  title: "Lịch Việt — Foundation Workspace",
  description:
    "Nền tảng khởi tạo ứng dụng web Lịch Vạn Niên Việt Nam (Next.js Full-stack, TypeScript strict, MySQL, Docker-first).",
};

type RootLayoutProps = {
  readonly children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-[#F8F5EF] text-[#1F1A17] antialiased">{children}</body>
    </html>
  );
}
