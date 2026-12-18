# S12 — Thiết kế route, điều hướng và SEO

## 1. Thông tin chung
- **Phase:** S — System Design, Calendar Rules & Database Design (15 task)
- **Mục tiêu Phase:** Thiết kế kiến trúc, thuật toán/nguồn, data model, DB và API/route/cache trước code.
- **Status:** `done` (Reviewer Agent `APPROVED` ở vòng 1/3 — 2026-12-18)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** S06,S11

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Chốt URL date/month/year, query day, invalid/noncanonical route, canonical, sitemap index policy, metadata, SSR/SSG/ISR; xác định noindex staging và deep link.
- **Đầu ra (Deliverables):** `docs/design/routing-seo.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Route matrix đủ mỗi SCR, HTTP status và back/forward/reload.
- [x] không tạo mass thin pages hoặc dữ liệu giả.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 6. Nhật ký & Kết quả nghiệm thu
- **Trạng thái:** `done` (2026-12-18)
- **Vòng 1/3 (Reviewer `3e5ab7f2`):** `APPROVED` — xác nhận đạt 2/2 AC, ma trận route đầy đủ cho `SCR-00`–`SCR-07` + kỹ thuật, HTTP status (`200`/`307`/`308`/`404`/`422`/`500`/`503`), quy tắc `?day=DD` (`D-S12-02`), canonical `/ngay-le` (`D-S12-03`), SEO index chọn lọc 6 tầng (`D-S12-04`) chống mass thin pages, `<sitemapindex>` XML hợp lệ, staging `noindex` 4 lớp, không code/DB trước `G02`.
- **Đầu ra & Bằng chứng:** [docs/design/routing-seo.md](../docs/design/routing-seo.md), [docs/project/task-log.md](../docs/project/task-log.md)
