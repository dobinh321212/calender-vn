# C01 — Implement domain types, config và errors

## 1. Thông tin chung
- **Phase:** C — Calendar Engine (12 task)
- **Mục tiêu Phase:** Phát triển và xác minh lõi lịch dương/âm, dữ liệu văn hóa và aggregate.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** F02,S03

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Implement SolarDate/LunarDate/Result/CalendarConfig; immutable rule version; validation shape, range; no framework dependency.
- **Đầu ra (Deliverables):** `packages/calendar-engine/src/domain/; tests/unit/domain/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Unit tests invalid types, bounds, leap flag, errors.
- [x] package không import UI/network.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-19`): Dependencies `F02`, `S03` (và toàn bộ Phase F `F01`–`F04`) đã `DONE`. Giao Developer Agent triển khai `packages/calendar-engine/src/domain/`, `packages/calendar-engine/tests/unit/domain/`, và pin `astronomy-engine@2.1.19` (`MIT`, `DEF-G02-01`).*
- *Bàn giao kiểm định độc lập (`IN_REVIEW`, `2026-12-19`):*
  - Đã triển khai đầy đủ `packages/calendar-engine/src/domain/` (`errors.ts`, `types.ts`, `config.ts`, `validators.ts`, `index.ts`), đồng bộ tái sử dụng kiểu từ `../domain` tại `src/data/types.ts` và re-export tại `src/index.ts`.
  - Đã pin chính xác `astronomy-engine@2.1.19` (`MIT`, xác minh trực tiếp từ `package.json` và header `esm/astronomy.js` trong container Docker), cập nhật `pnpm-lock.yaml`, tạo `packages/calendar-engine/THIRD_PARTY_LICENSES.md` và cập nhật `README.md`.
  - Đã viết `31` unit tests mới trong `packages/calendar-engine/tests/unit/domain/` (`errors.test.ts`, `config.test.ts`, `validators.test.ts`); tổng `35/35` tests pass (`4/4` files), đạt **`100%` Stmts / `100%` Branch / `100%` Funcs / `100%` Lines** trên toàn bộ runtime code của `packages/calendar-engine/src/`.
  - Kiểm chứng thực tế trong Docker (`exit code 0`): `pnpm check` (`eslint .`, `prettier --check .`, `pnpm -r typecheck`, `pnpm -r test:coverage`, `NODE_ENV=production pnpm build`), `TZ=Asia/Ho_Chi_Minh` & `TZ=America/Los_Angeles` test invariance, `pnpm calendar:validate`, `0` `.env` tracked, `0` `.pnpm-store` trên host. Chờ Reviewer Agent kiểm định độc lập.
- *Nghiệm thu Reviewer Agent (`DONE`, `2026-12-19`):* **Reviewer Agent (`626b60df`) kiểm định độc lập Vòng 1/3 `APPROVED`** (`2/2` AC pass, `0` findings; `35/35` tests `100%` coverage, `astronomy-engine@2.1.19` `MIT` verified, `182/182` links hợp lệ, `TZ=Asia/Ho_Chi_Minh` & `TZ=America/Los_Angeles` pass, `pnpm check` exit `0`). Coordinator chuyển `C01` → `DONE`, mở khóa **`C02`**.
