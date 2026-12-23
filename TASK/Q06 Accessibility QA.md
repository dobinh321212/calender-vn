# Q06 — Accessibility QA

## 1. Thông tin chung
- **Phase:** Q — Quality Assurance & UAT Preparation (9 task)
- **Mục tiêu Phase:** Kiểm thử chức năng, dữ liệu, giao diện, accessibility, SEO, bảo mật và regression.
- **Status:** `inprogress` (`IN_PROGRESS`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** Q05

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Scan + manual keyboard, focus, screen-reader labels, contrast, touch target, semantic, reduced motion, 200% zoom.
- **Đầu ra (Deliverables):** `docs/test/reports/a11y.md; automated findings`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [ ] TC-014/015/016/022 pass theo scope.
- [ ] các lỗi accessibility nghiêm trọng fixed.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-23`): Dependencies `Q05` đã `DONE`. Giao Developer Agent triển khai `apps/web/tests/e2e/a11y.spec.ts` (WCAG 2.2 AA automated scan + keyboard-only walkthrough, focus visible/trap/restore, roving tabindex `SCR-03`, 12 tab stops `SCR-04`, converter `422` auto-focus `SCR-05`, WCAG contrast `>= 4.5:1` / `>= 3.0:1`, use of color, touch target `>= 44×44px`, `prefers-reduced-motion: reduce`, `200%` zoom, heading hierarchy, `aria-live`) bao phủ `TC-014`/`TC-015`/`TC-016`/`TC-022`, sửa mọi lỗi A11y nghiêm trọng nếu có và xuất báo cáo `docs/test/reports/a11y.md`.*
