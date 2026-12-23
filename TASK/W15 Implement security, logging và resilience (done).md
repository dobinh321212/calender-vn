# W15 — Implement security, logging và resilience

## 1. Thông tin chung
- **Phase:** W — Web Implementation (15 task)
- **Mục tiêu Phase:** Triển khai UI từng màn hình, shared components, SEO và security.
- **Status:** `done` (`APPROVED` bởi Reviewer Agent `8475a354`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W14,S14,F04

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Validation abuse/range, content escaping, CSP nếu phù hợp, secrets, request/error codes, no PII, performance and deployment readiness.
- **Đầu ra (Deliverables):** `security headers/config; error logging; monitoring config; docs/operations.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Review dependency/security, no secrets in client/logs, invalid routes graceful.
- [x] health/monitoring plan thực thi được.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-23`): Dependencies `W14`, `S14`, `F04` đã `DONE`. Giao Developer Agent triển khai `W15` — security headers & CSP (`DEF-G02-05` static vs nonce compatible với Next.js 16 + `font-src 'self'` + `img-src 'self' data:`), rate limit bảo vệ `/api/v1/calendar/*` & abuse validation, structured JSON logger kèm PII/secret redaction (`apps/web/src/server/observability/` hoặc `security/`), nâng cấp `/healthz` kiểm tra liveness/readiness + degraded LKG status, review dependency & security (`eslint.config.mjs`), và viết tài liệu vận hành `docs/operations.md` + `apps/web/tests/security-resilience.test.ts`.*
- *Bàn giao kiểm định độc lập (`IN_REVIEW`, `2026-12-23`):* Developer Agent hoàn tất triển khai `W15` (Security Headers + Strict Static CSP `DEF-G02-05`, sliding-window LRU Rate Limiter `429 RATE_LIMITED` + guard URL `<= 512` chars, Structured JSON Logger kèm redaction PII/secrets/production stacks & throttle, nâng cấp `/healthz` `ok`/`degraded`/`unavailable`, rà soát `pnpm audit` + viết `docs/operations.md`, và bổ sung `apps/web/tests/security-resilience.test.ts` + cập nhật `apps/web/tests/healthz.test.ts`). Đã chạy đầy đủ trong Docker: `pnpm calendar:validate`, `pnpm check` (`lint`, `format:check`, `typecheck`, `test:coverage`: `17/17` files `310/310` tests engine + `19/19` files `222/222` tests web, `build`), `test:db` (`7/7`), `TZ=Asia/Ho_Chi_Minh`, và kiểm chứng live HTTP headers trên cả dev & standalone production (`200`, `404`). Chờ Reviewer Agent kiểm định độc lập.
- *Nghiệm thu (`DONE`, `2026-12-23`):* **Reviewer Agent (`8475a354`) xác nhận `APPROVED`** (`0` Blocker/Major, `2` Minor ghi nhận cho `Q08`/Ops: giữ `HOSTNAME=0.0.0.0` khi chạy standalone server và tiếp tục theo dõi 3 transitive advisories `zod`/`effect`/`mysql2` đã đánh giá trong `docs/operations.md` §5). Kết quả kiểm thử độc lập trong Docker: `pnpm check` exit `0` (`310/310` Engine tests với `99.7%` Stmts / `99.63%` Branch / `100%` Funcs; `222/222` Web tests; `next build` pass), `pnpm calendar:validate` exit `0`, `test:db` `7/7`, `TZ=Asia/Ho_Chi_Minh` pass, `0` client bundle leaks trong `.next/static/`, `0` `.env` tracked files, và live HTTP xác nhận CSP/Security Headers, `/healthz` `200 ok`, `/lich-ngay/<550-chars>` `404` graceful `SCR-07`, `/api/v1/calendar/today` `200` + `429 RATE_LIMITED`, `/api/internal/revalidate` `401`. Hoàn tất Exit Phase W (`W15` -> `DONE`).
