# Đặc tả Thư viện Shared Components & Component Matrix — Lịch Việt

- **Task ID:** `U03` — Thiết kế App Shell và component shared *(Phase U: `U01`–`U13`)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`IN_REVIEW`** *(Chờ Reviewer Agent kiểm định độc lập; chuẩn hóa toàn bộ component dùng chung cho `SCR-00`–`SCR-07` trước các task `U04`–`U12`)*
- **Ràng buộc Giai đoạn Design:** Các interface TypeScript và đặc tả hành vi dưới đây là **hợp đồng thiết kế UI (`Design Specification`) trước Design Gate `G02`**. **KHÔNG** tạo production TSX/CSS trong `apps/web/`, **KHÔNG** duplicate logic `packages/calendar-engine` xuống browser, **KHÔNG** dùng `month = 13`, và **KHÔNG** bịa dữ liệu lịch/lễ/Can Chi.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2 — §11.4, §11.5, §12, §13)
  - [02-ui-ux-design.md](../02-ui-ux-design.md) & [flows.md](./flows.md) (`U01` — `DONE`)
  - [design-system.md](./design-system.md) & [ADR-009.md](../adr/ADR-009.md) (`U02` — `DONE`)
  - [interfaces.md](./interfaces.md) (`S11` — `DONE`) · [routing-seo.md](./routing-seo.md) (`S12` — `DONE`) · [render-cache.md](./render-cache.md) (`S13` — `DONE`)
  - [SCR-00-shell.md](./screens/SCR-00-shell.md) *(đồng đầu ra của `U03`)*

---

## 1. Kiến trúc Phân tầng Component & Nguyên tắc Bất biến

1. **Pure UI + DTO Consumption (`S11`, `S13`):** Mọi shared component trong `apps/web/src/components/` và `apps/web/src/features/` chỉ nhận **plain DTO** (`DayInfo`, `MonthGrid`, `MonthCell`, `YearOverview`, `HolidayOccurrence`, `CalendarMetaDto`, `Result` error) đã serialize từ Server Component hoặc `TypedCalendarApiClient`. **Tuyệt đối không** tính âm lịch, năm nhuận hay Can Chi bằng JS ở trình duyệt và không tự gọi `new Date()` để suy ra ngày `"Hôm nay"` trong lần render đầu (`anti-hydration mismatch`).
2. **Tháng nhuận tường minh (`ADR-006`, `S07`):** Mọi component hiển thị hoặc chọn ngày âm đều dùng `isLeapMonth: boolean` kèm nhãn `"nhuận"` (vd: `"Tháng 6 nhuận"`), cấm `month = 13`.
3. **Phân tách Dữ liệu Văn hóa (`FR-07`, `ADR-016`):** Các thành phần `CulturalInfo<T>` (`canChi`, `solarTerm`, `auspiciousHours`) phải đọc độc lập `status === "verified"` vs `"unavailable"`. Khi `"unavailable"`, giữ nguyên toàn bộ ngày dương/âm/lễ cốt lõi và chỉ hiển thị trạng thái trung lập *"Thông tin này đang được xác minh."* (hoặc ẩn riêng mục đó).
4. **Không Filler & Không Link Chết (`AC 2`):** Cấm `href="#"`, cấm nút `"Sắp ra mắt"`, cấm đặt Dark Mode toggle hoặc menu `P1`–`P3` (`FR-08`–`FR-16`).
5. **Bổ sung Spacing Token cho `W01` (`U02` Minor Sync):** Khi hiện thực `tokens.css` ở `W01`, bảo đảm khai báo đầy đủ `--lv-space-10: 2.5rem` (`40px`) và `--lv-space-16: 4rem` (`64px`) cùng bộ token trong [design-system.md §6.1](./design-system.md#61-contract-css-custom-properties-root).

---

## 2. Ma trận Tổng hợp Shared Components (`Component Matrix`)

| Nhóm | Component | Biến thể (`Variants`) | Trạng thái (`States`) | Màn hình Sử dụng | Nguồn Dữ liệu |
|---|---|---|---|---|---|
| **App Shell** | `AppShell` | `default` | `desktop-nav`, `mobile-closed`, `mobile-drawer-open` | `SCR-00` (`SCR-01`–`SCR-07`) | `ClockAdapter` (`vnToday`), `CalendarMetaDto` |
| | `BrandLogo` | `header`, `drawer`, `footer` | `default`, `hover`, `focus` | `SCR-00` | Static SVG (`AST-BRAND-01`) |
| | `Breadcrumb` | `default` | `multi-level`, `hidden` (`SCR-01`, Error) | `SCR-02`–`SCR-07` | Route / SSR `BreadcrumbItem[]` |
| **Điều hướng Ngày** | `DateNavigator` | `day`, `month`, `year` | `default`, `prev-disabled`, `next-disabled`, `picker-open` | `SCR-01`–`SCR-04`, `SCR-06` | `DayNavigationLinks`, `SolarRange`, `vnToday` |
| | `DatePicker` | `date`, `month`, `year` | `closed`, `open`, `invalid`, `out-of-range` | `SCR-01`–`SCR-04`, `SCR-06`, `SCR-07` (`Out-of-Range`) | `SolarRange` (`minSolarYear..maxSolarYear`) |
| **Lịch & Ô Lịch** | `CalendarGrid` | `full` (`SCR-03`), `compact` (`SCR-01`), `mini-year` (`SCR-04`) | `default`, `loading` (`Skeleton`), `month-switching` | `SCR-01`, `SCR-03`, `SCR-04` | `MonthGrid`, `YearMonthSummary` |
| | `CalendarCell` | `full`, `compact`, `mini-year` | `default`, `hover`, `focus`, `today`, `selected`, `today+selected`, `holiday`, `outside-month`, `disabled` | `SCR-01`, `SCR-03`, `SCR-04` | `MonthCell` (`DATA-CORE`, `DATA-REF`) |
| **Chi tiết Ngày** | `DayHero` | `home` (`SCR-01`), `detail` (`SCR-02`) | `default`, `today`, `with-holiday`, `no-holiday`, `copied`, `copy-failed` | `SCR-01`, `SCR-02` | `DayInfo` (`DATA-CORE`, `DATA-REF`) |
| | `InfoCard` | `cultural-summary`, `calendar-facts`, `panel-preview` | `verified`, `unavailable`, `empty-holiday` | `SCR-01`, `SCR-02`, `SCR-03` | `DayInfo` (`DATA-CORE`, `DATA-CULT`) |
| | `DayDetailPanel` | `sidebar` (Desktop), `stacked` (Mobile) | `default`, `today`, `holiday`, `loading`, `cultural-unavailable` | `SCR-03` | `DayInfo` (`MonthViewDto.selectedDayInfo`) |
| | `HourTable` | `grid-13-segments` | `verified` (`good` / `other`), `unavailable` | `SCR-02` *(tóm tắt `SCR-01`)* | `CulturalInfo<HourRange[]>` (`DATA-CULT`) |
| | `SourceNote` | `methodology`, `cultural-disclaimer`, `holiday-disclaimer` | `default` | `SCR-01`, `SCR-02`, `SCR-06`, `SCR-07` | `CalendarMetaDto`, `RuleSource[]` |
| **Ngày lễ** | `HolidayList` & `HolidayItem` | `grouped-by-month`, `upcoming-compact` | `default`, `filtered`, `empty`, `swap-annotated` | `SCR-01`, `SCR-06` | `HolidayOccurrence[]` (`DATA-REF`) |
| **Đổi ngày** | `ConverterForm` | `solar-to-lunar`, `lunar-to-solar` | `idle`, `leap-available`, `submitting`, `field-error` (`422`), `network-error` | `SCR-05` | `LunarMonthsDto`, `/api/v1/calendar/convert/*` |
| | `ConverterResult` | `solar-to-lunar`, `lunar-to-solar` | `valid`, `cleared-on-edit`, `copied`, `copy-failed` | `SCR-05` | `SolarToLunarConversionDto` / `LunarToSolarConversionDto` |
| **Phản hồi & Lỗi** | `Button` | `primary`, `secondary`, `soft-ghost` | `default`, `hover`, `active`, `focus`, `disabled`, `loading` | Toàn hệ thống | — |
| | `Badge` | `today`, `holiday`, `commemoration`, `tradition`, `leap-month`, `swap-note` | `default` *(cộng thêm `prototype-demo` chỉ cho `U12`)* | Toàn hệ thống | `DATA-CORE`, `DATA-REF` |
| | `StatusBanner` | `info`, `success`, `warning`, `error` | `visible`, `dismissible` | `SCR-01`, `SCR-03`, `SCR-05`, `SCR-06` | `ApiErrorResponse` / Query warning |
| | `Skeleton` | `day-hero`, `month-grid`, `detail-panel`, `converter-result` | `loading` *(tĩnh khi `reduced-motion`)* | `SCR-01`, `SCR-03`, `SCR-05` | — |
| | `EmptyState` | `no-holiday-year`, `no-filter-match` | `default` + CTA `Xóa bộ lọc` | `SCR-06` | — |
| | `ErrorState` | `not-found-404`, `invalid-date-404`, `out-of-range-404`, `service-unavailable-503`, `unexpected-500` | `recoverable` | `SCR-07` *(fallback toàn site)* | `CalendarMetaDto` (`supportedRange`), `requestId` |

---

## 3. Đặc tả Chi tiết Từng Component (`Props`, `Variants`, `States`, `A11y`, `Responsive`)

### 3.1 `AppShell`, `BrandLogo` & `Breadcrumb`

> Bố cục tổng thể, breakpoint `1024px`, Mobile Drawer focus trap và Footer được đặc tả chi tiết trong [SCR-00-shell.md](./screens/SCR-00-shell.md). Dưới đây là hợp đồng props cho `AppShell` và `Breadcrumb`.

```ts
export interface AppShellProps {
  readonly activeNav: "today" | "month" | "year" | "converter" | "holidays" | "about" | "policy" | "none";
  readonly vnToday: SolarDate;              // Từ ClockAdapter để link Lịch tháng/năm trỏ thẳng URL canonical
  readonly meta: Pick<CalendarMetaDto, "rulesVersion" | "supportedSolarRange" | "verifiedSolarRange">;
  readonly breadcrumbs?: readonly BreadcrumbItem[]; // Undefined trên SCR-01 và SCR-07 Error
  readonly children: React.ReactNode;
}

export interface BreadcrumbItem {
  readonly label: string;
  readonly href?: string;                   // Mục cuối KHÔNG có href, render <span> + aria-current="page"
}
```

- **Quy tắc `Breadcrumb`:**
  - Container: `<nav aria-label="Breadcrumb"><ol class="lv-breadcrumb">...</ol></nav>`.
  - Mobile `360px`: `flex-wrap: wrap; row-gap: 4px; column-gap: 6px; font-size: 13px`. Mỗi link giữ hit-area tối thiểu `min-height: 44px` hoặc padding chạm rộng mà không phá dòng quá cao.
  - Bắt buộc đồng bộ 100% mảng `BreadcrumbItem[]` với JSON-LD `BreadcrumbList` (`S12` §6.2).

---

### 3.2 `DateNavigator` & `DatePicker`

Thanh điều hướng thời gian dùng chung ở đầu màn hình lịch (`SCR-01`, `SCR-02`, `SCR-03`, `SCR-04`, `SCR-06`), khớp hình khối từ `scr-00-shell-desktop.jpg` và `scr-00-shell-mobile.jpg`.

```ts
export type DateNavigatorMode = "day" | "month" | "year";

export interface DateNavigatorProps {
  readonly mode: DateNavigatorMode;
  readonly currentLabel: string;            // Vd: "Tháng 12, 2026" hoặc "18/12/2026" hoặc "Năm 2026"
  readonly currentDate?: SolarDate;         // Bắt buộc với mode="day"|"month"
  readonly currentYear: number;
  readonly currentMonth?: number;           // 1..12 với mode="month"
  readonly prevHref: string | null;         // null tại biên minSolarYear -> disable nút Trước
  readonly nextHref: string | null;         // null tại biên maxSolarYear -> disable nút Sau
  readonly todayHref: string;               // "/" (day) | "/lich-thang/Y/M" (month) | "/lich-nam/Y" | "/ngay-le/Y"
  readonly todayButtonLabel: "Hôm nay" | "Tháng này" | "Năm nay";
  readonly supportedRange: SolarRange;      // Lấy từ CalendarMetaDto
  readonly isAtToday?: boolean;             // Đánh dấu nhẹ hoặc giữ nút Hôm nay luôn hoạt động
  readonly onPickTarget?: (target: { year: number; month?: number; day?: number }) => void;
}
```

- **Biến thể & Trạng thái:**
  1. **`mode="day"` (`SCR-01`, `SCR-02`):**
     - Nút trái: `‹` + nhãn `Ngày trước` (`aria-label="Ngày trước"` — `MASTER_DESIGN.md` §11.5).
     - Trung tâm: Nút mở `DatePicker` (`aria-haspopup="dialog"`, `aria-expanded`) hiển thị nhãn ngày/tháng.
     - Nút phải: `Ngày sau` + `›` (`aria-label="Ngày sau"`).
     - Nút nhanh: `[Hôm nay]` (`<Link href="/">`).
  2. **`mode="month"` (`SCR-03`):** `[‹]` (`aria-label="Tháng trước"`) · `Tháng {M} năm {YYYY}` · `[›]` (`aria-label="Tháng sau"`) · `[Chọn tháng ▼]` · `[Hôm nay]`.
  3. **`mode="year"` (`SCR-04`, `SCR-06`):** `[‹]` (`aria-label="Năm trước"`) · `Năm {YYYY}` · `[›]` (`aria-label="Năm sau"`) · `[Chọn năm ▼]` · `[Năm nay]`.
  4. **Trạng thái Biên (`disabled` — `AC-02.2`, `AC-04`):** Khi `prevHref === null` (tại `minSolarYear-01-01`, `minSolarYear/01`, `minSolarYear`) hoặc `nextHref === null` (tại `maxSolarYear`), render `<button type="button" disabled aria-disabled="true">` nền `#EFECE6`, chữ `#767972` — **không** render `<a href="#">` hay thẻ link chết.
- **Đặc tả `DatePicker` (`date` | `month` | `year`):**
  - Không phụ thuộc `<input type="date">` mặc định của trình duyệt vốn hiển thị thiếu đồng nhất định dạng `MM/DD/YYYY` theo locale máy; dùng popover/dialog chọn trực quan (`Ngày` `1..daysInSolarMonth`, `Tháng` `1..12`, `Năm` `minSolarYear..maxSolarYear`) có `<label>` tiếng Việt rõ ràng.
  - Tự động cập nhật số ngày tối đa của tháng (28/29/30/31) theo quy tắc Gregorian; không tự sửa `31/02` sang `03/03` khi user chưa xác nhận, nếu ngày cũ không hợp lệ trong tháng mới thì hiển thị thông báo chọn lại ngày hợp lệ.
  - Mở bằng click hoặc `Enter`/`Space`; đóng bằng `Escape` hoặc click ngoài và trả focus về nút trigger; trên Mobile `< 640px` mở dạng dialog căn giữa hoặc bottom-sheet gọn để không bị cắt bởi mép màn hình `360px`.
- **Responsive (`360px`–`1440px`):**
  - Desktop (`>= 1024px`): 1 hàng ngang `flex-wrap: nowrap; justify-content: space-between`.
  - Mobile (`360px`–`639px`): Chia 2 hàng sạch — Hàng 1: `[‹]` + Picker co giãn (`flex: 1; min-width: 0`) + `[›]`; Hàng 2: nút `[Hôm nay]` rộng tối thiểu `120px`, cao `44px`. Mọi nút mũi tên đạt tối thiểu `44×44px`.

---

### 3.3 `CalendarGrid` & `CalendarCell`

Thành phần lõi cho `SCR-03` (lưới đầy đủ), `SCR-01` (mini-grid trang chủ) và `SCR-04` (12 mini-months tổng quan năm).

```ts
export type CalendarGridVariant = "full" | "compact" | "mini-year";

export interface CalendarGridProps {
  readonly variant: CalendarGridVariant;
  readonly grid: MonthGrid | (YearMonthSummary & { readonly year: number });
  readonly todaySolar: SolarDate;
  readonly selectedSolar?: SolarDate;       // Có ở SCR-03 / SCR-01
  readonly onSelectCell?: (cell: MonthCell) => void; // SCR-03: router.replace(?day=DD) nếu cùng tháng
  readonly getCellHref?: (cell: MonthCell) => string | null; // Trả null nếu isBoundaryDisabled === true
  readonly showLegend?: boolean;            // Hiển thị chú giải ký hiệu bên dưới (SCR-01, SCR-03)
  readonly headingLevel?: 2 | 3;
}

export interface CalendarCellProps {
  readonly variant: CalendarGridVariant;
  readonly cell: MonthCell;
  readonly isToday: boolean;
  readonly isSelected: boolean;
  readonly href: string | null;             // null khi cell.isBoundaryDisabled === true
  readonly tabIndex?: 0 | -1;               // Hỗ trợ roving tabindex cho ARIA grid ở U06
  readonly onSelect?: (cell: MonthCell) => void;
}
```

- **Quy tắc Hiển thị Theo Biến thể:**
  1. **`full` (`SCR-03` Lịch tháng):**
     - Lưới cố định 7 cột **Thứ Hai (`T2`) → Chủ nhật (`CN`)**: `display: grid; grid-template-columns: repeat(7, minmax(0, 1fr))`. Cột `CN` gắn màu chữ `--lv-color-weekend` (`#8A3438`) + nhãn `"CN"`.
     - Mỗi ô hiển thị:
       - **Số dương** (`--lv-type-cell-solar`: `18px` Desktop / `16px` Mobile, `tabular-nums`).
       - **Số âm** (`--lv-type-cell-lunar`: `13px` Desktop / `12px` Mobile): ngày `1` âm ghi kèm tháng (`1/2`, `1/6N` hoặc `1/6 nhuận` nếu đủ chỗ); các ngày khác ghi `2..30`. Khi `cell.lunar === null` (ngoài range), không hiển thị số âm giả.
       - **Dấu hiệu lễ (`cell.hasHoliday`):** Chấm tròn đỏ/vàng đồng + tên lễ rút gọn trên Desktop hoặc badge số/ký hiệu đọc được trên Mobile (**cấm** chỉ dùng hover tooltip để đọc tên lễ — tên đầy đủ luôn hiện trong `DayDetailPanel` & `aria-label`).
       - **Nền / Viền ô:** Bảo đảm `min-height: 76px` (Desktop) và `min-height: 56px` (Mobile `360px`–`639px`, chiều rộng ô ~`46px` tại `360px` với padding container `12px` và gap `2px–4px` → đạt chạm `>= 44×44px` không tràn ngang!).
  2. **`compact` (`SCR-01` Mini-grid Trang chủ):**
     - Lưới 7 cột (`T2`–`CN`), mỗi ô `min-height: 44px`, hiển thị số dương + số âm nhỏ (`12px`, ẩn tên lễ dài để tránh rối, giữ dot/marker lễ + nhãn chú giải bên dưới). Bấm vào ô đi tới `/lich-ngay/YYYY-MM-DD`.
  3. **`mini-year` (`SCR-04` Lịch năm):**
     - Lưới 7 cột chỉ hiển thị số dương (`12px–13px`, `tabular-nums`) + đánh dấu `today` và `majorHolidays` (`YearMonthSummary.holidayDates`), **không** nhồi số âm vào ô quá nhỏ.
     - **Quy tắc Keyboard `AC-04.3`:** Ô ngày trong `mini-year` là hiển thị thuần (`<span>`), **không** biến 365 ngày thành 365 tab stop. Chỉ tiêu đề `"Tháng M"` của mỗi thẻ tháng là link `<a href="/lich-thang/YYYY/MM">` (`<h3>` hoặc `<h2>` theo `headingLevel`).
- **Ma trận 9 Trạng thái Ô lịch (`CalendarCell` — Khớp `design-system.md` §6.2C):**
  - `default` · `hover` · `focus` (`2px solid #1268B3`) · `today` (viền `2px solid #A52B33` + badge/dot `"Hôm nay"`) · `selected` (nền `#A52B33`, chữ dương & âm `#FFFFFF`) · `today + selected` (nền `#A52B33`, chữ `#FFFFFF` + **viền trong trắng `2px`** `box-shadow: inset 0 0 0 2px #FFFFFF`) · `holiday` (nền `#F7F0E2` + dot/icon) · `outside-month` (nền `#F4EFE7`, chữ `#686B64`, vẫn bấm được để chuyển tháng liền kề nếu trong range) · `disabled` (`isBoundaryDisabled === true`: nền `#EFECE6`, chữ `#767972`, `aria-disabled="true"`, **không** render `<a href>`).
- **Quy tắc `aria-label` Ô lịch:**
  - Ghép đầy đủ ngữ nghĩa tiếng Việt từ DTO: `"{Thứ}, ngày {D} tháng {M} năm {Y} dương lịch, {lunarDay} tháng {lunarMonth}{ nhuận?} âm lịch{, Hôm nay nếu isToday}{, Đang chọn nếu isSelected}{, Ngày lễ: ... nếu có}"`. Nếu ngoài range: `"{Thứ}, ngày {D}/{M}/{Y}, ngoài phạm vi hỗ trợ"`.

---

### 3.4 `DayHero` (`SCR-01` & `SCR-02`)

```ts
export type DayHeroVariant = "home" | "detail";

export interface DayHeroProps {
  readonly variant: DayHeroVariant;
  readonly headingLevel?: 1 | 2;            // SCR-01: <h2> (dưới <h1> trang); SCR-02: <h1> hoặc <h2> tùy vị trí tiêu đề ngày
  readonly dayInfo: DayInfo;                // SolarDate, LunarDate, Weekday, isToday, holidays
  readonly lunarLabelVi: string;            // Từ formatter Engine (ghi rõ "nhuận" khi isLeapMonth)
  readonly canonicalUrl?: string;           // Dùng cho nút Sao chép liên kết ở SCR-02
  readonly detailHref?: string;             // Dùng cho CTA "Xem chi tiết ngày" ở SCR-01
  readonly monthHref: string;               // "/lich-thang/YYYY/MM?day=DD"
  readonly showSubtleMotif?: boolean;       // Họa tiết góc trên phải trên Desktop (>= 1024px)
}
```

- **Thứ tự đọc & Thứ bậc Thị giác (`AC-01`, `AC-02`):**
  1. Dòng ngữ cảnh trên: Badge `Hôm nay` (nếu `dayInfo.isToday === true`), `Tháng {M}, Năm {YYYY}`, Thứ trong tuần (`Thứ Hai`..`Chủ nhật`).
  2. **Số ngày dương lớn (`--lv-type-display-date`):** `80px` Desktop / `56px` Mobile, Bold `700`, `tabular-nums`, màu `#A52B33` (hoặc `#232522` + đỏ son cho Thứ/Chủ nhật).
  3. **Khối ngày âm nổi bật:** Chữ lớn `20px–24px` SemiBold, màu `#232522` (kèm badge `Tháng nhuận` màu `#7B5822` trên `#F7F0E2` khi `dayInfo.lunar.isLeapMonth === true`, và dấu mốc đặc biệt nếu là Mùng 1 / Rằm trong `holidays`).
  4. **Ngày lễ trong ngày:** Nếu `dayInfo.holidays.length > 0` → hiển thị danh sách badge/tên lễ (`public-holiday` / `commemoration` / `tradition`); nếu rỗng (`[]`) trên `SCR-02` → hiển thị dòng trung lập *"Không có ngày lễ trong danh sách đã công bố."* (`MASTER_DESIGN.md` §12), không để khoảng trắng thừa.
  5. **Hành động (CTA):**
     - Biến thể `home` (`SCR-01`): `[Xem chi tiết ngày]` (`Primary` → `/lich-ngay/{YYYY-MM-DD}`).
     - Biến thể `detail` (`SCR-02`): `[Sao chép liên kết]` (`Secondary`) + `[Xem lịch tháng]` (`Soft`).
- **Hành vi `Sao chép liên kết` (`MASTER_DESIGN.md` §13):**
  - Gọi `navigator.clipboard.writeText(canonicalUrl)`.
  - Nếu thành công: hiển thị `"Đã sao chép."` (`aria-live="polite"`).
  - Nếu thất bại / không có clipboard API: hiển thị `"Không thể sao chép tự động. Bạn có thể sao chép liên kết."` kèm ô text/link đã chọn sẵn để copy thủ công.
- **Responsive & Motif:** Họa tiết góc `AST-MOTIF-01` (`opacity <= 0.15`, `aria-hidden="true"`) chỉ bật ở Desktop (`>= 1024px`) tại góc trống; tự ẩn dưới `768px` để không che ngày âm/dương.

---

### 3.5 `InfoCard`, `DayDetailPanel`, `HourTable` & `SourceNote`

Nhóm component trình bày chi tiết văn hóa (`FR-07` `DATA-CULT`), bảng giờ dân dụng và thông tin minh bạch nguồn (`DATA-REF`).

```ts
export interface InfoCardProps {
  readonly title: string;
  readonly headingLevel?: 2 | 3 | 4;
  readonly badgeText?: string;
  readonly badgeTone?: "verified" | "unavailable" | "neutral";
  readonly children: React.ReactNode;
}

export interface DayDetailPanelProps {
  readonly dayInfo: DayInfo;
  readonly lunarLabelVi: string;
  readonly dayDetailHref: string;           // "/lich-ngay/YYYY-MM-DD"
  readonly headingLevel?: 2 | 3;            // SCR-03 dùng <h2>
  readonly isLoading?: boolean;             // Render Skeleton giữ chiều cao, tránh CLS
}

export interface HourTableProps {
  readonly auspiciousHours: CulturalInfo<readonly HourRange[]>;
  readonly headingLevel?: 2 | 3;
}

export interface SourceNoteProps {
  readonly variant: "methodology" | "cultural-disclaimer" | "holiday-disclaimer";
  readonly rulesVersion: string;
  readonly sources?: readonly RuleSource[];
  readonly customDisclaimer?: string;
}
```

- **Quy tắc hiển thị `CulturalInfo<T>` (`FR-07` Gate):**
  - **`canChi` & `solarTerm`:**
    - Nếu `status === "verified"`: hiển thị rõ `value.year`, `value.month`, `value.day`, `conventionId` (ghi chú quy ước Hệ A nếu cần), tên tiết khí (`name`), `transitionAt` (`+07:00` nếu `isTransitionDay`), `startedOn`, `previousTermName`.
    - Nếu `status === "unavailable"`: hiển thị thẻ trung lập nền `#F4EFE7`, viền `1px solid #E1DBD0`: *"Thông tin này đang được xác minh."* kèm link `"Tìm hiểu quy chuẩn kiểm chứng"` → `/gioi-thieu#van-hoa`. Tuyệt đối không chèn giá trị giả.
  - **`HourTable` (`auspiciousHours`):**
    - Khi `status === "verified"`: render đủ **13 segments** phủ `[0, 1440)` theo `S04` (`H1 Civil-day`), tách rõ nhãn chữ `"Giờ Hoàng đạo"` (`#24664C` trên `#EAF4EF`) và `"Giờ Hắc đạo"` (`#5F625B` trên `#F4EFE7`), dùng bảng ngữ nghĩa hoặc grid `tabular-nums` (`00:00–01:00`, ..., `23:00–24:00`) có đánh dấu 2 phân đoạn giờ Tý (`after-midnight` / `before-midnight`) không trùng lặp. Không phụ thuộc chỉ màu sắc/icon để phân biệt tốt/xấu (`MASTER_DESIGN.md` §11.4).
    - Khi `status === "unavailable"`: render trạng thái `unavailable` tương tự trên và **không** vẽ 12 giờ mẫu giả.
  - **`SourceNote`:**
    - Luôn đính kèm tuyên bố tham khảo nguyên văn khi hiển thị `FR-07` đã verify: *"Thông tin ngày tốt, giờ tốt dựa trên quan niệm văn hóa dân gian, chỉ mang tính tham khảo."*
    - Link nguồn luôn trỏ tới `/gioi-thieu#nguon-du-lieu` hoặc `/gioi-thieu#van-hoa`.
- **Responsive `DayDetailPanel` (`SCR-03`):**
  - Desktop (`>= 1024px`): Panel cố định bên phải lưới tháng (tỷ lệ `8/4` cột hoặc ~`30%` chiều rộng), `position: sticky; top: 24px`.
  - Mobile/Tablet (`< 1024px`): Xếp ngay dưới lưới tháng (`margin-top: 16px`), **không** dùng `scrollIntoView` giật focus khi user bấm chọn ô ngày bằng bàn phím (`flows.md` §3.3).

---

### 3.6 `HolidayList` & `HolidayItem` (`SCR-01` & `SCR-06`)

```ts
export interface HolidayListProps {
  readonly variant: "grouped-by-month" | "upcoming-compact";
  readonly occurrences: readonly HolidayOccurrence[];
  readonly activeCategory?: HolidayCategory | "all";
  readonly onResetFilter?: () => void;
  readonly headingLevel?: 2 | 3;
}

export interface HolidayItemProps {
  readonly occurrence: HolidayOccurrence;
  readonly showMonthBadge?: boolean;
}
```

- **Quy tắc hiển thị & Phân loại Trung thực (`AC-06`, `S05`):**
  - Nhãn phân loại tách biệt rõ bằng `Badge`:
    - `public-holiday`: `"Ngày lễ"` (`#A52B33` / `#F9E9E8`) — chỉ gán `"Ngày nghỉ chính thức"` khi `occurrence.isOfficialDayOff === true` (có `HolidayRule` / `HolidayOverride` đã publish).
    - `commemoration`: `"Ngày kỷ niệm"` (`#5F625B` / `#F4EFE7`).
    - `tradition`: `"Truyền thống"` (`#7B5822` / `#F7F0E2`).
  - Nếu là `annotate-swap` (`occurrence.isOfficialDayOff === false` nhưng ghi chú làm bù theo công văn `D-S05-04`), hiển thị badge phụ `"Làm việc bù / Hoán đổi"` kèm `shortNote` / `announcementRef` nguồn công văn — không hiển thị nhầm là ngày nghỉ.
  - Mỗi `HolidayItem` dùng `<li>` bên trong `<ul>`, chứa liên kết `<a href="/lich-ngay/YYYY-MM-DD">` vùng chạm `min-height: 44px`, hiển thị đồng thời **ngày dương**, **ngày âm** (ghi rõ `"nhuận"` nếu có) và **tên sự kiện**.
  - Khi bộ lọc trả mảng rỗng → render `EmptyState` (*"Không có sự kiện thuộc nhóm này."*) kèm nút **`Xóa bộ lọc`**.

---

### 3.7 `ConverterForm` & `ConverterResult` (`SCR-05`)

```ts
export type ConversionDirection = "solar-to-lunar" | "lunar-to-solar";

export interface ConverterFormProps {
  readonly direction: ConversionDirection;
  readonly supportedRange: SolarRange;
  readonly lunarMonthsForYear?: readonly LunarMonthOption[]; // Nạp từ /api/v1/calendar/lunar-months/{year}
  readonly isLoadingLunarMonths?: boolean;
  readonly isSubmitting: boolean;
  readonly fieldErrors?: Partial<Record<"date" | "year" | "month" | "day" | "isLeapMonth", string>>;
  readonly formError?: string;
  readonly onDirectionChange: (dir: ConversionDirection) => void;
  readonly onInputChange: () => void;       // Bắt buộc xóa/vô hiệu kết quả cũ (AC-05.4)
  readonly onSubmit: (payload: unknown) => void;
  readonly onReset: () => void;
}

export interface ConverterResultProps {
  readonly result: SolarToLunarConversionDto | LunarToSolarConversionDto | null;
  readonly isStale: boolean;                // Nếu true: không hiển thị kết quả cũ hoặc ẩn hoàn toàn khi sửa input
  readonly direction: ConversionDirection;
}
```

- **Quy tắc Bắt buộc (`AC-05`, `UX-F05`, `UX-F06`):**
  1. **Tab chuyển chiều (`role="tablist"`):** `[Dương → Âm]` và `[Âm → Dương]`. Đổi tab lập tức xóa kết quả cũ và reset lỗi cũ.
  2. **Input có `<label for="...">` thật:** Không dùng placeholder thay label. Các trường `Ngày`, `Tháng`, `Năm` dùng `inputMode="numeric"` hoặc `<select>` chuẩn cao `>= 44px` với khoảng cách ngang/dọc thoải mái ở `360px` (`grid-template-columns: repeat(3, minmax(0, 1fr))` hoặc 1 cột/2 cột nếu cần tránh chật).
  3. **Tách biệt Tháng Thường vs Tháng Nhuận (`isLeapMonth`):**
     - Ở tab `Âm → Dương`, chọn `Tháng` (`1..12`) + lựa chọn tường minh `Loại tháng`: `Tháng thường (isLeapMonth = false)` vs `Tháng nhuận (isLeapMonth = true)` (hoặc dropdown từ `LunarMonthsDto` liệt kê đúng `"Tháng X"` và `"Tháng X nhuận"` khi năm âm đó có tháng nhuận).
     - Nếu đổi `Năm âm` khi đang chọn `Tháng X nhuận` mà năm mới không có `Tháng X nhuận`: tự động gỡ/báo lỗi lựa chọn nhuận cũ tại trường, **tuyệt đối không âm thầm đổi sang tháng thường**.
  4. **Xử lý Lỗi `422` & Focus Management:**
     - Lỗi trả về từ `/api/v1/calendar/convert/*` (`INVALID_DATE`, `INVALID_LUNAR_DAY`, `INVALID_LEAP_MONTH`, `OUT_OF_SUPPORTED_RANGE`) gắn trực tiếp vào trường tương ứng (`aria-invalid="true"`, `aria-describedby="err-{field}"`) màu `#B42318` kèm icon cảnh báo.
     - Khi submit thất bại, tự động **chuyển focus vào trường đầu tiên có lỗi**.
  5. **Chống Nhầm Kết quả Cũ (`AC-05.4`):** Ngay khi người dùng thay đổi giá trị bất kỳ ô nhập nào (`onInputChange`), `result` được xóa (`null`) ngay lập tức để không bao giờ hiển thị ngày đã đổi của lần trước cạnh input mới.
  6. **Công bố Kết quả (`aria-live="polite"`):** Hiển thị ngày dương, thứ, ngày âm (ghi rõ `"nhuận"` nếu có), nút `[Xem lịch ngày]` (`/lich-ngay/YYYY-MM-DD`) và nút `[Sao chép]` copy chuỗi tiếng Việt chuẩn.

---

### 3.8 `Button`, `Badge`, `StatusBanner`, `Skeleton`, `EmptyState` & `ErrorState`

```ts
export interface ButtonProps {
  readonly variant: "primary" | "secondary" | "soft-ghost";
  readonly size?: "md" | "lg";             // Tối thiểu height >= 44px cho mọi size tương tác
  readonly disabled?: boolean;
  readonly isLoading?: boolean;
  readonly type?: "button" | "submit" | "reset";
  readonly href?: string;                  // Render <Link> khi là điều hướng thực tế
  readonly onClick?: () => void;
  readonly ariaLabel?: string;
  readonly children: React.ReactNode;
}

export interface StatusBannerProps {
  readonly tone: "info" | "success" | "warning" | "error";
  readonly title?: string;
  readonly message: string;
  readonly dismissible?: boolean;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
}

export interface ErrorStateProps {
  readonly kind: "not-found-404" | "invalid-date-404" | "out-of-range-404" | "service-unavailable-503" | "unexpected-500";
  readonly title: string;                   // <h1> của trang lỗi
  readonly message: string;                 // Tiếng Việt thân thiện, 0 stack trace/SQL
  readonly currentMonthHref?: string;       // "/lich-thang/YYYY/MM" cho CTA [Lịch tháng hiện tại]
  readonly supportedRange?: SolarRange;     // Bắt buộc với kind="out-of-range-404" để render DatePicker phục hồi
  readonly requestId?: string;              // Chỉ hiện mã tham chiếu ngắn cho 500/503 nếu có
  readonly showRetry?: boolean;
  readonly onRetry?: () => void;
}
```

- **Quy tắc Accessibility & Microcopy (`MASTER_DESIGN.md` §13):**
  - **`StatusBanner`:** Chỉ dùng `role="alert"` (assertive) cho lỗi khẩn cấp khi submit form hoặc lỗi dịch vụ; các thông báo `?day` fallback hoặc thông tin nhẹ dùng `role="status"` (`aria-live="polite"`). Không gán `role="alert"` cho mọi text tĩnh.
  - **`Skeleton`:** Giữ đúng chiều cao khung `DayHero` / `MonthGrid` / `DayDetailPanel` để `CLS <= 0.1` (`NFR-04`); tắt hiệu ứng shimmer khi `@media (prefers-reduced-motion: reduce)`.
  - **`EmptyState`:** Chỉ dùng khi danh sách rỗng hợp lệ (vd: lọc ngày lễ không có kết quả), **không** gọi là lỗi.
  - **`ErrorState` (`SCR-07`):**
    - `404` / `Invalid Date`: Nêu rõ lý do (vd: *"Tháng 2 năm 2026 không có ngày 31."*) + 3 CTA: `[Về Hôm nay]` (`/`), `[Lịch tháng hiện tại]`, `[Đổi ngày âm dương]` (`/doi-ngay-am-duong`).
    - `Out-of-Range`: Nêu rõ phạm vi hỗ trợ (`[minSolarYear .. maxSolarYear]`) + `DatePicker` giới hạn trong range để nhảy trực tiếp tới ngày hợp lệ.
    - `500` / `503`: *"Chưa thể tải dữ liệu lịch. Vui lòng thử lại."* + nút `[Thử lại]` + `[Về Hôm nay]`. Tuyệt đối không lộ stack trace, tên file, query SQL hay ngày âm giả.

---

## 4. Quy chuẩn Tương tác Toàn Cục (`360px`–`1440px`, Keyboard, Touch, Heading)

1. **Vùng chạm tối thiểu `44×44 CSS px` (`NFR-06`):** Áp dụng cho nút `☰ Menu`, nút đóng Drawer, tất cả link nav (Desktop & Drawer), nút `‹`/`›`/`Hôm nay`, nút `Sao chép`, các ô `CalendarCell` trên `SCR-01`/`SCR-03`, các input/select/button trên `SCR-05`, link `HolidayItem`, và link `Footer` trên Mobile.
2. **Focus Ring Thống nhất:** `outline: 2px solid #1268B3; outline-offset: 2px` trên `:focus-visible`. Đối với `CalendarCell` sát nhau trong lưới, có thể dùng `outline-offset: -2px` hoặc `z-index: 2` khi focus để vòng xanh không bị ô bên cạnh cắt mất.
3. **Thứ bậc Heading (`h1` > `h2` > `h3` > `h4`):** Mọi component tái sử dụng có tiêu đề (`InfoCard`, `DayDetailPanel`, `HourTable`, `HolidayList`, `CalendarGrid`) đều nhận prop `headingLevel` để giữ đúng cây ngữ nghĩa của từng trang `SCR-01`–`SCR-07` (không bao giờ có 2 thẻ `<h1>` hoặc nhảy từ `<h1>` xuống `<h4>`).
4. **Chống tràn ngang (`360px`–`1440px+`):** Mọi grid/flex container dùng `min-width: 0`, bảng giờ/kết quả không đặt chiều rộng cứng `px` vượt `336px`, chuỗi tiếng Việt dài (tên ngày lễ, thông báo lỗi) dùng `overflow-wrap: break-word` tự nhiên.

---

## 5. Checklist Tự kiểm tra AC của `U03` (`components.md`)

- [x] **AC 1 — Component matrix rõ props/variants/usage:** Đầy đủ bảng Component Matrix (§2) và interface TypeScript/hành vi chi tiết (§3.1–§3.8) cho Header desktop, mobile menu, footer, breadcrumbs, `DateNavigator`, `DatePicker`, `CalendarGrid`/`CalendarCell`, `DayHero`, `InfoCard`/`DayDetailPanel`/`HourTable`/`SourceNote`, `HolidayList`/`HolidayItem`, `ConverterForm`/`ConverterResult`, `StatusBanner`/`Skeleton`/`EmptyState`/`ErrorState`.
- [x] **AC 1 — Responsive 360–1440px, touch/keyboard, heading hierarchy:** Quy chuẩn rõ từng breakpoint, vùng chạm `>= 44×44px`, focus ring `#1268B3`, keyboard navigation, ARIA roles và `headingLevel` động.
- [x] **AC 2 — Không thêm filler & Đồng bộ kiến trúc:** Không có `href="#"`, không có mục `P1`–`P3`, không tính nhẩm âm lịch ở client, không dùng `month = 13`, không viết production code trước `G02`.
