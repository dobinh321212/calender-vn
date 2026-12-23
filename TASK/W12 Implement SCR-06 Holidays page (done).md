# W12 — Implement SCR-06 Holidays page

## 1. Thông tin chung
- **Phase:** W — Web Implementation (15 task)
- **Mục tiêu Phase:** Triển khai UI từng màn hình, shared components, SEO và security.
- **Status:** `done`
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W02,W03,C12,U09

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Year path, grouped list/filter, category, dates, source note, empty state, navigation.
- **Đầu ra (Deliverables):** `apps/web/src/app/ngay-le/; features/holidays/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] AC-06 pass, dates khớp engine, direct URL và filter usable.
- [x] không nhầm nghỉ lễ.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 5. Yêu cầu Tài nguyên UI/UX trước khi Code
- **Mockup / Design phụ thuộc:** Cần có thiết kế và ảnh mockup đã duyệt từ **U09 (SCR-06 Ngày lễ)**.
- **Hành động bắt buộc:** Khi bắt đầu task này, nếu chưa có ảnh/mockup hoặc asset đã duyệt từ Chủ dự án, **AI phải dừng lại hỏi Chủ dự án cung cấp/xác nhận** trước khi viết UI code.

## 6. Nhật ký & Kết quả nghiệm thu
- **Nghiệm thu (`DONE`, `2026-12-23`):** Independent Reviewer Agent (`bc62e659`) kiểm tra độc lập và xác nhận **`APPROVED`** (`0` Blocker/Major/Minor): `pnpm calendar:validate` exit `0`, `NODE_ENV=production pnpm check` exit `0` (`310/310` Engine tests, `177/177` Web tests gồm `14/14` `holidays-page.test.tsx`, `next build` thành công), `TZ=Asia/Ho_Chi_Minh` pass `177/177` Web tests, `0` `.env*` tracked, và live HTTP check (`307` `/ngay-le`, `200` `/ngay-le/2026` có `9441/TB-BNV` & `22/08` `annotate-swap`, `200` `?category=tradition` canonical sạch, `200` `/ngay-le/2027` có banner chưa có thông báo chính thức, `404` `SCR-07` cho `1900`/`abc`, `200`/`422` `/api/v1/calendar/holidays/[year]`). Mở khóa `W13`.
