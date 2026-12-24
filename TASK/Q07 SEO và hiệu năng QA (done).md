# Q07 — SEO và hiệu năng QA

## 1. Thông tin chung
- **Phase:** Q — Quality Assurance & UAT Preparation (9 task)
- **Mục tiêu Phase:** Kiểm thử chức năng, dữ liệu, giao diện, accessibility, SEO, bảo mật và regression.
- **Status:** `done` (`APPROVED` bởi Reviewer Agent `d0a692f9`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W14,Q02

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Inspect HTML/metadata/canonical/robots/sitemap/404; đo production build Lighthouse, Web Vitals lab và TTFB cache hit/cold theo profile; tối ưu có đo.
- **Đầu ra (Deliverables):** `docs/test/reports/seo-performance.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] NFR mục tiêu so sánh với số đo thực.
- [x] ghi môi trường và waiver nếu không đạt.
- [x] lỗi SEO blocker fix.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_REVIEW`, `2026-12-24`): Developer Agent đã hoàn tất kiểm định SEO 6 tầng (`TC-017`–`TC-019`, `TC-023` staging 4 lớp `noindex` vs production `ALLOW_INDEXING=true` trên standalone server), xử lý lưu ý `W14` Minor (`Disallow: /*?*` trong `apps/web/src/lib/seo/index.ts` & `apps/web/tests/seo-caching.test.tsx` theo `S12` §5.4), đo thực tế TTFB cold/warm, Web Vitals lab & kích thước asset trên production standalone build, bổ sung bộ test `apps/web/tests/e2e/seo-performance.spec.ts` và lập báo cáo `docs/test/reports/seo-performance.md`. Chờ Reviewer Agent kiểm định độc lập.*
- *Nghiệm thu (`DONE`, `2026-12-24`):* **Reviewer Agent (`d0a692f9`) kiểm tra độc lập `APPROVED`** (`0` Blocker/Major/Minor). Đã xác minh trực tiếp trong Docker: `pnpm calendar:validate` exit `0`, `NODE_ENV=production pnpm check` exit `0` (`336/336` Engine, `226/226` Web, `next build` pass), `test:db` `8/8` pass, `seo-performance.spec.ts` `16 passed, 4 skipped` có chủ đích tại `TC-019` trên production standalone server, `ps aux` không còn server tạm, `.env.example` vẫn giữ `ALLOW_INDEXING=false`, và waiver Lighthouse CLI (`NO_LIGHTHOUSE_LOCAL`) được ghi nhận đầy đủ cho Staging `R02`/`R03`. Mở khóa tiếp tục `Q08`.
