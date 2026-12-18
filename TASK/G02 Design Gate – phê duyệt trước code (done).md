# G02 — Design Gate – phê duyệt trước code

## 1. Thông tin chung
- **Phase:** G — Design Gate & Test Plan (2 task)
- **Mục tiêu Phase:** Chốt QA plan và phê duyệt thiết kế.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `S`
- **Depends on:** A04,S15,U13,G01

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Đối chiếu Design Gate checklist trong Master Design, ADR và thiết kế DB; chốt scope/range/nguồn/culture/tech/visuals; xác nhận DB chỉ future hoặc branch triển khai.
- **Đầu ra (Deliverables):** `docs/reviews/design-gate.md; docs/project/decision-log.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Có lời duyệt rõ của chủ dự án, accepted scope và blocked/deferred list. Không chạy task F trở đi nếu chưa được phép.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-18`): Dependencies `A04`, `S15`, `U13`, `G01` đều đã `DONE`. Giao Developer Agent tổng hợp hồ sơ Design Gate (`docs/reviews/design-gate.md`, cập nhật `docs/project/decision-log.md`, lập `docs/reviews/phase-G-summary.md`) ở trạng thái `IN_REVIEW` để Reviewer Agent kiểm định kỹ thuật độc lập rồi trình Chủ dự án phê duyệt trước khi mở khóa `F01`.*
- *Bàn giao Developer (`IN_REVIEW`, `2026-12-18`): Đã hoàn tất hồ sơ nghiệm thu Design Gate `G02` tại [docs/reviews/design-gate.md](../docs/reviews/design-gate.md), cập nhật [docs/project/decision-log.md](../docs/project/decision-log.md) (§8) và lập [docs/reviews/phase-G-summary.md](../docs/reviews/phase-G-summary.md). Đã tổng hợp `33/33` task thiết kế đã `DONE` (`A01`–`G01`), đối chiếu `18/18` mục Design Gate Checklist (`MASTER_DESIGN.md` §23), xác nhận `Accepted Scope`, nhánh DB MVP (`ADR-DB-001` Chế độ B — MySQL 8.x + Prisma cho 7 bảng `DATA-REF` trong `F01`/`F03`, giữ 7 bảng `P1`/`P2` ở future), `18/18` ADR, `BLK-G02-01`..`04` và `DEF-G02-01`..`08`. Tự kiểm tra `0` broken Markdown links và `0` artifact cấm trước `G02` (`apps/`, `packages/`, `Dockerfile`, `docker-compose.yml`, `prisma/`, `package.json`). Chờ Reviewer Agent kiểm định kỹ thuật độc lập và Chủ dự án phê duyệt tường minh `BLK-G02-01`..`04` (chưa tự duyệt `DONE`, chưa chạy `F01`).*
- *Kết quả Reviewer Agent (`IN_REVIEW`, `2026-12-18`): **Reviewer Agent (`d8ca24c8`) kiểm định độc lập vòng 1/3 `APPROVED` về mặt kỹ thuật** (`0` Blocker, `0` Major, `2` Minor không chặn; xác nhận `33/33` task tiền đề `DONE`, `18/18` mục §23 đối chiếu đầy đủ, `18/18` ADR & `48/48` `D-S*` khớp, `273/273` liên kết nội bộ hợp lệ trên 6 file, `0` production code/DB/secrets trước `G02`) và giữ nguyên `requires_owner_approval: true`.*
- *Phê duyệt Design Gate `G02` (`DONE`, `2026-12-18`): **Chủ dự án đã chính thức xác nhận phê duyệt Design Gate `G02` (`BLK-G02-01`..`04`) ngày `2026-12-18`**. Đã đồng bộ `docs/reviews/design-gate.md`, `docs/reviews/phase-G-summary.md`, `docs/project/decision-log.md`, `docs/MASTER_DESIGN.md`, `docs/PLAN TASK.md`, `docs/project/task-log.md`, `TASK/README.md`, đóng toàn bộ Giai đoạn Thiết kế (`34/34` task `A01`–`G02` `DONE`) và mở khóa **Phase F (`F01`–`F04`)**.*
