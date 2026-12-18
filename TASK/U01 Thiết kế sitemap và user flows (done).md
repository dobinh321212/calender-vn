# U01 — Thiết kế sitemap và user flows

## 1. Thông tin chung
- **Phase:** U — UI/UX Design từng màn hình (13 task)
- **Mục tiêu Phase:** Thiết kế riêng từng màn hình, desktop và mobile browser; prototype + component + state matrix.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** A03,A04,S12

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Vẽ information architecture, header/footer, luồng Hôm nay → tháng → ngày, năm → tháng, converter hai chiều, lễ → ngày, lỗi → recovery.
- **Đầu ra (Deliverables):** `docs/02-ui-ux-design.md; docs/design/flows.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Mọi FR P0 có đường vào/ra, deep link, keyboard/error recovery.
- [x] không có menu P1/P2 chưa hoạt động.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 6. Nhật ký & Kết quả nghiệm thu
- **Trạng thái:** `DONE` (2026-12-18 — **Reviewer Agent [`dc5edebf`] đã `APPROVED` vòng 1/3**, đạt 2/2 AC; Coordinator đánh dấu `DONE` và mở `U02` chờ Chủ dự án chọn concept & tạo/duyệt hình ảnh UI). *(Ghi chú minor của Reviewer về đồng bộ anchor `/gioi-thieu#nguon-du-lieu` sẽ xử lý khi thiết kế `U10`.)*
- **Đầu ra đã tạo:**
  - [docs/02-ui-ux-design.md](../docs/02-ui-ux-design.md)
  - [docs/design/flows.md](../docs/design/flows.md)
- **Tóm tắt thực hiện:**
  - Hoàn thiện Kiến trúc Thông tin (IA), Sitemap MVP (`SCR-00`–`SCR-07`), cấu trúc Header Desktop (`>= 1024px`), Mobile Top Bar + Accessible Drawer (`360px`–`1023px`), Breadcrumb đồng bộ `BreadcrumbList`, Footer minh bạch nguồn & `rulesVersion`, và Ma trận Vào/Ra cho toàn bộ `FR P0` (`FR-01`–`FR-07`, `FR-12` Light Mode, `SCR-07`).
  - Đặc tả đầy đủ `UX-F01`–`UX-F08` (Hôm nay `/`, Lịch ngày, Hôm nay → Lịch tháng → Lịch ngày, Lịch năm → Lịch tháng, Đổi ngày Dương ↔ Âm gồm `isLeapMonth`, Ngày lễ → Lịch ngày, và Lỗi → Phục hồi), quy tắc History `push` vs `replace`, Keyboard/Focus order và Ma trận Truy vết.
  - Khóa cứng không có link/menu `P1`–`P3` (`FR-08`–`FR-16`) trong điều hướng MVP; không bịa dữ liệu âm lịch/Can Chi/ngày nghỉ; không viết production code trước `G02`.
