# Q09 — Sửa lỗi, regression và nghiệm thu MVP

## 1. Thông tin chung
- **Phase:** Q — Quality Assurance & UAT Preparation (9 task)
- **Mục tiêu Phase:** Kiểm thử chức năng, dữ liệu, giao diện, accessibility, SEO, bảo mật và regression.
- **Status:** `inprogress` (`IN_REVIEW` — **Reviewer `fa3bbf73` `APPROVED` kỹ thuật; chờ Chủ dự án ký duyệt Gate `Q09`**)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** Q01,Q02,Q03,Q04,Q05,Q06,Q07,Q08

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Triage blocker/high, sửa từng bug, chạy lại test impacted/full CI, traceability FR/AC/NFR, cập nhật docs.
- **Đầu ra (Deliverables):** `docs/reviews/mvp-acceptance.md; bug-log.md; CI evidence`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [ ] Mọi P0 hoặc scope waiver được chủ dự án duyệt.
- [ ] không test fail bị bỏ qua.
- [ ] final evidence đầy đủ.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-24`): Dependencies `Q01`–`Q08` đều `DONE`. Giao Developer Agent triage toàn bộ defects từ `Q01`–`Q08`, lập `bug-log.md` và `docs/reviews/mvp-acceptance.md` (kèm ma trận truy vết `FR`/`AC`/`NFR`/`TC`, waivers Staging cho `R02`/`R03`), chạy full regression toàn bộ test suites (`calendar:validate`, `NODE_ENV=production pnpm check`, `test:db`, full `test:e2e` tất cả specs trên 5 viewports) và trình Reviewer Agent thẩm định độc lập trước khi trình Chủ dự án duyệt Exit Gate `Q09`.*
- *Bàn giao `IN_REVIEW` (`2026-12-24`):*
  - Đã lập [docs/test/reports/bug-log.md](../docs/test/reports/bug-log.md) (triage `12/12` defects `Q01`–`Q08`: `1` Critical `DEF-Q08-01`, `5` Major, `6` Minor — toàn bộ đã sửa và bảo vệ bằng regression test, `0` defects mở) và [docs/reviews/mvp-acceptance.md](../docs/reviews/mvp-acceptance.md) (tổng hợp `EV-CI`..`EV-UAT`, truy vết `FR-01`–`07`/`FR-12`/`AC`/`NFR`/`TC-001`–`023`/`SEC-01`–`14`/`NEG-SCOPE-01`–`03`, cập nhật `DEF-G02-01`..`08`, trình Chủ dự án duyệt 2 waivers Staging `R02`/`R03` + nâng cấp `zod@4` hậu MVP).
  - Chạy thực tế trong Docker (`app` + `mysql:8.4`): `pnpm calendar:validate` exit `0`; `NODE_ENV=production pnpm check` exit `0` (`336/336` Engine tests `99.70%` Lines / `99.63%` Branch / `100%` Funcs, `230/230` Web tests, `next build` standalone pass); `test:db` `8/8` pass; Engine TZ invariance (`UTC`, `Asia/Ho_Chi_Minh`, `America/Los_Angeles`) `336/336` pass; Full Playwright `pnpm test:e2e` (`8` specs × `5` viewports) **`206 passed, 39 skipped (có chủ đích theo scope viewport/port), 0 failed`** (`10.1m`, exit `0`); `0` secret `.env` trong Git; `0` broken Markdown links; giữ nguyên trạng thái `IN_REVIEW` chờ Reviewer Agent & Chủ dự án phê duyệt Gate `Q09`.
- *Thẩm định độc lập (`IN_REVIEW` — Kỹ thuật `APPROVED`, `2026-12-24`):* **Reviewer Agent (`fa3bbf73`) kiểm tra độc lập xác nhận `APPROVED` kỹ thuật (`0` Blocker/Major/Minor)** và yêu cầu trình Chủ dự án duyệt tường minh Exit Gate `Q09`. Reviewer tự chạy lại độc lập trong Docker: `calendar:validate` exit `0`, `NODE_ENV=production pnpm check` exit `0` (`336/336` Engine `99.7%` Stmts/Lines, `230/230` Web, `next build` pass), `test:db` `8/8` pass, `TZ=Asia/Ho_Chi_Minh` `336/336` pass, full `pnpm test:e2e` **`206 passed, 39 skipped, 0 failed`** (`9.4m`), `339/339` Markdown links hợp lệ (`0` broken links), `0` `.env` secret trong Git. **Đang chờ Chủ dự án phê duyệt Gate `Q09` trước khi chốt `DONE` và mở khóa Phase R (`R01`).**
