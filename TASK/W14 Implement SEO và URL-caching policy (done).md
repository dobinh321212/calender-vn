# W14 — Implement SEO và URL/caching policy

## 1. Thông tin chung
- **Phase:** W — Web Implementation (15 task)
- **Mục tiêu Phase:** Triển khai UI từng màn hình, shared components, SEO và security.
- **Status:** `done`
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W06,W07,W08,W09,W11,W12,W13

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Canonical, titles, metadata, crawlable SSR HTML, index selector, redirects, sitemap, staging noindex, version cache invalidation.
- **Đầu ra (Deliverables):** `apps/web/src/lib/seo/; sitemap.ts; robots.ts; render/cache config`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] SEO test đúng URLs/status.
- [x] HTML ngày chính có mặt.
- [x] home TTL/refresh đúng.
- [x] không mass pages hoặc stale metadata.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-23`): Dependencies `W06`, `W07`, `W08`, `W09`, `W11`, `W12`, `W13` đã `DONE`. Giao Developer Agent triển khai `W14` (`apps/web/src/lib/seo/`, `/robots.txt`, `/sitemap.xml` + `/sitemap-{core,years,months,days}.xml` 6-layer selective indexing theo `Active Index Window ∩ verifiedSolarRange` không tạo mass thin pages 73k ngày, staging/non-indexing `X-Robots-Tag: noindex, nofollow`, chuẩn hóa cache/invalidation `INTERNAL_REVALIDATE_TOKEN` & rollover nửa đêm VN `S12`/`S13`, xử lý nốt Minor `HomeMidnightSync` retry) + tests.*
- **Nghiệm thu (`DONE`, `2026-12-23`):** Independent Reviewer Agent (`071097be`) kiểm tra độc lập và xác nhận **`APPROVED`** (`0` Blocker/Major; `1` Minor ghi nhận lưu ý `Disallow: /*?*` cho QA/R03): `pnpm calendar:validate` exit `0`, `NODE_ENV=production pnpm check` exit `0` (`310/310` Engine tests, `206/206` Web tests gồm `16/16` `seo-caching.test.tsx`, `next build` thành công), `TZ=Asia/Ho_Chi_Minh` pass `206/206` Web tests, `.env.example` giữ `ALLOW_INDEXING=false`, live HTTP kiểm chứng `/robots.txt`, `/sitemap*.xml`, `POST /api/internal/revalidate` (`401`/`200`), `X-Robots-Tag: noindex, nofollow`, `308`, `404` `SCR-07`, và SSR đầy đủ. Mở khóa `W15`.
