# S13 — Thiết kế clock, render, state và cache

## 1. Thông tin chung
- **Phase:** S — System Design, Calendar Rules & Database Design (15 task)
- **Mục tiêu Phase:** Thiết kế kiến trúc, thuật toán/nguồn, data model, DB và API/route/cache trước code.
- **Status:** `done` (Reviewer Agent `APPROVED` ở vòng 1/3 — 2026-12-18)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** S02,S06,S11,S12

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Vẽ sequence home/day/month/converter; server/client shared engine, URL state, TTL home đến nửa đêm VN, fixed date cache theo rule version, invalidation, fallback.
- **Đầu ra (Deliverables):** `docs/design/render-cache.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Có luồng trước/sau nửa đêm, timezone khác, update rule, outage.
- [x] tránh SSR hydration mismatch và fetch N+1.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 6. Nhật ký & Kết quả nghiệm thu
- **Trạng thái:** `done` (2026-12-18)
- **Vòng 1/3 (Reviewer `d6b0af2f`):** `APPROVED` — xác nhận đạt 2/2 AC, đặc tả `ClockAdapter` độc lập `process.env.TZ`, 4 `sequenceDiagram` (Home rollover nửa đêm VN, Day, Month, Converter), cache 3 tầng, atomic publish/rollback + revalidateTag, 4 kịch bản outage không bịa ngày âm giả, chống hydration mismatch & fetch N+1, 14/14 links & 7/7 Mermaid blocks hợp lệ, không code/DB trước `G02`.
- **Đầu ra & Bằng chứng:** [docs/design/render-cache.md](../docs/design/render-cache.md), [docs/project/task-log.md](../docs/project/task-log.md)
