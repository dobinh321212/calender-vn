# S14 — Thiết kế bảo mật, privacy và vận hành

## 1. Thông tin chung
- **Phase:** S — System Design, Calendar Rules & Database Design (15 task)
- **Mục tiêu Phase:** Thiết kế kiến trúc, thuật toán/nguồn, data model, DB và API/route/cache trước code.
- **Status:** `done` (Reviewer Agent `APPROVED` ở vòng 1/3 — 2026-12-18)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** S06,S08,S12,S13

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Threat model date/route, resource abuse, XSS, secrets, logs, dependency, stage/prod, rate limit, HTTPS, monitoring, backup/rollback phù hợp kiến trúc.
- **Đầu ra (Deliverables):** `docs/design/security-operations.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Risk/control/test mapping, không PII không cần thiết.
- [x] future DB/auth có barrier riêng, deployment không tự ý công khai.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 6. Nhật ký & Kết quả nghiệm thu
- **Trạng thái:** `done` (2026-12-18)
- **Vòng 1/3 (Reviewer `7ce28c8f`):** `APPROVED` — xác nhận đạt 2/2 AC, Trust Boundaries diagram, Threat Model 10 nhóm (`TH-01`–`TH-10`), Security Headers/CSP/Rate Limiting 2 tầng, Privacy-by-Design & Log Redaction, 5 nhóm Future Security/Privacy Barriers (`P1`–`P3`), Environment Isolation (`Staging` behind auth + 4 lớp `noindex`, không tự deploy/tạo chi phí), `/healthz` LKG semantics (`D-S14-04`), Risk → Control → Test Matrix (`RSK-01`–`RSK-14`), 12/12 links hợp lệ, không code/DB trước `G02`.
- **Đầu ra & Bằng chứng:** [docs/design/security-operations.md](../docs/design/security-operations.md), [docs/project/task-log.md](../docs/project/task-log.md)
