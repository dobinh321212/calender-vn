# Q02 — Viết/chạy integration và E2E cho navigation

## 1. Thông tin chung
- **Phase:** Q — Quality Assurance & UAT Preparation (9 task)
- **Mục tiêu Phase:** Kiểm thử chức năng, dữ liệu, giao diện, accessibility, SEO, bảo mật và regression.
- **Status:** `done` (`APPROVED` bởi Reviewer Agent `44e43028`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W06,W07,W08,W09,W11,W12,W13,G01

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Test home/day/month/year, prev/next/invalid URL, adjacent month, deep link, query, back/forward/reload, no JS HTML where relevant.
- **Đầu ra (Deliverables):** `apps/web/tests/e2e/navigation.spec.ts; report navigation`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] TC-001–007, 013, 017–018 pass với evidence.
- [x] đúng URL và data.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Bàn giao `IN_REVIEW` (`2026-12-23`):*
  - Cấu hình Chromium Alpine (`159.0.8154.58`) riêng trong stage `dev` của `Dockerfile` (`runner` production không chứa Chromium), cập nhật `apps/web/playwright.config.ts` (`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`, `workers: 2`, `http://localhost:3000`) và `allowedDevOrigins: ["127.0.0.1"]` trong `apps/web/next.config.ts`.
  - Viết bộ test E2E [apps/web/tests/e2e/navigation.spec.ts](../apps/web/tests/e2e/navigation.spec.ts) bao phủ `TC-001`–`TC-007`, `TC-013`, `TC-017`–`TC-018` và báo cáo [docs/test/reports/navigation-e2e.md](../docs/test/reports/navigation-e2e.md).
  - Chờ Reviewer Agent kiểm định độc lập trước khi cập nhật `DONE`.
- *Nghiệm thu (`DONE`, `2026-12-23`):* **Reviewer Agent (`44e43028`) kiểm tra độc lập `APPROVED`** (`0` Blocker/Major/Minor). Tự chạy lại trong Docker: `pnpm calendar:validate` exit `0`, `NODE_ENV=production pnpm check` exit `0` (`336/336` Engine tests, `224/224` Web tests, `next build` pass), `test:db` `7/7` pass, và `pnpm test:e2e` pass **`60/60`** (`0` failed/skipped) qua đủ 5 viewport projects (`desktop-1440`, `desktop-1024`, `tablet-768`, `mobile-390`, `mobile-360`). Ghi nhận `Q04` sẽ phủ thêm `Asia/Tokyo` cho `TC-001`. Mở khóa hoàn toàn `Q07` và điều kiện `Q02` cho `Q05`/`Q08`.
