# C03 — Xây dựng bộ fixture độc lập đã xác minh

## 1. Thông tin chung
- **Phase:** C — Calendar Engine (12 task)
- **Mục tiêu Phase:** Phát triển và xác minh lõi lịch dương/âm, dữ liệu văn hóa và aggregate.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** C01,F03,S01,S02

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Thu thập cases từ nguồn chấp thuận (ngày Tết, tháng nhuận, boundary, 29/30, đối chiếu phép tính); ghi expected, provenance, reviewer.
- **Đầu ra (Deliverables):** `packages/calendar-engine/tests/fixtures/; fixture manifest`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Không lấy expected trực tiếp từ code cần test.
- [x] nguồn/license hợp lệ.
- [x] thiếu oracle thì block C04/C05 release.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-19`):* Dependencies `C01`, `F03`, `S01`, `S02` (và `C02`) đã `DONE`. Giao Developer Agent thu thập & xây dựng bộ Golden Fixtures độc lập từ nguồn NASA/Espenak (`astropixels.com` UT + 7h), Hong Kong Observatory (`hko.gov.hk` Open Data `1901–2100`), nguồn pháp lý VN (`9441/TB-BNV`, `121-CP`, `134/2002/QĐ-TTg`), và đối chiếu lịch Việt Nam (tuyệt đối không dùng code engine cần test để sinh expected).
- *Bàn giao kiểm định (`IN_REVIEW`, `2026-12-19` — Developer Agent):*
  - **Cấu trúc đầu ra (`packages/calendar-engine/tests/fixtures/`):** `manifest.json` (`fixtureSetVersion: c03-2026.1`) + **8 file fixture JSON** (`249` cases tổng cộng, `0` `pending-verification`, `0` `TBD_AT_C03`, `0` `month = 13`, `100%` SHA-256 checksum khớp):
    1. `solar-boundary.json` — `28` cases (đã verify pass `100%` trực tiếp trên `packages/calendar-engine/src/solar/`)
    2. `lunar-boundary.json` — `14` cases (`1901-01-01` → `1900-11-11`, `2100-12-31` → `2100-12-01`, OOR sát biên & `getLunarMonthOptions`)
    3. `lunar-vn-vs-cn.json` — `94` cases (`12` mốc lịch sử đầy đủ gồm Tết `1985-01-21`, Tết `2007-02-17`, Tết `1968-01-29`, `2030`, `2053`, phủ định nhuận tháng 10 năm `1984` + toàn bộ `82` điểm Sóc `23:00–23:59 UTC+7` trong `1901–2100`)
    4. `lunar-midnight-delta-t.json` — `34` cases (toàn bộ điểm Sóc trong `1901–2100` rơi vào cửa sổ nhạy cảm $\Delta T$ `23:50–00:10 UTC+7`)
    5. `lunar-leap-months.json` — `53` cases (chu kỳ `2033–2034` nhuận tháng 11 `2033-12-22..2034-01-19`, `16` năm nhuận sạch bổ sung trải đều các tháng `2..9`, negative `INVALID_LEAP_MONTH` / `INVALID_LUNAR_DAY`, Giao thừa 29/30 Chạp → Tết `2024–2026` khớp `9441/TB-BNV`)
    6. `lunar-historical-tz.json` — `12` cases (`1967`, `1968`, `1975` gồm `13/06/1975` & các điểm Sóc lệch `1960–1975` theo `ADR-005`)
    7. `grid-year-clock.json` — `10` cases (`MonthGrid` 4/5/6 tuần, ô biên `1901-01`/`2100-12`, `YearOverview 2024/2026`, Clock rollover `Asia/Ho_Chi_Minh`)
    8. `fr07-unavailable.json` — `4` cases (fallback `unavailable` cho `canChi`, `solarTerm`, `auspiciousHours` theo `ADR-008`/`ADR-016`)
  - **Kết quả quét Oracle độc lập `1901–2100` (buffer `1899–2102`):**
    - NASA/Fred Espenak (`phases1801/1901/2001/2101.html` + `soleq2001.html`): `2.523` điểm Sóc vùng đệm (`0` gap bất thường), `2.474` điểm Sóc trong `1901–2100 UTC+7`, `82` điểm `23:00–23:59 UTC+7` (`77` lệch `1` ngày so với HKO, `5` trùng ngày HKO đã giải thích tường minh), `34` điểm `23:50–00:10 UTC+7`.
    - HKO (`T1901e.txt`–`T2100e.txt`, chỉ lưu tạm tại `/tmp/lich-viet-oracles/`, `0` raw dump trong repo): `73.049` ngày / `2.474` tháng khớp 100% với số lượng chu kỳ Sóc NASA.
  - **Nguồn & License (`7` `sourceIds` trong `manifest.json`):** `src-gregorian-iso` (ISO 8601 mở), `src-nasa-phases` (NASA/Fred Espenak — miễn phí tái sử dụng có ghi nhận nguồn), `src-hko-calendar` (HKSARG Open Data Terms — chỉ đối chiếu, không commit raw dump), `src-hoang-xuan-han` & `src-le-thanh-lan` (trích dẫn tham khảo quy tắc / đối chiếu mốc lịch sử VN, không sao chép toàn văn), `src-vn-laws-tz` (`121-CP`, `134/2002/QĐ-TTg` công khai), `src-vn-bnv-2026-9441` (`9441/TB-BNV` công khai).
  - **Test tự động:** `packages/calendar-engine/tests/unit/fixtures/fixture-integrity.test.ts` (xác minh SHA-256, `0` placeholder, `0` `month=13`, nguồn hợp lệ, và chạy pass `28/28` ca Nhóm A trên `src/solar/`). Chờ Reviewer Agent kiểm định độc lập.
- *Nghiệm thu Reviewer Agent (`DONE`, `2026-12-19`):* **Reviewer Agent (`8b5ff70f`) kiểm định độc lập Vòng 1/3 `APPROVED`** (`3/3` AC pass, `0` Blocker/Major; kiểm định thiên văn độc lập Meeus Ch. 49 khớp `75/75` mốc âm lịch `0` sai lệch, `82` Sóc VN–TQ & `34` Sóc $\Delta T$ sai lệch max `1.91` phút, `8/8` SHA-256 khớp, `0` raw dump, `86/86` tests `100%` coverage, `pnpm check` exit `0`). Coordinator chuyển `C03` → `DONE`, mở khóa **`C04`**.
