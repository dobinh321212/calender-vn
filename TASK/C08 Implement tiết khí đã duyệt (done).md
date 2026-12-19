# C08 — Implement tiết khí đã duyệt

## 1. Thông tin chung
- **Phase:** C — Calendar Engine (12 task)
- **Mục tiêu Phase:** Phát triển và xác minh lõi lịch dương/âm, dữ liệu văn hóa và aggregate.
- **Status:** `done` (`DONE`)
- **Priority:** `P0*` | **Size:** `M`
- **Depends on:** C02,F03,S04

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Implement method/lookup, time of transition, civil day mapping theo UTC+7 quy ước; boundary test.
- **Đầu ra (Deliverables):** `packages/calendar-engine/src/solar-terms/; tests/unit/solar-terms/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Fixture transition đúng.
- [x] nguồn rõ, unavailable an toàn nếu chưa có bộ quy tắc.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-19`): Dependencies `C02`, `F03`, `S04` đã `DONE`. Giao Developer Agent triển khai `packages/calendar-engine/src/solar-terms/` (24 Tiết khí kinh độ Mặt Trời `0°..345°` bước `15°` qua `AstronomyProvider.findSolarTerms`, quy đổi dân dụng `UTC+7` với `transitionAt` ISO `+07:00`, `previousTermName`, `startedOn`, provenance & `unavailable` guard) và `packages/calendar-engine/tests/unit/solar-terms/` (đối chiếu độc lập trực tiếp HKO 24 Solar Terms `T{YYYY}e.txt` `UTC+8` minus 1h & quét ca chuyển tiết sát nửa đêm `23:55–00:05 UTC+7` / `23:00–23:59 UTC+7`).*
- *Bàn giao kiểm duyệt (`IN_REVIEW`, `2026-12-19`): Developer Agent đã hoàn tất module thuần ES2022 `packages/calendar-engine/src/solar-terms/` (`SOLAR_TERM_NAMES`, `SOLAR_TERM_DEFINITIONS`, `getSolarTermsForYear`, `computeSolarTermInfo`, `resolveSolarTerm`), re-export qua `packages/calendar-engine/src/index.ts`, và 40 unit/oracle/property test tại `packages/calendar-engine/tests/unit/solar-terms/solar-terms.test.ts` (coverage `100%` Stmts/Branch/Funcs/Lines). Đối chiếu độc lập toàn dải `1901–2100` (`4.800` sự kiện tiết khí) với HKO `T1901e.txt`–`T2100e.txt`: khớp `4.794/4.800` (`99,875%`) ở `UTC+8` (`2.904/2.904 = 100%` giai đoạn `1980–2100`; `192/192 = 100%` trên 8 năm mẫu `1901`, `1985`, `2000`, `2007`, `2024`, `2026`, `2033`, `2100`), trích xuất `200` ca lệch ngày VN (`UTC+7`) vs HKO (`UTC+8`) và `40` ca nhạy cảm nửa đêm `23:55–00:05 UTC+7`. Đã pass `pnpm check` (`NODE_ENV=production`) và bất biến múi giờ `TZ=Asia/Ho_Chi_Minh` & `TZ=America/Los_Angeles` trong Docker; giữ nguyên `apps/web/data/calendar/v2026.1/cultural-rules.json` (`enabled: false`, `availability: "unavailable"`) và `packages/calendar-engine/tests/fixtures/`. Chuyển Reviewer Agent kiểm tra độc lập.*
- *Nghiệm thu độc lập (`DONE`, `2026-12-19`):* **Reviewer Agent (`48a3fa6d`) kiểm định độc lập Vòng 1/3 `APPROVED`** (`2/2` AC pass, `0` Blocker/Major; xác minh độc lập `4.800/4.800` tên tiết khí, `4.794/4.800` `UTC+8` `1901–2100`, `2.904/2.904` `1980–2100`, `192/192` 8 năm mẫu, 6 ca lịch sử `1912–1979` cách nửa đêm VN ≥ 53 phút không lệch ngày VN; `src/solar-terms/` `100%` Stmts/Branch/Funcs/Lines; `241/241` Engine tests & `18/18` web tests pass; `8/8` fixture SHA-256 `C03` & `cultural-rules.json` nguyên vẹn). Coordinator chuyển `C08` sang `DONE`, mở khóa `C09`.
