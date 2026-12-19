# C04 — Implement chuyển dương sang âm

## 1. Thông tin chung
- **Phase:** C — Calendar Engine (12 task)
- **Mục tiêu Phase:** Phát triển và xác minh lõi lịch dương/âm, dữ liệu văn hóa và aggregate.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `L`
- **Depends on:** C02,C03,S02

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Triển khai thuật toán đã duyệt, mô hình tháng nhuận, timezone/rounding theo spec; validate input, errors.
- **Đầu ra (Deliverables):** `packages/calendar-engine/src/lunar/solar-to-lunar.ts; tests/unit/lunar/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Golden fixture đúng, case tháng nhuận/đầu cuối năm/range.
- [x] không fake result ngoài phạm vi.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-19`): Dependencies `C02`, `C03`, `S02` đã `DONE`. Giao Developer Agent triển khai `packages/calendar-engine/src/astronomy/` (`AstronomyProvider` bọc `astronomy-engine@2.1.19`), lõi chu kỳ Sóc/Đông chí/tháng nhuận Việt Nam `UTC+7` (`packages/calendar-engine/src/lunar/solar-to-lunar.ts`), và kiểm thử toàn bộ Golden Fixtures của `C03`.*
- *Bàn giao kiểm tra độc lập (`IN_REVIEW`, `2026-12-19`):*
  - **Deliverables đã tạo/cập nhật:** `packages/calendar-engine/src/astronomy/{astronomy-engine-provider.ts,index.ts}`, `packages/calendar-engine/src/lunar/{lunar-structure.ts,solar-to-lunar.ts,index.ts}`, `packages/calendar-engine/src/index.ts`, `packages/calendar-engine/tests/unit/astronomy/astronomy-engine-provider.test.ts`, `packages/calendar-engine/tests/unit/lunar/solar-to-lunar.test.ts`.
  - **Bất biến kiến trúc & Boundary Rule 1:** 0 lời gọi `Date` (`new Date()`, `Date.now()`, `Date()`), 0 `process`, dùng thuần `AstroTime.ut` (J2000 UT days) và số học JDN `UTC+7`; biên dịch sạch với `lib: ["ES2022"], types: []`.
  - **Kết quả đối chiếu Golden Fixtures (`C03`):**
    - Nhóm B (`lunar-boundary.json`): `4/4` ca `solarToLunar` biên (`1901-01-01`, `1901-01-20`, `1901-02-19`, `2100-12-31`) + cấu trúc buffer `±2` năm âm `1900` & `2100` khớp **100%**.
    - Nhóm C (`lunar-vn-vs-cn.json`): `9/9` mốc lịch sử VN–TQ (`1968`, `1984–1985` gồm không nhuận tháng 10 năm 1984 & nhuận tháng 2 năm 1985, `2007`, `2030`, `2053`) + **`82/82` (100%)** điểm Sóc cửa sổ `23:00–23:59 UTC+7` khớp tuyệt đối ngày mùng 1 âm lịch (`prev ∈ {29, 30}`, `next = 2`).
    - Nhóm D (`lunar-midnight-delta-t.json`): **`34/34` (100%)** điểm Sóc sát nửa đêm `23:50–00:10 UTC+7` (bao gồm **`7/7` ca `critical-2m`**: `1944-06-21`, `1967-07-08`, `1998-09-21`, `2054-05-08`, `2072-12-09`, `2077-11-16`, `2085-10-19`) khớp **0 lệch ngày** với NASA Espenak; độ lệch thời gian giữa `astronomy-engine@2.1.19` và bảng NASA làm tròn phút nằm trong khoảng `[-59.2s, +68.2s]`.
    - Nhóm E (`lunar-leap-months.json`): `11/11` ca `solarToLunar` (`2033–2034` nhuận tháng 11 `2033-12-22..2034-01-19` 29 ngày, Giao thừa 29/30 Chạp & Tết `2024–2026`) + đối chiếu ngược `34/34` ca tháng thường & tháng nhuận của `16` năm nhuận bổ sung khớp **100%**.
    - Nhóm F (`lunar-historical-tz.json`): `12/12` mốc hồi tố `UTC+7` (`1961–1975`, gồm `13/06/1975`) khớp **100%**.
    - Quét toàn miền `1901-01-01..2100-12-31`: **`73.049/73.049` ngày** đơn điệu tuyệt đối, **`2.474` ngày mùng 1** (khớp 100% số lượng Sóc NASA `C03`), `month ∈ [1..12]` (0 ca `month = 13`), `day ∈ [1..30]`, độ dài tháng luôn `29 | 30`.
  - **Kiểm tra thực tế trong Docker:**
    - `NODE_ENV=production app pnpm check` (lint + format:check + typecheck + test:coverage + build): **exit 0** (`112/112` test engine + `18/18` test web pass).
    - Coverage: toàn package `99.14%` Stmts / `98.89%` Branch / `100%` Funcs / `99.14%` Lines (`src/astronomy/`: `98.13%` Stmts & Lines, `94.59%` Branch, `100%` Funcs; `src/lunar/`: `98.28%` Stmts & Lines, `98.01%` Branch, `100%` Funcs).
    - Bất biến múi giờ: `TZ=Asia/Ho_Chi_Minh` (`112/112` pass, exit 0) & `TZ=America/Los_Angeles` (`112/112` pass, exit 0).
- *Nghiệm thu Reviewer Agent (`DONE`, `2026-12-19`):* **Reviewer Agent (`55573e30`) kiểm định độc lập Vòng 1/3 `APPROVED`** (`2/2` AC pass, `0` Blocker/Major; `8/8` fixture SHA-256 nguyên vẹn, `112/112` tests đạt `99.14%` Stmts / `98.89%` Branch / `100%` Funcs / `99.14%` Lines, `0` JS `Date` trong `src/`, `verifiedSolarRange: null` & `FR-07` `unavailable`, `pnpm check` & timezone invariance pass). Coordinator chuyển `C04` → `DONE`, mở khóa **`C05`**.
