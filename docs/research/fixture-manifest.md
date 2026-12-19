# Kế hoạch Bộ Fixture Độc lập & Kiểm chứng Thuật toán — Lịch Việt

- **Task ID:** `S03`
- **Ngày lập:** `2026-12-17`
- **Trạng thái:** **`Proposed` (Chờ Reviewer Agent kiểm tra độc lập và Chủ dự án phê duyệt tại `S15` / `G02`)**
- **Phạm vi thực hiện:** Đây là **kế hoạch thiết kế bộ kiểm thử & provenance manifest** cho `C03`–`C12` và `Q01`.
  - **Cam kết tuyệt đối không bịa dữ liệu:** Tài liệu này **không** tự bịa giá trị ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày lễ chưa đối chiếu nguồn; các ca cần trích xuất số liệu chi tiết từ bảng **NASA / HKO / Lê Thành Lân** được đánh dấu rõ trạng thái `pending-verification` để thu thập và xác minh độc lập tại `C03` (`F03` + `C03`), `S04` (`C07`–`C09`) và `S05` (`C06`).
- **Tài liệu tham chiếu:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2, §5.6, §15)
  - [lunar-calendar-sources.md](./lunar-calendar-sources.md) (`S01` — `DONE`)
  - [03-calendar-rules.md](../03-calendar-rules.md) & [ADR-005-006-007.md](../adr/ADR-005-006-007.md) (`S02` — `DONE`)
  - [calendar-engine.md](../design/calendar-engine.md) *(đồng đầu ra của `S03`)*
  - [ADR-001-002-016.md](../adr/ADR-001-002-016.md) (`A04` — `DONE`)

---

## 1. Nguyên tắc Kiểm chứng Độc lập & Chống Thiên lệch Oracle

1. **Cấm dùng Engine tự kiểm chứng chính mình:** Không lấy output của code trong `packages/calendar-engine` (hay bất kỳ thư viện âm lịch chưa kiểm định nào) làm `expected` cho Golden Fixture.
2. **Round-trip chỉ là điều kiện cần, không đủ:** `solarToLunar(lunarToSolar(d)) == d` chỉ chứng minh tính nghịch đảo nội tại. Độ chính xác lịch thực tế Việt Nam bắt buộc phải chứng minh qua **Chiến lược Đối chiếu Độc lập 3 Lớp**.
3. **Cấm dùng `month = 13`:** Mọi fixture âm lịch dùng cấu trúc `{ year, month, day, isLeapMonth: boolean }`.
4. **Cổng mở khóa (`Release Gate`):** Phạm vi năm công bố (`verifiedSolarRange`) không được tuyên bố trước khi hoàn tất `C03`–`C05` & `Q01` với 100% pass trên tất cả các lớp đối chiếu tương ứng với dải năm đã chọn (`1901–2100` Phương án A, hoặc `1900–2100` Phương án B, hoặc thu hẹp nếu phát hiện sai lệch chưa khắc phục).

---

## 2. Nguồn Oracle Độc lập & Chiến lược Đối chiếu 3 Lớp

### 2.1 Danh mục Nguồn Độc lập (`sourceIds`)

| `sourceId` | Nguồn dữ liệu / Cơ quan | Phạm vi & Múi giờ | License & Điều kiện sử dụng | Vai trò trong kiểm chứng (`C03`–`Q01`) |
|---|---|---|---|---|
| `src-gregorian-iso` | Chuẩn lịch Gregorian (ISO 8601 / toán học dân dụng thuần túy) | Toàn dải | Chuẩn mở quốc tế | Kiểm chứng ngày nhuận dương lịch thế kỷ (`1900`, `2000`, `2100`), weekday (`1..7`), độ dài tháng dương `28..31`. |
| `src-nasa-phases` | **NASA / Fred Espenak** — *Six Millennium Catalog of Phases of the Moon* (`astropixels.com`) | `1900–2100` (và rộng hơn), **`UT`** | Miễn phí tái sử dụng có ghi nhận nguồn | **Lớp 1:** Đối chiếu toàn bộ ~2.485 thời điểm Sóc `UT + 7h`; lập danh sách ca nhạy cảm `23:55–00:05 UTC+7` ($\Delta T$) và lệch VN/TQ `23:00–23:59 UTC+7`. |
| `src-hko-calendar` | **Hong Kong Observatory (HKO)** — *Gregorian-Lunar Calendar Conversion Table* (`DATA.GOV.HK`) | `1901–2100`, **`UTC+8`** | HKSARG Open Data Terms (miễn phí đối chiếu, không bán lại raw data) | **Lớp 2:** Cross-check hàng loạt `~73.049` ngày `1901–2100`. Mọi tháng không thuộc cửa sổ lệch 1h phải trùng 100%; mọi tháng lệch phải khớp giải thích từ Lớp 1 & nguồn Việt Nam. |
| `src-hoang-xuan-han` | **GS. Hoàng Xuân Hãn** — *Lịch và lịch Việt Nam* (`1982`) | Quy tắc lịch pháp VN | Bản quyền tác giả/NXB (trích dẫn tham khảo quy tắc, không phát tán toàn văn) | Chuẩn hóa quy tắc Đông chí / tháng 11 / tháng không Trung khí (kể cả ca `2033–2034`). |
| `src-le-thanh-lan` | **PGS.TS. Lê Thành Lân** — *Lịch hai mươi mốt thế kỷ (0001–2100)* | `1544–2100`, Việt Nam | Bản quyền xuất bản (tra cứu đối chiếu thủ công các mốc fixture, không sao chép nguyên bảng) | **Lớp 2/3 (Oracle VN):** Đối chiếu thủ công các mốc Tết, năm lệch VN–TQ (`1985`, `2007`), năm `1900` (nếu chọn Phương án B), mốc `1967–1968`/`1975` và các năm nhuận phức tạp. |
| `src-vn-laws-tz` | Quyết định `121-CP` (`1967`) & `134/2002/QĐ-TTg` (`2002`) | Pháp lý VN (`UTC+7`) | Văn bản quy phạm pháp luật công khai | Căn cứ múi giờ `Asia/Ho_Chi_Minh` (`UTC+7`) và mốc lịch sử `1968`/`1975`. |
| `src-cultural-s04` | *(Placeholder `S04`)* Nguồn cho Can Chi, Tiết khí, Giờ Hoàng đạo | Theo `S04` (`ADR-008`) | Chốt tại `S04` / `G02` | Oracle riêng cho `C07`–`C09`; nếu chưa có nguồn hợp lệ → test `CulturalInfo.status === "unavailable"`. |
| `src-holiday-s05` | *(Placeholder `S05`)* Nguồn cho Ngày lễ & Lịch nghỉ chính thức | Theo `S05` (`ADR-014`) | Chốt tại `S05` / `G02` | Oracle riêng cho `C06` (`public-holiday`, `commemoration`, `tradition`). |

### 2.2 Quy trình Thực thi 3 Lớp tại `C03` & `Q01`
- **Lớp 1 (NASA `UT + 7h`):** Tải/parse bảng pha Trăng từ `src-nasa-phases` trong `[minSolarYear - 2 .. maxSolarYear + 2]`. Cộng `+7h`, trích xuất ngày dân dụng `UTC+7` của từng ngày Sóc, so khớp với ngày mùng 1 của `lunarToSolar({ ..., day: 1 })`. Xuất báo cáo mọi điểm Sóc có phần giờ nằm trong `[23:00..23:59]` hoặc `[00:00..00:05]` `UTC+7`.
- **Lớp 2 (HKO `UTC+8` + Lê Thành Lân):** Chạy script đối chiếu `1901-01-01`..`2100-12-31` giữa `packages/calendar-engine` (`UTC+7`) và bảng HKO (`UTC+8`). Kỳ vọng:
  - Các ngày **không** thuộc tháng có Sóc/Trung khí trong cửa sổ nhạy cảm `23:00–00:00 UTC+7` phải trùng **100%** với HKO.
  - Toàn bộ danh sách các ngày/tháng **khác** HKO phải là **tập con hợp lệ** giải thích được bằng sự kiện thiên văn Lớp 1 (`23:00–23:59 UTC+7`) **và** được xác minh khớp thủ công với `src-le-thanh-lan` (và `src-hoang-xuan-han` cho tháng nhuận).
- **Lớp 3 (Golden Fixtures & Property Tests):** Đóng băng các ca đã xác minh thành bộ JSON bất biến trong `packages/calendar-engine/tests/fixtures/`, kèm `property` tests toàn dải.

---

## 3. Cấu trúc Manifest & Schema Golden Fixture (`packages/calendar-engine/tests/fixtures/`)

```text
packages/calendar-engine/tests/fixtures/
├── manifest.json                 # Metadata tổng: rulesVersion, verifiedRange, danh sách files & checksums
├── solar-boundary.json           # Nhóm A: Gregorian, thế kỷ, invalid inputs, addSolarDays, weekday
├── lunar-boundary.json           # Nhóm B: Biên [minSolarYear..maxSolarYear], lunarYear = minSolarYear - 1, out-of-range
├── lunar-vn-vs-cn.json           # Nhóm C: Các mốc lệch UTC+7 vs UTC+8 (1985, 2007 và toàn bộ ca quét Lớp 1+2)
├── lunar-midnight-delta-t.json   # Nhóm D: Toàn bộ điểm Sóc trong 23:55–00:05 UTC+7 nhạy cảm ΔT
├── lunar-leap-months.json        # Nhóm E: Tháng nhuận (gồm 2033–2034), tháng 29/30 ngày, invalid leap/day
├── lunar-historical-tz.json      # Nhóm F: Mốc 1967–1968, 1975 (và toàn bộ tháng năm 1900 nếu chọn Phương án B)
├── grid-year-clock.json          # Nhóm G: MonthGrid (4–6 hàng), YearOverview, Clock Asia/Ho_Chi_Minh qua 00:00
└── fr07-unavailable.json         # Nhóm G*: Kiểm chứng fallback unavailable cho CanChi/SolarTerm/Hours trước khi mở Gate
```

*(Các file `holidays-golden.json` và `fr07-verified.json` sẽ bổ sung sau khi `S05` và `S04` hoàn tất đặc tả.)*

### Schema chuẩn của một Record Fixture

```json
{
  "id": "FIX-LUNAR-VNCN-1985-TET",
  "group": "lunar-vn-vs-cn",
  "operation": "solarToLunar",
  "requirementIds": ["FR-05", "AC-05.1", "DATA-CORE"],
  "input": { "year": 1985, "month": 1, "day": 21 },
  "expected": {
    "ok": true,
    "data": { "year": 1985, "month": 1, "day": 1, "isLeapMonth": false }
  },
  "sourceIds": ["src-le-thanh-lan", "src-nasa-phases", "src-hko-calendar"],
  "oracleNote": "Sóc 1985-01-21T02:28 UT = 09:28 UTC+7; năm trước lệch do Đông chí/Trung khí 1984 theo UTC+7 vs UTC+8 (TQ ăn Tết 1985-02-20).",
  "status": "pending-verification",
  "reviewedBy": "TBD_AT_C03",
  "reviewedAt": "TBD_AT_C03"
}
```
*(Lưu ý minh bạch: Mọi trường có hậu tố `TBD_AT_C03` hoặc `pending-verification` bắt buộc phải được điền bằng tra cứu thực tế và reviewer ký kiểm tra ở task `C03`.)*

---

## 4. Đặc tả Chi tiết Từng Ca Biên & Nguồn Expected Result Độc lập

### 4.1 Nhóm A — Gregorian Validation, Toán học Civil Date & Range Boundaries (`solar-boundary.json`)

| Fixture ID | Phép toán / Input | Expected Result | Nguồn độc lập (`sourceIds`) | Lý do biên |
|---|---|---|---|---|
| `FIX-SOL-LEAP-1900` | `validateSolarDate({ 1900, 2, 29 })` | `{ ok: false, code: "INVALID_DATE" }` | `src-gregorian-iso` | Năm đầu thế kỷ chia hết 100 nhưng không chia hết 400 → **không** nhuận (`AC-02.1`, `AC-02.3`). |
| `FIX-SOL-LEAP-2000` | `validateSolarDate({ 2000, 2, 29 })` | `{ ok: true, data: { 2000, 2, 29 } }` | `src-gregorian-iso` | Năm chia hết cho 400 → **có** ngày `29/02`. |
| `FIX-SOL-LEAP-2100` | `validateSolarDate({ 2100, 2, 29 })` | `{ ok: false, code: "INVALID_DATE" }` | `src-gregorian-iso` | Năm cuối thế kỷ chia hết 100 không chia hết 400 → **không** nhuận. |
| `FIX-SOL-LEAP-2024` | `validateSolarDate({ 2024, 2, 29 })` | `{ ok: true, data: { 2024, 2, 29 } }` | `src-gregorian-iso` | Năm nhuận thông thường. |
| `FIX-SOL-NONLEAP-2025` | `validateSolarDate({ 2025, 2, 29 })` | `{ ok: false, code: "INVALID_DATE" }` | `src-gregorian-iso` | Không tự đổi sang `01/03`. |
| `FIX-SOL-INV-FEB31` | `validateSolarDate({ 2026, 2, 31 })` | `{ ok: false, code: "INVALID_DATE" }` | `src-gregorian-iso` | Cấm silent normalization (`AC-05.3`, `TC-003`). |
| `FIX-SOL-INV-APR31` | `validateSolarDate({ 2026, 4, 31 })` | `{ ok: false, code: "INVALID_DATE" }` | `src-gregorian-iso` | Tháng 30 ngày. |
| `FIX-SOL-INV-SHAPE` | `month: 0`, `month: 13`, `day: 0`, `day: NaN`, `year: 2026.5` | `{ ok: false, code: "INVALID_DATE" }` | `src-gregorian-iso` | Kiểm tra nghiêm ngặt số nguyên; kiểm tra `INVALID_DATE` trước `OUT_OF_SUPPORTED_RANGE` (vd `1800-02-31` → `INVALID_DATE`). |
| `FIX-SOL-RNG-BELOW` | `validateSolarDate({ minSolarYear - 1, 12, 31 })` | `{ ok: false, code: "OUT_OF_SUPPORTED_RANGE" }` | `CalendarConfig` (`ADR-006`) | Ngay sát dưới biên `minSolarYear-01-01` (vd `1900-12-31` nếu Phương án A `1901–2100`). |
| `FIX-SOL-RNG-MIN` | `validateSolarDate({ minSolarYear, 1, 1 })` | `{ ok: true, ... }` | `CalendarConfig` (`ADR-006`) | Biên dưới hợp lệ (`prev` bị disable trên UI). |
| `FIX-SOL-RNG-MAX` | `validateSolarDate({ maxSolarYear, 12, 31 })` | `{ ok: true, ... }` | `CalendarConfig` (`ADR-006`) | Biên trên hợp lệ (`next` bị disable trên UI). |
| `FIX-SOL-RNG-ABOVE` | `validateSolarDate({ maxSolarYear + 1, 1, 1 })` | `{ ok: false, code: "OUT_OF_SUPPORTED_RANGE" }` | `CalendarConfig` (`ADR-006`) | Ngay sát trên biên `2101-01-01`. |
| `FIX-SOL-ADD-TRANS` | `addSolarDays({ 2024, 2, 28 }, 1)` / `addSolarDays({ 2025, 2, 28 }, 1)` / `addSolarDays({ 2025, 12, 31 }, 1)` / `addSolarDays({ 2026, 1, 1 }, -1)` | `{ 2024, 2, 29 }` / `{ 2025, 3, 1 }` / `{ 2026, 1, 1 }` / `{ 2025, 12, 31 }` | `src-gregorian-iso` | Giao tháng nhuận, giao tháng thường, giao năm dương (`AC-02.1`, `TC-004`). |
| `FIX-SOL-ADD-OOR` | `addSolarDays({ minSolarYear, 1, 1 }, -1)` & `addSolarDays({ maxSolarYear, 12, 31 }, 1)` | `{ ok: false, code: "OUT_OF_SUPPORTED_RANGE" }` | `CalendarConfig` | Đảm bảo nút `Ngày trước`/`Ngày sau` tại biên không vượt dải (`AC-02.2`). |
| `FIX-SOL-WEEKDAY` | `getWeekday` tại `{ 1901, 1, 1 }`, `{ 2000, 1, 1 }`, `{ 2026, 12, 17 }`, `{ 2100, 12, 31 }` | `2` (Thứ Ba), `6` (Thứ Bảy), `4` (Thứ Năm), `5` (Thứ Sáu) | `src-gregorian-iso` *(đã đối chiếu ISO weekday)* | Khớp quy ước `1 = Thứ Hai .. 7 = Chủ nhật`. |

### 4.2 Nhóm B — Giao biên `Lunar Year` Lệch Biên (`lunar-boundary.json`, `ADR-006`)

*(Tham số hóa theo `[minSolarYear, maxSolarYear]` được duyệt tại `S15`/`G02`; ví dụ minh họa cấu trúc biên với Phương án A `minSolarYear = 1901`, `maxSolarYear = 2100`.)*

| Fixture ID | Kịch bản & Input | Quy tắc Expected & Hành vi Bắt buộc | Nguồn đối chiếu độc lập tại `C03` |
|---|---|---|---|
| `FIX-LUN-BND-SOLMIN` | `solarToLunar({ year: minSolarYear, month: 1, day: 1 })` (vd `1901-01-01`) | `{ ok: true }`, bắt buộc `data.year === minSolarYear - 1` (năm âm `1900`). Giá trị `(month, day, isLeapMonth)` điền & kiểm chứng tại `C03`. | `src-nasa-phases` (`UT + 7h`), `src-le-thanh-lan` *(và `src-hko-calendar` đối chiếu phần giao `1901`)* |
| `FIX-LUN-BND-LOW-OOR` | `lunarToSolar({ year: minSolarYear - 1, month: 1, day: 1, isLeapMonth: false })` | `{ ok: false, code: "OUT_OF_SUPPORTED_RANGE" }` (vì ngày dương kết quả thuộc năm `minSolarYear - 1` < `minSolarYear-01-01`). | `src-nasa-phases` + `CalendarConfig` |
| `FIX-LUN-BND-LOW-IN` | `lunarToSolar` cho đúng ngày âm tương ứng `minSolarYear-01-01` (thuộc `lunarYear = minSolarYear - 1`, tháng 11/12) | `{ ok: true, data: { year: minSolarYear, month: 1, day: 1 } }`. | `src-nasa-phases`, `src-le-thanh-lan` |
| `FIX-LUN-BND-SOLMAX` | `solarToLunar({ year: maxSolarYear, month: 12, day: 31 })` (vd `2100-12-31`) | `{ ok: true }`, xác minh ngày âm cuối `2100` dựa trên Đông chí/Sóc `2100`–`2101` (dùng vùng đệm `maxSolarYear + 2`). | `src-nasa-phases`, `src-hko-calendar`, `src-le-thanh-lan` |
| `FIX-LUN-BND-HIGH-OOR` | `lunarToSolar({ year: maxSolarYear, month: 12, day: 25, isLeapMonth: false })` (và ngày cuối tháng Chạp năm âm `maxSolarYear` rơi sang tháng `01`/`02` năm `maxSolarYear + 1`) | `{ ok: false, code: "OUT_OF_SUPPORTED_RANGE" }` — tuyệt đối không trả ngày dương thuộc `maxSolarYear + 1`. | `src-nasa-phases`, `src-hko-calendar` |
| `FIX-LUN-OPT-BOUNDARY` | `getLunarMonthOptions(minSolarYear - 1)` & `getLunarMonthOptions(maxSolarYear)` | Trả đủ `12`/`13` tháng (vùng đệm `±2`), các tháng rơi hoàn toàn ngoài biên dương có `rangeCoverage: "out-of-range"`, tháng cắt biên có `"partial-in-range"`. | `src-nasa-phases`, `src-le-thanh-lan` |

### 4.3 Nhóm C — Khác biệt Việt Nam (`UTC+7`) vs Trung Quốc (`UTC+8`) (`lunar-vn-vs-cn.json`)

| Fixture ID | Sự kiện / Mốc năm | Ngày dương (VN `UTC+7`) | So sánh với TQ (`UTC+8`) | Nguồn độc lập & Ghi chú kiểm chứng |
|---|---|---|---|---|
| `FIX-VNCN-1985-TET` | **Mùng 1 Tết Ất Sửu `1985`** | **`1985-01-21`** (`lunar: 1985-01-01, isLeapMonth: false`) | TQ `UTC+8`: `1985-02-20` (lệch 1 tháng do tháng nhuận/Đông chí khác phía nửa đêm) | `src-le-thanh-lan`, `src-nasa-phases`, `src-hko-calendar` *(đã ghi nhận tại `S01`; kiểm tra chi tiết giờ Sóc tại `C03`)*. |
| `FIX-VNCN-2007-TET` | **Mùng 1 Tết Đinh Hợi `2007`** | **`2007-02-17`** (`lunar: 2007-01-01, isLeapMonth: false`) | TQ `UTC+8`: `2007-02-18` (lệch 1 ngày do Sóc rơi vào `23:xx UTC+7` = `00:xx UTC+8`) | `src-le-thanh-lan`, `src-nasa-phases`, `src-hko-calendar` *(đã ghi nhận tại `S01`; kiểm tra chi tiết giờ Sóc tại `C03`)*. |
| `FIX-VNCN-SCAN-ALL` | Toàn bộ các tháng trong `[minSolarYear..maxSolarYear]` có Sóc hoặc Trung khí rơi trong **`23:00–23:59 UTC+7`** | `pending-verification-at-C03` | Lệch 1 ngày Sóc hoặc dịch tháng nhuận so với HKO `UTC+8` | Tự động trích xuất từ `src-nasa-phases` (`UT + 7h`) giao với `src-hko-calendar` (`UTC+8`) tại `C03`, sau đó đối chiếu thủ công từng ca với `src-le-thanh-lan`. |

### 4.4 Nhóm D — Điểm Sóc Sát Nửa Đêm `23:55–00:05 UTC+7` (`lunar-midnight-delta-t.json`)
- **Mục đích:** Kiểm soát rủi ro sai số $\Delta T$ hoặc làm tròn thuật toán thiên văn làm đảo ngày mùng 1 âm lịch quanh mốc `00:00:00 UTC+7`.
- **Cách xây dựng tại `C03`:**
  1. Quét toàn bộ bảng `src-nasa-phases` trong `[minSolarYear - 2 .. maxSolarYear + 2]`.
  2. Chọn toàn bộ các điểm Sóc mà `UT + 7h` rơi trong cửa sổ **`23:50:00–00:10:00 UTC+7`** (mở rộng ±10 phút quanh nửa đêm để an toàn hơn ngưỡng ±5 phút).
  3. Mỗi điểm ghi thành 1 fixture `FIX-MIDNIGHT-YYYY-MM`, đối chiếu với `src-le-thanh-lan` (với lịch sử VN) và so sánh sai số giữa `astronomy-engine` (`4B`) vs `NASA Espenak`. Nếu có bất kỳ sai lệch phút nào làm đổi ngày → mở cảnh báo trước `C04` và xử lý theo `ADR-016` §3.

### 4.5 Nhóm E — Tháng Nhuận Âm lịch & Độ dài Tháng 29/30 (`lunar-leap-months.json`)

| Fixture ID | Kịch bản kiểm thử | Expected Result / Quy tắc kiểm chứng | Nguồn độc lập (`sourceIds`) |
|---|---|---|---|
| `FIX-LEAP-2033-M11` | **Chu kỳ đặc biệt `2033–2034` (nhuận tháng 11)** | Xác minh chuỗi tháng quanh Đông chí `2033`–`2034`: tháng 11 nhuận bắt đầu **`2033-12-22`**, kết thúc **`2034-01-19`** (`isLeapMonth: true`, `month: 11`, `29` ngày). | `src-hoang-xuan-han`, `src-le-thanh-lan`, `src-nasa-phases` *(đã ghi nhận mốc từ `S01`; xác minh từng ngày đầu/cuối tại `C03`)*. |
| `FIX-LEAP-POSITIONS` | Các năm có tháng nhuận nằm ở đầu/giữa/cuối năm (tháng `2`, `4`, `6`, `7`, `10`, `11`) | Thu thập ít nhất `10` năm nhuận tiêu biểu trong dải hỗ trợ ở `C03`; kiểm tra cả `lunarToSolar({ ..., isLeapMonth: false })` và `lunarToSolar({ ..., isLeapMonth: true })` phải trả **hai ngày dương khác nhau**. | `src-nasa-phases`, `src-hko-calendar`, `src-le-thanh-lan` |
| `FIX-LEAP-INV-FLAG` | `lunarToSolar` với `isLeapMonth: true` cho năm/tháng **không** có tháng nhuận đó (vd `2026-06-15, isLeapMonth: true` nếu năm 2026 không nhuận tháng 6 — xác nhận lại cấu trúc năm 2026 ở `C03`) | `{ ok: false, code: "INVALID_LEAP_MONTH" }`. | `src-nasa-phases`, `src-hko-calendar` |
| `FIX-LEAP-DAY30-29` | `lunarToSolar` nhập `day: 30` cho tháng âm chỉ có `29` ngày (`tháng thiếu`) | `{ ok: false, code: "INVALID_LUNAR_DAY" }`. | `src-nasa-phases`, `src-hko-calendar` |
| `FIX-LEAP-CHAPH-29-30` | Ngày cuối năm âm (29 vs 30 tháng Chạp) chuyển sang ngày Giao thừa dương tương ứng | Khớp ngày Giao thừa và ngày mùng 1 Tết kế tiếp (`addSolarDays(..., 1)` phải là mùng 1 tháng 1). | `src-nasa-phases`, `src-le-thanh-lan` |

### 4.6 Nhóm F — Mốc Lịch sử Múi giờ Việt Nam & Năm `1900` (`lunar-historical-tz.json`)
- **Mốc `1967–1968` (`121-CP`) và `1975` (`13/06/1975`):**
  - Kiểm chứng rằng Engine áp dụng nhất quán quy ước hồi tố `UTC+7` (`ADR-005` nếu được duyệt ở `S15`/`G02`) cho toàn bộ năm `1967`, `1968`, `1975`.
  - Liệt kê các tháng (nếu có) trong `1960–1975` có Sóc rơi vào `23:00–23:59 UTC+7` để đối chiếu ghi chú giải thích trên trang `/gioi-thieu` (`SCR-07`).
- **Điều kiện nếu Chủ dự án chọn Phương án B (`1900–2100`) tại `D-S02-01`:**
  - Vì `src-hko-calendar` bắt đầu từ `1901`, `C03` bắt buộc thu thập đủ **12–13 điểm Sóc năm `1900`** từ `src-nasa-phases` (`UT + 7h`) và đối chiếu thủ công 100% với `src-le-thanh-lan` trước khi cho phép `minSolarYear = 1900`.

### 4.7 Nhóm G — `MonthGrid`, `YearOverview`, Clock Adapter & `FR-07 Unavailable` (`grid-year-clock.json` & `fr07-unavailable.json`)

| Fixture ID | Đối tượng kiểm thử | Kịch bản & Điều kiện Pass | Liên kết AC / TC |
|---|---|---|---|
| `FIX-GRID-WEEKS-4-5-6` | `getMonthGrid` | Tháng 28 ngày bắt đầu Thứ Hai (vd tháng `02/2021` — xác nhận `weekday = 1` cho `2021-02-01` ở `C03`) phải có **4 tuần**; tháng 31 ngày bắt đầu Chủ nhật phải có **6 tuần**; tổng số ô là `28`, `35` hoặc `42`; cột đầu luôn là Thứ Hai (`1`), cột cuối luôn là Chủ nhật (`7`). | `AC-03.1`, `TC-006` |
| `FIX-GRID-ADJACENT-OOR` | `getMonthGrid(minSolarYear, 1)` & `getMonthGrid(maxSolarYear, 12)` | Các ô thuộc `minSolarYear - 1` hoặc `maxSolarYear + 1` bắt buộc có `lunar: null`, `isInSupportedRange: false`, `isBoundaryDisabled: true`. | `AC-03.2`, `TC-006` |
| `FIX-YEAR-2024-2026` | `getYearOverview(2024)` & `getYearOverview(2026)` | Đúng 12 phần tử theo thứ tự `1..12`; `isSolarLeapYear: true` và `months[1].daysInMonth === 29` cho `2024`, ngược lại `false` và `28` cho `2026`; tổng `daysInMonth` = `366` vs `365`. | `AC-04.1`, `TC-007` |
| `FIX-CLOCK-ROLLOVER` | `Server Clock Adapter` (`apps/web`) | Tiêm instant `2026-12-17T16:59:50Z` (`23:59:50 UTC+7`) và `2026-12-17T17:00:05Z` (`00:00:05 UTC+7` ngày `18/12/2026`) khi `process.env.TZ` đặt lần lượt `UTC`, `America/Los_Angeles`, `Asia/Tokyo` → trả đúng `2026-12-17` rồi `2026-12-18`. | `AC-01.1`, `AC-01.3`, `TC-001`, `TC-021` |
| `FIX-FR07-UNAVAILABLE` | `getDayInfo` khi `culturalConfig` tắt hoặc thiếu `sourceIds` | `solar`, `lunar`, `weekday` vẫn trả `ok: true` đầy đủ; `canChi`, `solarTerm`, `auspiciousHours` trả `{ status: "unavailable", reason }` (không trả giá trị mặc định giả). | `AC-07.2`, `TC-012`, `ADR-016` |

*(Ghi chú: Bộ fixture chi tiết cho `FR-06` `holidays` sẽ bổ sung từ `S05` tại `C06`; bộ fixture cho `FR-07` `verified` sẽ bổ sung từ `S04` tại `C07`–`C09` nếu từng thành phần đạt Gate.)*

### 4.8 Nhóm H — Property-Based & Exhaustive Invariant Tests (`tests/property/`)

Chạy tự động trên toàn bộ tập ngày hợp lệ trong `[minSolarYear-01-01 .. maxSolarYear-12-31]` (`~73.049` ngày cho `1901–2100`, hoặc `~73.414` ngày cho `1900–2100`):

1. **Exhaustive Round-trip (`P1`):** Với mọi `s ∈ [minSolarYear-01-01 .. maxSolarYear-12-31]`: `lunarToSolar(solarToLunar(s))` phải trả `{ ok: true, data: s }`.
2. **Monotonicity (`P2`):** Với mọi ngày `s` và `sNext = addSolarDays(s, 1)` trong range, đặt `l = solarToLunar(s)` và `lNext = solarToLunar(sNext)`:
   - Nếu cùng tháng (`l.year === lNext.year && l.month === lNext.month && l.isLeapMonth === lNext.isLeapMonth`) → bắt buộc `lNext.day === l.day + 1`.
   - Nếu sang tháng mới → bắt buộc `lNext.day === 1` và `l.day ∈ { 29, 30 }`, đồng thời bước chuyển tháng tuân đúng thứ tự trong `getLunarMonthOptions(l.year)` (hoặc chuyển sang tháng 1 năm `l.year + 1`).
3. **Month Length & Option Consistency (`P3`):** Với mọi `lunarYear ∈ [minSolarYear - 1 .. maxSolarYear]`: `getLunarMonthOptions(lunarYear)` có đúng `12` hoặc `13` tháng; tối đa `1` tháng có `isLeapMonth === true`; mọi tháng có `daysInMonth ∈ { 29, 30 }`; mọi tháng `isLeapMonth === true` có `month` trùng với tháng ngay liền trước nó.
4. **Strict No-Normalization (`P4`):** Sinh tập input lỗi (tháng `0`/`13`, ngày `0`/`31`/`32`, ngày `29/02` năm thường, ngày `30` ở tháng âm 29 ngày, `isLeapMonth: true` ở tháng không nhuận) → 100% trả `ok: false` với mã lỗi tương ứng.
5. **Grid Partition (`P5`):** Mọi `MonthGrid(y, m)` không bỏ sót và không trùng bất kỳ ngày nào trong tháng `(y, m)`, và mỗi hàng đều dài đúng `7` ô bắt đầu Thứ Hai.

---

## 5. Tiêu chí Nghiệm thu Bộ Fixture (`C03` Exit) & Quy trình Regression

### 5.1 Điều kiện Đạt để Mở khóa `C04` / `C05` & `Q01`
1. `manifest.json` có đầy đủ `sourceIds`, phiên bản nguồn, ngày truy cập/kiểm tra, và chữ ký review (`reviewedBy`, `reviewedAt`).
2. **0% ca `pending-c03` còn sót** trong dải năm phát hành được duyệt.
3. Đối chiếu Lớp 1 (`NASA UT + 7h`) và Lớp 2 (`HKO UTC+8` + *Lê Thành Lân* cho mọi tháng lệch VN–TQ và năm `1900` nếu có) đạt **100% giải thích minh bạch & khớp không sai sót**.
4. Các ca `FR-07` (`Can Chi`, `Tiết khí`, `Giờ Hoàng đạo`) chỉ được gắn nhãn `verified` nếu đạt đủ `S04` + `G02` Gate; ngược lại giữ fixture kiểm thử trạng thái `unavailable` theo `ADR-016`.

### 5.2 Quy trình Cập nhật Khi Phát hiện Lỗi Dữ liệu (`ADR-016` §3)
1. Tiếp nhận phản ánh kèm đối chiếu với nguồn gốc (`src-nasa-phases`, `src-le-thanh-lan`, văn bản Nhà nước).
2. Thêm ngay một ca **regression fixture** mới vào `packages/calendar-engine/tests/fixtures/regression.json` (tái hiện lỗi trước khi sửa).
3. Sửa thuật toán/snapshot dữ liệu; nâng `engineVersion` hoặc `rulesVersion` + ghi changelog.
4. Chạy lại toàn bộ unit, golden fixtures (Lớp 1–3) và property tests đạt **100% pass**.
5. Invalidate cache Next.js/CDN gắn `rulesVersion` cũ theo thiết kế tại `S13`.

---

## 6. Trạng thái Triển khai Bộ Fixture Độc lập (`C03` — `2026-12-19`)

Bộ Golden Fixture độc lập theo đặc tả trên đã được xây dựng hoàn chỉnh và kiểm chứng toàn vẹn tại [`packages/calendar-engine/tests/fixtures/manifest.json`](../../packages/calendar-engine/tests/fixtures/manifest.json) (phiên bản `c03-2026.1`, chờ Reviewer Agent nghiệm thu `C03`):

- **Phạm vi đối chiếu:** Dải mục tiêu `1901–2100` (Phương án A đã duyệt tại `S15`/`G02`) cùng vùng đệm thiên văn `1899–2102`, múi giờ `Asia/Ho_Chi_Minh` (`UTC+7`).
- **Kết quả quét Oracle Lớp 1 (NASA/Fred Espenak `phases1801`–`2101` + `soleq2001`) & Lớp 2 (HKO `T1901e.txt`–`T2100e.txt`):**
  - `2.523` điểm Sóc vùng đệm `1899–2102` (`0` gap bất thường), `2.474` điểm Sóc trong `1901–2100 UTC+7`, khớp `73.049` ngày / `2.474` tháng trong bảng HKO `1901–2100`.
  - `82` điểm Sóc rơi vào cửa sổ `23:00–23:59 UTC+7` (`77` điểm lùi `1` ngày so với HKO `UTC+8`, `5` điểm trùng ngày HKO đã giải thích tường minh: `1914`/`1916`/`1920` trước mốc 1929 kinh tuyến Bắc Kinh và `2057`/`2097` sai khác $\Delta T$ sát `00:00 UTC+8`).
  - `34` điểm Sóc rơi vào cửa sổ nhạy cảm $\Delta T$ mở rộng `23:50–00:10 UTC+7`.
- **8 file fixture JSON + `manifest.json` (`249` cases, `0` `pending-verification`, `0` `TBD_AT_C03`, `0` `month = 13`):**
  - [`solar-boundary.json`](../../packages/calendar-engine/tests/fixtures/solar-boundary.json) (`28` cases — đã chạy pass `100%` trực tiếp trên `packages/calendar-engine/src/solar/`)
  - [`lunar-boundary.json`](../../packages/calendar-engine/tests/fixtures/lunar-boundary.json) (`14` cases)
  - [`lunar-vn-vs-cn.json`](../../packages/calendar-engine/tests/fixtures/lunar-vn-vs-cn.json) (`94` cases: `12` mốc lịch sử đầy đủ + `82` điểm Sóc `23:00–23:59 UTC+7`)
  - [`lunar-midnight-delta-t.json`](../../packages/calendar-engine/tests/fixtures/lunar-midnight-delta-t.json) (`34` cases: toàn bộ `23:50–00:10 UTC+7`)
  - [`lunar-leap-months.json`](../../packages/calendar-engine/tests/fixtures/lunar-leap-months.json) (`53` cases: chu kỳ `2033–2034` nhuận tháng 11 + `16` năm nhuận tiêu biểu tháng `2..9` + negative validation + Giao thừa/Tết `2024–2026` khớp `9441/TB-BNV`)
  - [`lunar-historical-tz.json`](../../packages/calendar-engine/tests/fixtures/lunar-historical-tz.json) (`12` cases: `1967`, `1968`, `1975` & `1960–1975` theo `ADR-005`)
  - [`grid-year-clock.json`](../../packages/calendar-engine/tests/fixtures/grid-year-clock.json) (`10` cases)
  - [`fr07-unavailable.json`](../../packages/calendar-engine/tests/fixtures/fr07-unavailable.json) (`4` cases)
- **Kiểm thử toàn vẹn tự động:** [`packages/calendar-engine/tests/unit/fixtures/fixture-integrity.test.ts`](../../packages/calendar-engine/tests/unit/fixtures/fixture-integrity.test.ts).
