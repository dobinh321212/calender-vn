import type { Metadata } from "next";
import { StatusErrorView } from "@/features/support";

export const metadata: Metadata = {
  title: "Không tìm thấy trang hoặc ngày — Lịch Việt",
  description:
    "Đường dẫn hoặc ngày bạn yêu cầu không tồn tại trên Lịch Việt. Vui lòng quay về Hôm nay, Xem Lịch tháng hoặc Đổi ngày âm dương.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return <StatusErrorView kind="not-found-404" />;
}
