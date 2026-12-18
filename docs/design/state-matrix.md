# Ma trận Trạng thái Toàn Hệ thống & Quy chuẩn Microcopy — Lịch Việt

- **Task ID:** `U11` — Thiết kế responsive, accessibility và state matrix *(Phase U: `U01`–`U13`)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`IN_REVIEW`** *(Hợp nhất toàn bộ trạng thái hệ thống, component phức tạp, lỗi HTTP/API, chuyển tiếp đồng hồ `Asia/Ho_Chi_Minh` và microcopy tiếng Việt chuẩn trước `U12` Prototype & Gate `U13`/`G02`; chờ Reviewer Agent kiểm định độc lập)*
- **Ràng buộc Giai đoạn Design:** Tài liệu này chỉ đặc tả state machine, hành vi UI và microcopy **trước Design Gate `G02`**. **KHÔNG** tạo code thực thi trong `apps/web/` hay `packages/calendar-engine/`, **KHÔNG** tạo DB thật, **KHÔNG** dùng `month = 13`, và **KHÔNG** bịa dữ liệu lịch/lễ/Can Chi/giờ tốt.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2 — §13 *State matrix chung và microcopy*, §11.4–§11.5, §12)
  - [02-ui-ux-design.md](../02-ui-ux-design.md) & [flows.md](./flows.md) (`U01` — `DONE`)
  - [design-system.md](./design-system.md) (`U02` — `DONE`) & [components.md](./components.md) (`U03` — `DONE`)
  - [interfaces.md](./interfaces.md) (`S11` — `DONE`) · [routing-seo.md](./routing-seo.md) (`S12` — `DONE`) · [render-cache.md](./render-cache.md) (`S13` — `DONE`) · [security-operations.md](./security-operations.md) (`S14` — `DONE`)
  - Screen Specs (`U03`–`U10` — `DONE`): [SCR-00-shell.md](./screens/SCR-00-shell.md) · [SCR-01-home.md](./screens/SCR-01-home.md) · [SCR-02-day.md](./screens/SCR-02-day.md) · [SCR-03-month.md](./screens/SCR-03-month.md) · [SCR-04-year.md](./screens/SCR-04-year.md) · [SCR-05-converter.md](./screens/SCR-05-converter.md) · [SCR-06-holidays.md](./screens/SCR-06-holidays.md) · [SCR-07-support.md](./screens/SCR-07-support.md)
  - [responsive-a11y.md](./responsive-a11y.md) *(Đồng đầu ra của `U11`)*
  - [traceability.md](../requirements/traceability.md) (`FR-01`–`FR-07`, `FR-12`, `TC-001`–`TC-023`)

---

## 1. Nguyên tắc Bất biến về Trạng thái & Tính Trung thực Dữ liệu (`AC 2`)

1. **Phân tầng Cô lập Dữ liệu (`ADR-008`, `ADR-016`):**
   - `DATA-CORE` (Dương, thứ, âm, `isLeapMonth`, lưới tháng/năm) & `DATA-REF` (ngày lễ `published`, `RuleSource`) là tầng lõi **không bao giờ bị phá hỏng** bởi trạng thái `"unavailable"` của `DATA-CULT` (`FR-07`: `canChi`, `solarTerm`, `auspiciousHours`).
2. **Không Âm thầm Chuẩn hóa Ngày Sai (No Silent Normalization — `AC-02.3`, `AC-05.3`):**
   - Đường dẫn hoặc input sai lịch Gregorian (`31/02/2026`, `29/02/1900`, `29/02/2100`, `month=13`, `30` âm ở tháng 29 ngày) phải trả **`404`** (trên route SSR) hoặc **`422`** gắn đúng trường lỗi (trên `SCR-05`), **tuyệt đối không** âm thầm đổi thành `03/03` hay `01/03`.
3. **Không Dữ liệu Giả Khi Lỗi hoặc Thiếu Nguồn:**
   - Khi DB/Snapshot/Engine trả `503 DATA_UNAVAILABLE` hoặc timeout ở client: hiển thị `ErrorState` / `StatusBanner` có CTA phục hồi, **tuyệt đối không** dùng JS tính nhẩm dự phòng ở trình duyệt và không render ngày âm giả.
   - Khi `CulturalInfo.status === "unavailable"`: ẩn riêng phần thiếu hoặc hiện thông báo trung lập *"Thông tin này đang được xác minh."* kèm link `/gioi-thieu#van-hoa`.
4. **Minh bạch Tháng Nhuận & Lịch Nghỉ (`ADR-006`, `S05`):**
   - Mọi trạng thái liên quan đến tháng nhuận âm lịch đều dùng `isLeapMonth: boolean` + chữ **`"nhuận"`** (vd: `"Tháng 6 nhuận"`, badge `Tháng nhuận`), cấm `month = 13`.
   - Không khẳng định `"Nghỉ chính thức"` khi `isOfficialDayOff === false` (`commemoration`, `tradition`, `annotate-swap`) hoặc khi `hasOfficialOverridesForYear === false`.

---

## 2. Ma trận Trạng thái Toàn Hệ thống (Global, Clock, Navigation & Resilience)

| Mã Trạng thái | Bối cảnh / Điều kiện Kích hoạt | Hiển thị UI & Tokens (`U02`) | Hành vi Chuyển tiếp, Cache & Accessibility |
|---|---|---|---|
| **`G-01` `initial-ssr-ready`** | Tải bất kỳ trang `SCR-01`–`SCR-04`, `SCR-06`, `SCR-07` (`200 OK`) | Render đầy đủ nội dung lõi trong SSR HTML ngay lần tải đầu, giữ nguyên kích thước khối để `CLS <= 0.1`. | Không cần JS vẫn đọc được dương/âm/lễ/điều hướng (`TC-017`). |
| **`G-02` `client-navigating`** | Chuyển route hoặc tải dữ liệu island (`CompactMonthGrid` ở `SCR-01`, `DayDetailPanel` ở `SCR-03`, toggle `SCR-06`) | Giữ nguyên thanh điều hướng & nội dung cũ hoạt động được; hiện `Skeleton` đúng kích thước vùng cập nhật (`aria-busy="true"`). | Không khóa màn hình bằng spinner toàn trang; hỗ trợ hủy/chặn request trễ qua `AbortController` + `requestId`. |
| **`G-03` `midnight-rollover-home`** | Đồng hồ server `Asia/Ho_Chi_Minh` (`UTC+7`) qua `00:00:00` khi người dùng đang mở `/` (`SCR-01`) | Timer (`nextVnMidnightUtcMs` + jitter `1.5–3.5s`) hoặc `visibilitychange`/`focus` gọi `GET /api/v1/calendar/today` (`no-store`); nếu đổi ngày → `router.refresh()` cập nhật toàn trang sang ngày VN mới. | Không phụ thuộc đồng hồ máy người dùng (`TC-001`, `TC-021`). |
| **`G-04` `midnight-sync-failed`** | Qua `00:00 VN` trên `/` nhưng gọi `/api/v1/calendar/today` bị lỗi mạng/`5xx` | Không xóa trắng dữ liệu đang có; hiện `StatusBanner` (`tone="warning"`, `role="status"`): *"Đã sang ngày mới theo giờ Việt Nam nhưng chưa thể tự động cập nhật. Vui lòng tải lại trang."* + nút **`Tải lại`** / **`Thử lại`**. | Giữ đường thoát an toàn, không hiển thị ngày âm sai. |
| **`G-05` `fixed-date-lock`** | Đang mở `/lich-ngay/YYYY-MM-DD` (`SCR-02`) và đồng hồ VN bước qua `00:00:00` (hoặc user bấm `F5`) | URL và nội dung ngày `YYYY-MM-DD` **giữ nguyên cố định**, không tự nhảy sang ngày hôm nay mới (`AC-02.5`). | Chỉ link **`Hôm nay`** trên Header / `DateNavigator` mới đưa về `/`. |
| **`G-06` `mobile-drawer-open`** | Viewport `< 1024px`, user bấm `☰ Menu` (`#lv-mobile-menu-trigger`) | Overlay backdrop `rgba(35,37,34,0.45)` + Panel trượt `width: min(320px, 88vw)`, 5 mục MVP + `Giới thiệu`, `Chính sách`, nút `[✕]` `44×44px`. | Đặt `inert` lên nền ngoài, khóa cuộn `body`, focus trap bên trong Drawer; `Escape`/backdrop/chọn link đóng Drawer và trả focus về `#lv-mobile-menu-trigger`. |
| **`G-07` `reduced-motion-active`** | Hệ điều hành bật `@media (prefers-reduced-motion: reduce)` | Drawer hiện/ẩn tức thì; `Skeleton` hiển thị khối màu tĩnh `#EFECE6` (tắt shimmer); hover/focus chuyển màu tức thì (`0.01ms`). | Tuân thủ `FR-12` (`TC-022`), không mất trạng thái thông báo. |
| **`G-08` `rate-limited-429`** | Client gọi `/api/v1/*` vượt ngưỡng rate limit (`S14`) | `StatusBanner` (`tone="warning"`, `role="alert"`): *"Bạn đã thao tác quá nhanh. Vui lòng chờ giây lát rồi thử lại."* + nút **`Thử lại`**. | Giữ nguyên input trên `SCR-05` hoặc dữ liệu cũ trên `SCR-01`/`03`/`06`. |
| **`G-09` `service-unavailable-503`** | DB/RuleSnapshot lỗi hoặc LKG quá hạn (`DATA_UNAVAILABLE`) | SSR render `SCR-07` `ErrorState` (`HTTP 503`, `Cache-Control: no-store`, `noindex, nofollow`, ẩn Breadcrumb): *"Chưa thể tải dữ liệu lịch. Vui lòng thử lại."* + `requestId` ngắn + CTA **`Thử lại`**, **`Về Hôm nay`**. | **0 stack trace, 0 SQL, 0 ngày âm giả**. |
| **`G-10` `unexpected-error-500`** | Runtime exception bất ngờ trên server (`INTERNAL_ERROR`) | SSR render `SCR-07` `ErrorState` (`HTTP 500`, `Cache-Control: no-store`, `noindex, nofollow`, ẩn Breadcrumb) với cùng thông điệp an toàn + `requestId` ngắn + CTA **`Thử lại`**, **`Về Hôm nay`**. | Error Boundary chặn rò rỉ nội bộ (`TC-020`). |

---

## 3. Ma trận Trạng thái Chuyên sâu Theo Component Phức tạp (`AC 2`)

### 3.1 `CalendarCell` — 9 Trạng thái & Tổ hợp Lịch Tháng (`SCR-01`, `SCR-03`)

Mọi trạng thái phân biệt **đồng thời bằng màu + hình khối/viền + nhãn/ARIA** (không chỉ dựa vào màu sắc `AC-03.3`):

| Mã State | Điều kiện DTO (`MonthCell` + Route) | Hiển thị Thị giác (`design-system.md` §6.2C) | Semantics, Focus & Tương tác |
|---|---|---|---|
| **`CELL-01` `default`** | `isCurrentMonth && !isToday && !isSelected && !hasHoliday && !isBoundaryDisabled` | Nền `#FFFFFF`, viền `1px solid #E1DBD0`, số dương `#232522` (`#8A3438` chỉ khi `CN`, **`T7` luôn giữ `#232522`**), số âm `#5F625B` (`1/M` ở mùng 1). | `<Link>` tới `/lich-ngay/YYYY-MM-DD` (`SCR-01`) hoặc `/lich-thang/YYYY/MM?day=DD` (`SCR-03`). |
| **`CELL-02` `hover`** | Con trỏ di qua ô hợp lệ (`!isBoundaryDisabled`) | Nền `#F2ECE1`, viền `#8C857A`, không thay đổi kích thước ô (`no layout shift`). | Con trỏ `pointer`. |
| **`CELL-03` `focus`** | Di chuyển bằng `Tab` / `Arrow` (`:focus-visible`) | `outline: 2px solid #1268B3; outline-offset: -2px; position: relative; z-index: 2;`. | Roving `tabIndex={0}` trên `SCR-03`; `Enter`/`Space` kích hoạt chọn ô và **giữ nguyên focus tại ô**. |
| **`CELL-04` `today`** | `isToday && !isSelected` | Viền **`2px solid #A52B33`**, nền `#FFFFFF` (hoặc `#F7F0E2` nếu trùng lễ), badge/chấm **`"Hôm nay"`** (`#A52B33` trên `#F9E9E8`). | `aria-label` bắt buộc chứa `", Hôm nay"`. |
| **`CELL-05` `selected`** | `isSelected && !isToday` (`SCR-03`) | Nền đặc **`#A52B33`**, số dương & số âm màu **`#FFFFFF`**. | `aria-selected="true"` (trong `role="gridcell"`), `tabIndex={0}`. |
| **`CELL-06` `today-and-selected`** | **`isToday && isSelected`** (`SCR-03`) | Nền đặc **`#A52B33`**, chữ **`#FFFFFF`**, kèm **viền trong trắng `2px`** (`box-shadow: inset 0 0 0 2px #FFFFFF`) và chấm/nhãn **`"Hôm nay"`** sáng rõ để phân biệt đồng thời cả hai trạng thái. | `aria-selected="true"` + `aria-label` chứa cả `", Hôm nay, Đang chọn"`. |
| **`CELL-07` `holiday`** | `cell.hasHoliday === true` | Nếu không selected: nền `#F7F0E2`, chấm/biểu tượng lễ + tên rút gọn (`>= 768px`); nếu selected: giữ nền `#A52B33` + chấm trắng/nhãn icon lễ. | Tên lễ đầy đủ luôn đọc được trong `aria-label` và `DayDetailPanel` (cấm phụ thuộc hover tooltip). |
| **`CELL-08` `outside-month`** | `cell.isCurrentMonth === false && !cell.isBoundaryDisabled` | Nền `#F4EFE7`, chữ dương & âm **`#686B64`** (`4.73:1` WCAG AA), font weight mảnh hơn (`400`). *(Không làm mờ ngày cùng tháng như lỗi mockup `19`/`25`/`26`)*. | Bấm vào điều hướng `router.push` sang `/lich-thang/{adjY}/{adjMM}?day={adjDD}` (`AC-03`). |
| **`CELL-09` `disabled-boundary`** | `cell.isBoundaryDisabled === true` (thuộc `minSolarYear - 1` hoặc `maxSolarYear + 1`) | Nền `#EFECE6`, chữ `#767972`, không có hiệu ứng hover. | Render `<span aria-disabled="true">` (**không** gắn `<a href>` chết), bỏ qua hoặc báo ngoài phạm vi khi dùng phím mũi tên. |
| *(Bổ trợ)* **`leap-month-cell`** | `cell.lunar?.isLeapMonth === true` và `cell.lunar.day === 1` | Ô Mùng 1 hiển thị `1/{M}N` + ký hiệu `Nhuận`; `DayDetailPanel` gắn pill **`Tháng nhuận`** (`#7B5822` trên `#F7F0E2`). | `aria-label` đọc rõ `"mùng 1 tháng {M} nhuận âm lịch"`, **không** dùng `month = 13`. |

### 3.2 `DateNavigator` & `DatePicker` (`SCR-01`–`SCR-04`, `SCR-06`, `SCR-07 Out-of-Range`)

| Trạng thái | Điều kiện Kích hoạt | Hiển thị & Hành vi |
|---|---|---|
| **`NAV-01` `default`** | Ngày/tháng/năm nằm giữa `(minSolarYear, maxSolarYear)` | Nút `Trước` (`‹`), nút mở `DatePicker`, nút `Sau` (`›`), nút `Hôm nay`/`Năm nay` đều khả dụng (`<Link>` thật cho SSR). |
| **`NAV-02` `prev-disabled`** | Ở `minSolarYear-01-01` (`day`), `minSolarYear/01` (`month`), hoặc `minSolarYear` (`year`) | Nút `Trước` chuyển `<button type="button" disabled aria-disabled="true">` (`#EFECE6` / `#767972`), **không** gắn `<a href="#">`. |
| **`NAV-03` `next-disabled`** | Ở `maxSolarYear-12-31` (`day`), `maxSolarYear/12` (`month`), hoặc `maxSolarYear` (`year`) | Nút `Sau` chuyển `<button type="button" disabled aria-disabled="true">` (`#EFECE6` / `#767972`). |
| **`NAV-04` `picker-open`** | Click hoặc `Enter`/`Space` vào nút chọn ngày/tháng/năm | Mở popover/dialog chọn trực quan tiếng Việt (`Ngày`, `Tháng`, `Năm` giới hạn `[minSolarYear..maxSolarYear]`), `Escape`/click ngoài đóng và trả focus về nút trigger. |
| **`NAV-05` `picker-invalid-day`** | Đang chọn ngày `31` trên `DatePicker` rồi đổi `Tháng` sang `02` / `04` | **Không âm thầm nhảy sang `03/03`**. Báo nhắc chọn lại ngày hợp lệ trong số ngày thực tế (`28`/`29`/`30`) của tháng mới trước khi bấm `Đi tới`. |
| **`NAV-06` `picker-out-of-range`** | Nhập năm ngoài `[minSolarYear..maxSolarYear]` vào input năm của `DatePicker` | Hiển thị lỗi inline ngay trong dialog: *"Chỉ hỗ trợ từ năm {minSolarYear} đến {maxSolarYear}."* và chặn submit điều hướng sai. |

### 3.3 `CulturalInfo<T>` — Cổng Dữ liệu Văn hóa `FR-07` (`SCR-01`, `SCR-02`, `SCR-03`)

Ba thành phần `canChi`, `solarTerm`, `auspiciousHours` kiểm tra `status` **độc lập hoàn toàn**:

| Tổ hợp Trạng thái | Điều kiện DTO | Hiển thị Từng Khối (`SCR-01` / `SCR-02` / `SCR-03`) | Dữ liệu Lõi (`DATA-CORE`) & Disclaimer |
|---|---|---|---|
| **`CULT-01` `all-verified`** | Cả `canChi`, `solarTerm`, `auspiciousHours` đạt `status === "verified"` (sau Gate `C07`–`C09`) | • **Can Chi:** Năm/Tháng/Ngày theo `Hệ A` (`vn-canchi-tet-lunar-v1`).<br>• **Tiết khí:** Tên tiết khí, `transitionAt` (`+07:00` nếu `isTransitionDay`), `startedOn`, `previousTermName`.<br>• **Bảng giờ (`HourTable`):** Đủ **13 segments** phủ `[0, 1440)` (tách `00:00–01:00` Tý `after-midnight` và `23:00–24:00` Tý `before-midnight`), kèm nhãn chữ **`"Giờ Hoàng đạo"`** (`#24664C`/`#EAF4EF`) vs **`"Giờ Hắc đạo"`** (`#5F625B`/`#F4EFE7`). | Hiển thị đầy đủ `sourceIds` và tuyên bố: *"Thông tin ngày tốt, giờ tốt dựa trên quan niệm văn hóa dân gian, chỉ mang tính tham khảo."* |
| **`CULT-02` `partial-verified`** | Ví dụ `canChi` & `solarTerm` `"verified"`, nhưng `auspiciousHours` `"unavailable"` | Chỉ hiển thị phần `"verified"` kèm `sourceIds` & disclaimer; khối chưa duyệt (`auspiciousHours`) hiển thị trạng thái `unavailable` (hoặc ẩn có ghi chú). | Ngày dương, thứ, ngày âm, tháng nhuận, lễ (`DATA-CORE`/`DATA-REF`) **vẫn hiển thị 100%**. |
| **`CULT-03` `all-unavailable`** | Toàn bộ `FR-07` trả `status === "unavailable"` (mặc định trước khi qua Gate `C07`–`C09`) | Thẻ nền `#F4EFE7`, viền `1px solid #E1DBD0`, chữ `#5F625B`: *"Thông tin này đang được xác minh."* + link **`Tìm hiểu quy chuẩn kiểm chứng`** → `/gioi-thieu#van-hoa`. **Không vẽ 12 giờ mẫu giả hay Can Chi giả.** | Ngày dương, thứ, ngày âm, điều hướng và ngày lễ **hoạt động bình thường (`200 OK`)**. |

### 3.4 `HolidayOccurrence` & Bộ lọc Ngày lễ (`SCR-01`–`SCR-04`, `SCR-06`)

| Mã State | Điều kiện Kích hoạt | Hiển thị & Quy tắc Pháp lý / Dữ liệu (`S05`, `AC-06`) |
|---|---|---|
| **`HOL-01` `no-holiday-in-day`** | `dayInfo.holidays.length === 0` (`SCR-02`, `SCR-03`) | Hiển thị câu trung lập: *"Không có ngày lễ trong danh sách đã công bố."* — **không** coi là lỗi. |
| **`HOL-02` `badge-variants` (6 loại)** | Theo `category`, `isOfficialDayOff`, `dateBasis`, `ruleKey` | 1. `public-holiday` + `isOfficialDayOff=true` → **`Ngày lễ · Nghỉ chính thức`** (`#A52B33`/`#F9E9E8`, icon `CalendarCheck`).<br>2. `public-holiday` + `isOfficialDayOff=false` (trước hiệu lực luật) → **`Ngày lễ (Chưa nghỉ luật định)`** (`#5F625B`/`#F4EFE7`, icon `Calendar`).<br>3. `commemoration` → **`Kỷ niệm`** (`#5F625B`/`#F4EFE7`, icon `Flag`).<br>4. `tradition` → **`Truyền thống`** (`#7B5822`/`#F7F0E2`, icon `Sparkles`).<br>5. `monthly-observance` → **`Mùng 1 / Rằm`** (`#5F625B`/`#F4EFE7`, viền dashed, icon `Moon`).<br>6. `annotate-swap` (`isOfficialDayOff=false`) → **`Ngày làm việc (Hoán đổi)`** (`#125799`/`#EAF3FC`, icon `Briefcase`) + `announcementRef` + `appliesTo`. |
| **`HOL-03` `no-official-overrides`** | `hasOfficialOverridesForYear === false` (`SCR-06`) | Hiển thị `StatusBanner` (`tone="warning"`): *"Chưa có thông báo lịch nghỉ bổ sung hoặc hoán đổi chính thức cho năm {year}; danh sách dưới đây chỉ gồm các mốc cố định theo quy tắc đã công bố."* — **cấm suy đoán** ngày nghỉ bù. |
| **`HOL-04` `multi-event-same-day`** | >= 2 sự kiện khác `ruleKey` rơi cùng ngày dương | Giữ nguyên tất cả sự kiện theo thứ tự sort từ Engine (`public-holiday` → `commemoration` → `tradition`), không ghi đè làm mất sự kiện. |
| **`HOL-05` `leap-month-holiday`** | Sự kiện âm rơi vào tháng nhuận (`isLeapMonthOccurrence === true`) | Ghi rõ `"Tháng {M} nhuận Âm lịch"`, cấm `month = 13`. Các lễ `regular-only` chỉ hiện 1 lần ở tháng thường. |
| **`HOL-06` `filtered-empty`** | `SCR-06` bộ lọc trả `0` sự kiện | Render `EmptyState`: *"Không có sự kiện thuộc nhóm này trong năm {year}."* + nút **`Xóa bộ lọc`** (`min-height: 44px`). |
| **`HOL-07` `invalid-filter-query`** | URL có `?category=unknown` hoặc `?includeMonthly=2` (`SCR-06`) | Trả **`200 OK`**, fallback `all` / `includeMonthly=false` + `StatusBanner` (`tone="info"`, `role="status"`): *"Bộ lọc trên liên kết không hợp lệ nên đang hiển thị tất cả sự kiện."* |

### 3.5 `ConverterForm` & `ConverterResult` (`SCR-05` — 6 Trạng thái & Chống Race Condition)

```text
[Empty / Idle] ──(Nhập & bấm Đổi ngày)──► [Loading / Submitting]
      ▲                                      ├── 200 OK + reqId khớp ──► [Success (Result)]
      │                                      ├── 422 Field / Out-of-Range ──► [Field Error (Focus field #1)]
      │                                      └── 429 / 500 / 503 / Timeout ──► [API Error (Retry)]
      └────(Mọi chỉnh sửa input / Đổi Tab / Bấm Đặt lại: XÓA NGAY kết quả cũ!)────┘
```

| Mã State | Điều kiện Kích hoạt | Biểu mẫu (`ConverterForm`) | Vùng Kết quả (`ConverterResult`) | Focus, Tháng nhuận & Race Guard |
|---|---|---|---|---|
| **`CONV-01` `empty-idle`** | Mở `/doi-ngay-am-duong`, bấm `Đặt lại`, đổi tab chiều, **hoặc sửa bất kỳ ô input nào sau kết quả cũ** (`AC-05.4`) | Giữ input hiện tại (hoặc trống khi mới mở/reset), nút `Đổi ngày` (`Primary`) khả dụng. | Hiện `EmptyState`: *"Chưa có kết quả. Nhập ngày, tháng, năm và bấm Đổi ngày để xem kết quả."* **Ẩn hoàn toàn nút `Xem lịch ngày` & `Sao chép` của lần cũ.** | Nếu ở tab `Âm → Dương` mà đổi `Năm âm` làm mất tháng nhuận đang chọn: **gỡ chọn nhuận & báo lỗi tại `Loại tháng`**, không âm thầm chuyển sang tháng thường! |
| **`CONV-02` `submitting`** | Đang chờ `GET /api/v1/calendar/convert/*` | Nút `Đổi ngày` chuyển `disabled` (`#EFECE6` / `#767972`, `"Đang đổi ngày..."`); nút `Đặt lại` vẫn bấm được để hủy request. | Render `Skeleton` (`converter-result`) giữ đúng chiều cao thẻ (`CLS <= 0.1`). | Tăng `convertRequestSeqRef` + hủy request cũ qua `AbortController`. |
| **`CONV-03` `success`** | `200 OK` + pass Zod + `reqId === latest` | Giữ nguyên giá trị người dùng đã nhập. | Hiện ngày đích lớn (`tabular-nums`, `#A52B33`), thứ, `lunarLabelVi`, pill **`Tháng nhuận`** (nếu `isLeapMonth`), lễ (nếu có), Can Chi (chỉ nếu `verified`), CTA **`Xem lịch ngày`** + **`Sao chép`**. | `aria-live="polite"` công bố kết quả mới mà không làm giật focus ra khỏi vùng điều khiển. |
| **`CONV-04` `validation-error-422`** | Client pre-check hoặc API trả `422` (`INVALID_DATE`, `INVALID_LUNAR_DAY`, `INVALID_LEAP_MONTH`) | Giữ nguyên giá trị sai (`31/02`, `29/02/1900`, `30` âm ở tháng thiếu); viền `#B42318` + icon + lỗi ngay dưới trường (`error.fields`); nút `Đổi ngày` vẫn bấm được để re-validate. | Xóa kết quả cũ, hiển thị nhắc kiểm tra lại thông tin đã nhập (không trả ngày đổi giả). | Tự động **`focus()` vào trường đầu tiên có `aria-invalid="true"`** (`AC-05.3`). |
| **`CONV-05` `out-of-range-422`** | Năm nhập hoặc ngày dương đầu ra vượt `[minSolarYear..maxSolarYear]` (`OUT_OF_SUPPORTED_RANGE`) | Gắn lỗi tại trường `Năm` (`aria-invalid="true"`), nêu rõ dải `{minSolarYear}–{maxSolarYear}`. | Xóa kết quả cũ (nếu năm âm biên hợp lệ nhưng ngày dương đầu ra vượt biên: hiển thị `StatusBanner tone="warning"` giải thích rõ). | Focus vào trường `Năm` (hoặc vùng thông báo rõ ràng). |
| **`CONV-06` `api-network-error`** | Mất mạng, timeout `5000ms`, `429`, `500`, `503`, `CONTRACT_MISMATCH` | Giữ nguyên input người dùng đang nhập để không phải gõ lại. | `StatusBanner` (`tone="error"`, `role="alert"`) + nút **`Thử lại`** (gọi lại đúng payload vừa gửi). **Không tự tính nhẩm dự phòng ở client.** | Phân biệt `429` (*"quá nhanh"*) vs `503`/`500`/mạng (*"Chưa thể đổi ngày lúc này"*). |

### 3.6 `Copy Link / Result` (`SCR-02`, `SCR-05`)

| Mã State | Điều kiện | Phản hồi UI & Microcopy (`MASTER_DESIGN.md` §13) |
|---|---|---|
| **`COPY-01` `copy-success`** | `navigator.clipboard.writeText(...)` resolve thành công | Hiển thị pill/thông báo xanh ngọc (`#24664C` trên `#EAF4EF`) trong vùng `aria-live="polite"`: **`"Đã sao chép."`** (chỉ sau khi clipboard thực sự thành công!). |
| **`COPY-02` `copy-fallback`** | Clipboard API bị chặn quyền hoặc HTTP không có `navigator.clipboard` | Hiển thị thông báo (`#8A5300` trên `#FEF5E6`, `aria-live="polite"`): **`"Không thể sao chép tự động. Bạn có thể sao chép liên kết."`** (hoặc `"...kết quả."` ở `SCR-05`) kèm `<input readonly>` chứa sẵn URL/chuỗi đã bôi đen để copy thủ công (`Ctrl+C`). |

---

## 4. Ma trận Trạng thái Màn hình, HTTP Status, SEO & Phục hồi Lỗi (`SCR-01`–`SCR-07`)

| Tình huống Route / Request | HTTP Status | `robots` Meta (`S12`) | `Cache-Control` (`S13`) | Breadcrumb | Hành vi UI & Đường Phục hồi (`UX-F08`) |
|---|---|---|---|---|---|
| **Route hợp lệ chuẩn** (`/`, `/lich-ngay/YYYY-MM-DD`, `/lich-thang/YYYY/MM`, `/lich-nam/YYYY`, `/doi-ngay-am-duong`, `/ngay-le`, `/ngay-le/YYYY`, `/gioi-thieu`, `/chinh-sach`) | **`200 OK`** | `index, follow` *(riêng `/ngay-le?category=...` hoặc `?includeMonthly=1` đặt `noindex, follow`)* | Theo `S13` (`/` không cache qua `00:00 VN`) | Ẩn ở `/`; 2–4 cấp khớp JSON-LD ở các màn còn lại | Hiển thị đầy đủ nội dung chuẩn; mọi mục điều hướng thật. |
| **Query phụ không hợp lệ** (`?day=31` ở tháng 30 ngày, `?day=abc`, `?category=unknown`) | **`200 OK`** | `noindex, follow` | `no-store` hoặc chuẩn SSR | Giữ nguyên Breadcrumb trang | Fallback về giá trị mặc định hợp lệ (`selectedDay` / `all`) + **`StatusBanner` (`tone="info"`/`"warning"`, `role="status"`)** có nút đóng. |
| **Alias không tham số** (`/lich-ngay`, `/lich-thang`, `/lich-nam`) | **`307`** | — | `no-store` (`ClockAdapter` VN) | — | Chuyển tới `/`, `/lich-thang/{vnY}/{vnMM}`, `/lich-nam/{vnY}`. |
| **Non-canonical định dạng đúng** (`/lich-thang/2026/2`, trailing slash `/lich-nam/2026/`) | **`308`** | — | Cacheable | — | Chuẩn hóa về `/lich-thang/2026/02`, `/lich-nam/2026`. |
| **Ngày/Tháng/Năm sai cú pháp hoặc không tồn tại** (`/lich-ngay/2026-02-31`, `/lich-ngay/1900-02-29`, `/lich-thang/2026/13`, `/abc`) | **`404`** *(tại chỗ)* | `noindex, nofollow` | `no-store` | **Ẩn** *(chống link lỗi)* | `SCR-07` `ErrorState`: giải thích rõ lý do tiếng Việt (**không** sửa thành `03/03`), **không** phản chiếu input URL độc hại (`TH-05` chống XSS) + 3 CTA: **`Về Hôm nay`**, **`Lịch tháng hiện tại`**, **`Đổi ngày âm dương`**. |
| **Ngày/Tháng/Năm hợp lệ nhưng ngoài phạm vi** (`/lich-ngay/1850-05-01`, `/lich-nam/2200`) | **`404`** *(tại chỗ, `D-S12-01`)* | `noindex, nofollow` | `no-store` | **Ẩn** | `SCR-07` `Out-of-Range`: nêu rõ dải `[minSolarYear..maxSolarYear]` + **`DatePicker` / `YearPicker` giới hạn trong phạm vi hỗ trợ** + 3 CTA phục hồi. |
| **Outage DB/Snapshot hoặc lỗi server** (`DATA_UNAVAILABLE`, `INTERNAL_ERROR`) | **`503` / `500`** | `noindex, nofollow` | `no-store` | **Ẩn** | `SCR-07` `ErrorState`: thông báo an toàn + `requestId` ngắn + nút **`Thử lại`**, **`Về Hôm nay`**; **0 stack trace, 0 SQL, 0 ngày âm giả**. |

---

## 5. Từ điển Microcopy Chuẩn Hóa Tiếng Việt (`MASTER_DESIGN.md` §13)

| Ngữ cảnh / State | Microcopy Chuẩn Bắt buộc | Quy tắc Tuyệt đối Không vi phạm |
|---|---|---|
| **Tên nhãn chuẩn** | `Âm lịch`, `Dương lịch`, `Tháng nhuận`, `Hôm nay`, `Tháng này`, `Năm nay`, `Lịch Việt` | Nhất quán chính tả & dấu tiếng Việt; **không** dùng `Tháng 13` hay `"Minh họa"` trên production. |
| **Không có ngày lễ trong ngày (`SCR-02`, `SCR-03`)** | *"Không có ngày lễ trong danh sách đã công bố."* | Không ghi là lỗi; không để khoảng trắng trống bất thường. |
| **Lọc ngày lễ rỗng (`SCR-06`)** | *"Không có sự kiện thuộc nhóm này trong năm {year}."* + nút **`Xóa bộ lọc`** | Không dùng `ErrorState` đỏ cho trạng thái rỗng hợp lệ. |
| **Chưa có override nghỉ lễ (`SCR-06`)** | *"Chưa có thông báo lịch nghỉ bổ sung hoặc hoán đổi chính thức cho năm {year}; danh sách dưới đây chỉ gồm các mốc cố định theo quy tắc đã công bố."* | Cấm đoán số ngày nghỉ (`"Nghỉ X ngày"`) khi thiếu `HolidayOverride` nguồn công văn. |
| **Dữ liệu văn hóa `unavailable` (`FR-07`)** | *"Thông tin này đang được xác minh."* + link **`Tìm hiểu quy chuẩn kiểm chứng`** (`/gioi-thieu#van-hoa`) | Không hiển thị giá trị giả cho Can Chi, tiết khí hay 12 giờ. |
| **Disclaimer văn hóa dân gian (`FR-07`)** | *"Thông tin ngày tốt, giờ tốt dựa trên quan niệm văn hóa dân gian, chỉ mang tính tham khảo."* | Bắt buộc đi kèm khi `FR-07` ở trạng thái `verified`. |
| **Lỗi validation ngày dương (`SCR-05` / `SCR-07`)** | *"Ngày này không tồn tại trên lịch Dương (ví dụ tháng 2 không có ngày 31)."* / *"Tháng {month} năm {year} không có ngày {day}."* | Giữ nguyên input; không normalize ngầm sang ngày khác. |
| **Lỗi validation ngày âm / tháng nhuận (`SCR-05`)** | • `INVALID_LUNAR_DAY`: *"Ngày {day} không tồn tại trong tháng âm đã chọn."*<br>• `INVALID_LEAP_MONTH`: *"Năm âm lịch {year} không có tháng {month} nhuận."* | Không tự đổi `isLeapMonth=true` thành `false`. |
| **Lỗi ngoài phạm vi (`SCR-05` / `SCR-07`)** | *"Phạm vi hiện tại hỗ trợ từ năm {minSolarYear} đến năm {maxSolarYear}."* | Đọc động từ `CalendarMetaDto.supportedSolarRange`, không bịa con số. |
| **Lỗi query phụ (`SCR-03`, `SCR-06`)** | • `SCR-03`: *"Ngày trên liên kết không tồn tại trong tháng này; đang hiển thị ngày mặc định."*<br>• `SCR-06`: *"Bộ lọc trên liên kết không hợp lệ nên đang hiển thị tất cả sự kiện."* | Dùng `role="status"` (`aria-live="polite"`), cho phép đóng. |
| **Lỗi hệ thống / DB / mạng (`500` / `503`)** | *"Chưa thể tải dữ liệu lịch. Vui lòng thử lại."* *(hoặc *"Chưa thể đổi ngày lúc này. Vui lòng thử lại."* ở `SCR-05`)* | Không lộ stack trace, tên file, query SQL; chỉ kèm `requestId` ngắn. |
| **Quá giới hạn tần suất (`429`)** | *"Bạn đã thao tác quá nhanh. Vui lòng chờ giây lát rồi thử lại."* | Không khóa toàn trang tĩnh. |
| **Sao chép thành công / thất bại** | • Thành công: **`"Đã sao chép."`**<br>• Thất bại: **`"Không thể sao chép tự động. Bạn có thể sao chép liên kết."`** | Chỉ báo `"Đã sao chép."` sau khi `navigator.clipboard.writeText` resolve thành công. |
| **Phạm vi kiểm chứng & Nguồn (`Footer`, `/gioi-thieu`)** | Đọc động `verifiedSolarRange` (nếu `null` ghi *"đang kiểm chứng"*) & `rulesVersion`. | **Cấm** ghi `"chính xác 100%"`, **cấm** badge `"Thông minh"`, **cấm** slogan tiếp thị nhiễu, **cấm** email giả. |

---

## 6. Ma trận Truy vết State → Test Cases & Tasks Triển khai (`W01`–`W15`, `Q02`–`Q06`)

| Nhóm Trạng thái | Test Cases Đích (`traceability.md`) | Task UI Prototype / Dev | Task QA Kiểm chứng |
|---|---|---|---|
| `G-03`, `G-04`, `G-05` (Clock VN, Midnight Rollover vs Fixed Date) | `TC-001`, `TC-021` | `U12`, `W02`, `W06`, `W07` | `Q04` |
| `G-06`, `G-07` (Mobile Drawer Focus Trap, Reduced Motion, Zoom 200%) | `TC-014`, `TC-015`, `TC-016`, `TC-022` | `U12`, `W01` | `Q05`, `Q06` |
| `CELL-01`..`CELL-09`, `NAV-01`..`NAV-06` (9 Cell States, Boundary Disabled, Picker) | `TC-004`, `TC-005`, `TC-006`, `TC-007`, `TC-014`, `TC-015` | `U12`, `W03`, `W05`, `W08`, `W09` | `Q02`, `Q05`, `Q06` |
| `CULT-01`..`CULT-03` (`FR-07` Verified vs Unavailable, 13 Hour Segments) | `TC-002`, `TC-012` | `U12`, `W04`, `W06`, `W07` | `Q01`, `Q02`, `Q03` |
| `HOL-01`..`HOL-07` (6 Badge Variants, Override Warning, Empty, Query Filter) | `TC-011`, `TC-013` | `U12`, `W12` | `Q03`, `Q05` |
| `CONV-01`..`CONV-06`, `COPY-01`..`02` (Leap Month, 422 Field Focus, Stale Clear, Race Guard) | `TC-008`, `TC-009`, `TC-010`, `TC-014` | `U12`, `W10`, `W11` | `Q03`, `Q06`, `Q08` |
| HTTP `200`/`307`/`308`/`404`/`429`/`500`/`503`, Non-JS SSR & Anti-XSS | `TC-003`, `TC-017`, `TC-018`, `TC-019`, `TC-020` | `U12`, `W02`, `W13`–`W15` | `Q02`, `Q07`, `Q08` |

---

## 7. Checklist Tự kiểm tra Acceptance Criteria của `U11` (`state-matrix.md`)

- [x] **AC 2 — Trạng thái phức tạp và error có thể hiểu được:** Bao phủ đầy đủ `Loading`, `Error` (`404`/`422`/`429`/`500`/`503`), `Unavailable` (`FR-07`), `Empty` (`SCR-05`, `SCR-06`), `Today` vs `Selected` vs `Today + Selected` (`SCR-03`), `Outside-Month`, `Boundary Disabled`, `Leap Month` (`isLeapMonth`, không dùng `month = 13`), `Midnight Rollover` vs `Fixed Date`, `Copy Success / Fallback`, `Stale Result Clear` và `Race Condition`.
- [x] **Đồng bộ Microcopy & Bảo mật:** 100% chuỗi tiếng Việt nhất quán `MASTER_DESIGN.md` §13 & `interfaces.md`, không lộ stack trace/SQL, không phản chiếu XSS (`TH-05`), không dữ liệu giả.
- [x] **Tuân thủ Pre-`G02`:** Chỉ tạo tài liệu đặc tả thiết kế, không viết production code trong `apps/web/` hay `packages/calendar-engine/`, không tạo database thật.
