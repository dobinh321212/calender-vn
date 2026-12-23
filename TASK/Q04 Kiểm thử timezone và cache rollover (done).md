# Q04 — Kiểm thử timezone và cache rollover

## 1. Thông tin chung
- **Phase:** Q — Quality Assurance & UAT Preparation (9 task)
- **Mục tiêu Phase:** Kiểm thử chức năng, dữ liệu, giao diện, accessibility, SEO, bảo mật và regression.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W02,W14,G01

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Simulate before/after 00:00 VN, browser/server tz khác, warm/cold cache, fixed dates, rule-version deployment.
- **Đầu ra (Deliverables):** `apps/web/tests/e2e/clock-cache.spec.ts; report`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] TC-001/021 pass.
- [x] today không stale qua nửa đêm, SSR/client không mismatch.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-23`): Dependencies `W02`, `W14`, `G01` đã `DONE`. Giao Developer Agent viết & chạy `apps/web/tests/e2e/clock-cache.spec.ts` và báo cáo `docs/test/reports/clock-cache-qa.md` kiểm thử `TC-001` & `TC-021`: trước/sau `00:00:00 Asia/Ho_Chi_Minh`, browser/server TZ khác nhau (`Asia/Ho_Chi_Minh`, `UTC`, `America/Los_Angeles`, `Asia/Tokyo`), SSR/client không hydration mismatch, trang cố định không tự đổi ngày, `Cache-Control` `no-store`/`s-maxage`, rollover `HomeMidnightSync`, và publish/rollback + `POST /api/internal/revalidate` invalidation.*
- *Nghiệm thu độc lập (`DONE`, `2026-12-23`):* **Reviewer Agent (`dd72bf4a`) kiểm định độc lập Vòng 1/3 `APPROVED`** (`2/2` AC pass, `0` Blocker/Major; `25/25` `clock-cache.spec.ts` trên 5 viewports, `38/38` × `3` server TZs `UTC`/`Asia/Ho_Chi_Minh`/`America/Los_Angeles`, `8/8` `test:db` gồm `T-DB-08` publish/rollback `v2026.2 ↔ v2026.1` + `invalidateSnapshotCache()`, khóa hồi quy `BUG-Q04-01`/`BUG-Q04-02`, `8/8` SHA-256 `manifest.json` nguyên vẹn, `12/12` links hợp lệ, `pnpm check` & `calendar:validate` exit `0`). Coordinator chuyển `Q04` sang `DONE`, mở khóa `Q05`.
