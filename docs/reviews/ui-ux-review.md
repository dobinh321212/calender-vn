# Báo cáo Kiểm định Chất lượng Mockup, Prototype & Nghiệm thu UI/UX (`U13`) — Lịch Việt

- **Task ID:** `U13` — Review chất lượng mockup và duyệt UI/UX *(Exit Gate Phase U)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`IN_REVIEW`** *(Đã tổng hợp kiểm định toàn bộ Phase U `U01`–`U12`, đối chiếu prototype với từng `SCR-00`–`SCR-07` & AC, đồng bộ Asset Manifest; **chờ Reviewer Agent kiểm định độc lập và Chủ dự án phê duyệt Exit Gate `U13` trước khi chuyển sang `G01` & `G02`** — tuyệt đối không tự duyệt `DONE`)*
- **Ràng buộc Giai đoạn Design (Pre-`G02`):** Hệ thống **chưa** scaffold source code (`apps/web/`, `packages/calendar-engine/`), **chưa** tạo `prisma/schema.prisma`, `Dockerfile` hay database thật, và **chưa** trích xuất ngày mẫu trong ảnh mockup hay prototype (`"Minh họa"`) làm dữ liệu thật hoặc fixture kiểm thử.
- **Tài liệu gốc đối chiếu:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2 — Phần C §10–§14, §21, §23 *Design Gate Checklist — UI/UX Design*)
  - [00-product-brief.md](../00-product-brief.md) (`A01`) · [traceability.md](../requirements/traceability.md) (`A03`) · [decision-log.md](../project/decision-log.md) (`A04`, `S08`, `S15`)
  - [02-ui-ux-design.md](../02-ui-ux-design.md) & [flows.md](../design/flows.md) (`U01`)
  - [design-system.md](../design/design-system.md) & [ADR-009.md](../adr/ADR-009.md) (`U02`)
  - [SCR-00-shell.md](../design/screens/SCR-00-shell.md) & [components.md](../design/components.md) (`U03`)
  - Screen Specs (`U04`–`U10`): [SCR-01](../design/screens/SCR-01-home.md) · [SCR-02](../design/screens/SCR-02-day.md) · [SCR-03](../design/screens/SCR-03-month.md) · [SCR-04](../design/screens/SCR-04-year.md) · [SCR-05](../design/screens/SCR-05-converter.md) · [SCR-06](../design/screens/SCR-06-holidays.md) · [SCR-07](../design/screens/SCR-07-support.md)
  - [responsive-a11y.md](../design/responsive-a11y.md) & [state-matrix.md](../design/state-matrix.md) (`U11`)
  - [prototype-guide.md](../design/prototype-guide.md) & [docs/design/prototype/](../design/prototype/index.html) (`U12`)
  - [assets/manifest.md](../design/assets/manifest.md) *(đã đồng bộ tại `U13`)*

---

## 1. Tổng hợp Tiến độ Phase U (`U01` – `U12`)

Toàn bộ **12 task tiền đề** trong Phase U (bao gồm dependency trực tiếp `U12` của `U13`) đã được Reviewer Agent độc lập kiểm định `APPROVED` và đạt trạng thái `DONE`:

| Task ID | Nhóm Nội dung | Trạng thái | Phê duyệt Chủ dự án & Reviewer Độc lập | Tài liệu / Asset Đầu ra Chính |
|---|---|---|---|---|
| `U01` | Sitemap & User Flows (`UX-F01`–`UX-F08`) | `DONE` | Reviewer `dc5edebf` (`APPROVED` 1/3) | [02-ui-ux-design.md](../02-ui-ux-design.md), [flows.md](../design/flows.md) |
| `U02` | Nhận diện `Modern Vietnamese Calendar` & Tokens | `DONE` | **Chủ dự án duyệt concept + 2 moodboard** + Reviewer `e8e1d09b` (`APPROVED` 1/1) | [design-system.md](../design/design-system.md), [ADR-009.md](../adr/ADR-009.md), `AST-U02-01`–`02` |
| `U03` | App Shell (`SCR-00`) & 20 Shared Components | `DONE` | **Chủ dự án duyệt 2 mockup** + Reviewer `2831be57` (`APPROVED` 1/3) | [SCR-00-shell.md](../design/screens/SCR-00-shell.md), [components.md](../design/components.md), `AST-U03-01`–`02` |
| `U04` | `SCR-01` Trang chủ Hôm nay (`/`) | `DONE` | **Chủ dự án duyệt 2 mockup** + Reviewer `4efbe62b` (`APPROVED` 2/3) | [SCR-01-home.md](../design/screens/SCR-01-home.md), `AST-U04-01`–`02` |
| `U05` | `SCR-02` Lịch ngày (`/lich-ngay/YYYY-MM-DD`) | `DONE` | **Chủ dự án duyệt 2 mockup** + Reviewer `5ce8324a` (`APPROVED` 1/3) | [SCR-02-day.md](../design/screens/SCR-02-day.md), `AST-U05-01`–`02` |
| `U06` | `SCR-03` Lịch tháng (`/lich-thang/YYYY/MM`) | `DONE` | **Chủ dự án duyệt 2 mockup** + Reviewer `2f998d74` (`APPROVED` 1/3) | [SCR-03-month.md](../design/screens/SCR-03-month.md), `AST-U06-01`–`02` |
| `U07` | `SCR-04` Lịch năm (`/lich-nam/YYYY`) | `DONE` | **Chủ dự án duyệt 2 mockup** + Reviewer `d1689986` (`APPROVED` 1/3) | [SCR-04-year.md](../design/screens/SCR-04-year.md), `AST-U07-01`–`02` |
| `U08` | `SCR-05` Đổi ngày âm dương (`/doi-ngay-am-duong`) | `DONE` | **Chủ dự án duyệt 2 mockup** + Reviewer `1fa4e8be` (`APPROVED` 1/3) | [SCR-05-converter.md](../design/screens/SCR-05-converter.md), `AST-U08-01`–`02` |
| `U09` | `SCR-06` Ngày lễ (`/ngay-le`, `/ngay-le/YYYY`) | `DONE` | **Chủ dự án duyệt 2 mockup** + Reviewer `32fb5150` (`APPROVED` 1/3) | [SCR-06-holidays.md](../design/screens/SCR-06-holidays.md), `AST-U09-01`–`02` |
| `U10` | `SCR-07` Giới thiệu, Chính sách & Lỗi | `DONE` | **Chủ dự án duyệt 2 mockup** + Reviewer `3c69925b` (`APPROVED` 1/3) | [SCR-07-support.md](../design/screens/SCR-07-support.md), `AST-U10-01`–`02` |
| `U11` | Kiểm định Responsive (`360–1440px`), A11y & State Matrix | `DONE` | Reviewer `d8199169` (`APPROVED` 1/3) | [responsive-a11y.md](../design/responsive-a11y.md), [state-matrix.md](../design/state-matrix.md) |
| `U12` | Interactive Prototype (`SCR-00`–`SCR-07`, `UX-F01`–`UX-F08`) | `DONE` | Reviewer `1c75f06d` (`APPROVED` 1/3) *(chờ Chủ dự án duyệt trực quan tại `U13`)* | [docs/design/prototype/](../design/prototype/index.html), [prototype-guide.md](../design/prototype-guide.md) |

---

## 2. Đối chiếu Prototype (`U12`) với Screen Specs (`SCR-00`–`SCR-07`) & Sửa lỗi Mockup AI

Quá trình đối chiếu trực tiếp giữa [app.js](../design/prototype/app.js) (`3.024` dòng), [data.js](../design/prototype/data.js) (`571` dòng), [styles.css](../design/prototype/styles.css) (`2.081` dòng), [responsive-a11y.md](../design/responsive-a11y.md) và từng Screen Spec (`SCR-00`–`SCR-07`) xác nhận:

| Màn hình | Luồng & AC Đối chiếu | Kết quả Khớp Prototype vs Screen Spec | Lỗi Mockup AI Đã Sửa Sạch Trong Spec & Prototype |
|---|---|---|---|
| **`SCR-00`** App Shell | `U03` AC 1–2, `UX-F01`–`F08` | Header Desktop (`>= 1024px`) đúng 5 mục MVP (`Hôm nay`, `Lịch tháng`, `Lịch năm`, `Đổi ngày`, `Ngày lễ`), không chứa mục `P1`–`P3` hay Dark Mode toggle; Mobile Top Bar + Slide-over Drawer (`< 1024px`) có focus trap + `Escape` + trả focus; Footer 4 link thật + `rulesVersion`. | Đồng bộ logo **tờ lịch + trăng khuyết** (`AST-BRAND-01`) từ bản Desktop cho mọi màn hình (bỏ logo trăng+mây ở `AST-U02-02`); thay bottom bar 3 mục bằng Drawer 5 mục MVP + `Giới thiệu`, `Chính sách`. |
| **`SCR-01`** Trang chủ (`#/`) | `FR-01`, `AC-01`, `U04`, `UX-F01` | Desktop 2 cột (`DayHero` trái + `CompactMonthGrid` & `Ngày lễ sắp tới` phải); Mobile 1 cột *above-the-fold*; có mô phỏng `G-03`/`G-04` qua `00:00 VN`. | **Ẩn Breadcrumb** trên `/` (khắc phục `AST-U04-01`); không làm mờ ngày `19`, `25`, `26` cùng tháng; thêm số âm trong mini-grid; tách `DateNavigator` ngày khỏi điều hướng tháng; ẩn `AST-MOTIF-01` `< 768px`. |
| **`SCR-02`** Lịch ngày (`#/lich-ngay/YYYY-MM-DD`) | `FR-02`, `AC-02`, `FR-07`, `U05`, `UX-F02` | `DayHero` + `InfoCard` + `HourTable` + `SourceNote`; giữ ngày cố định khi qua `00:00 VN` (`G-05`); nút biên `1901-01-01` / `2100-12-31` `disabled`; `Sao chép liên kết` (`COPY-01` & fallback `COPY-02`). | Đặt **`activeNav = "none"`** (không gạch chân `Hôm nay` như `AST-U05-01`); Breadcrumb 4 cấp; thêm CTA `Xem lịch tháng`; `HourTable` đủ **13 segments** khi `verified` kèm nhãn chữ `"Giờ Hoàng đạo"`/`"Giờ Hắc đạo"`, mặc định `unavailable` không bịa giờ mẫu. |
| **`SCR-03`** Lịch tháng (`#/lich-thang/YYYY/MM`) | `FR-03`, `AC-03`, `U06`, `UX-F03` | Lưới cố định **7 cột × 6 hàng = 42 ô**; Desktop 70/30 sticky (`body` dùng `overflow-x: clip`); Mobile giữ 7 cột + panel dưới lưới; `?day=DD` dùng `replaceState`; roving tabindex (`Arrow`/`Home`/`End`); thông báo `?day=31` không hợp lệ ở tháng `04`. | **Sửa lỗi tô đỏ cột `T7` ở `AST-U06-02`**: `.lv-cal-weekday--sat` giữ `#232522`, chỉ `.lv-cal-weekday--sun` (`CN`) dùng `#8A3438`; phân biệt `Today` vs `Selected` vs `Today + Selected` (`inset 2px #FFFFFF`); hiển thị nhãn `Tháng nhuận` (`isLeapMonth: true`, không `month = 13`). |
| **`SCR-04`** Lịch năm (`#/lich-nam/YYYY`) | `FR-04`, `AC-04`, `U07`, `UX-F04` | Đủ 12 tháng (`4×3` Desktop, `3×4` `768px`, `2×6` `390px`, `1×12` `360px`); chỉ **12 tab stop** ở tiêu đề `Tháng 1`..`Tháng 12`; năm `2024` có `29/02`, `2026` có `28/02`. | **Sửa lỗi tô đỏ cột `T7`** cả Desktop & Mobile (`AST-U07-01`/`02`); cố định 6 hàng tuần đều nhau; ở `360px` chuyển 1 cột để chữ `>= 12px`; ẩn `AST-MOTIF-01` `< 768px`. |
| **`SCR-05`** Đổi ngày (`#/doi-ngay-am-duong`) | `FR-05`, `AC-05`, `U08`, `UX-F05`–`F06` | Hai tab `Dương → Âm` và `Âm → Dương`; phân biệt tháng thường / `isLeapMonth` (`01/11 nhuận 2033`); sửa input xóa ngay kết quả cũ (`CONV-01`); ca `31/02/2026`, `29/02/1900`, `30/11 nhuận 2033`, `15/06 nhuận 2026`, `01/01/1850` báo lỗi `422` gắn cạnh trường + focus trường lỗi. | **Sửa contrast nút disabled Mobile** (`#EFECE6` / `#767972` thay chữ trắng trên xám nhạt ở `AST-U08-02`); giữ nút `Đổi ngày` bấm được khi lỗi nhập liệu để kích hoạt validation + focus; không âm thầm normalize `31/02` thành `03/03`. |
| **`SCR-06`** Ngày lễ (`#/ngay-le`, `#/ngay-le/YYYY`) | `FR-06`, `AC-06`, `U09`, `UX-F07` | 4 pill lọc danh mục + toggle `Bao gồm Mùng 1 & Rằm`; 6 biến thể badge có nhãn chữ + icon + kiểu viền; banner `HOL-03` khi thiếu `HolidayOverride`; `EmptyState` + `Xóa bộ lọc` (`HOL-06`). | Thay icon external-link ở `"Nguồn & phương pháp"` bằng điều hướng nội bộ `/gioi-thieu#nguon-du-lieu`; phân biệt `annotate-swap` (`isOfficialDayOff: false`); `DateNavigator` 2 hàng `< 640px`; ẩn `AST-MOTIF-01` `< 768px`. |
| **`SCR-07`** Hỗ trợ & Lỗi | `NFR-06`, `NFR-10`, `U10`, `UX-F08` | Tách `/gioi-thieu` (5 mục lục anchor `#phuong-phap`..`#lien-he`), `/chinh-sach`, và 4 màn hình lỗi (`404 Ngày không hợp lệ`, `404 Ngoài phạm vi` có picker `1901–2100`, `503`, `500` có `requestId` ngắn, `0` stack trace). | Đặt **`activeNav = "none"`** (sửa lỗi tô đỏ mục `Ngày lễ` ở `AST-U10-02`); **ẩn Breadcrumb trên mọi trang lỗi**; thay icon external-link ở `/chinh-sach` bằng icon nội bộ; giữ `SUPPORT_EMAIL` chưa công bố (`TBD-09`). |

---

## 3. Kiểm định Typography, Bố cục, Navigation, Contrast & Responsive

### 3.1 Kết quả Kiểm tra Định lượng & Kỹ thuật Thực tế (`2026-12-18`)
1. **Kiểm tra cú pháp JavaScript Prototype (`node --check`):**
   - `docs/design/prototype/data.js` và `docs/design/prototype/app.js` pass `node --check` (`0` lỗi cú pháp).
2. **Kiểm thử Smoke Run bằng Node VM trên `30` route mục tiêu (`index.html` + `data.js` + `app.js`):**
   - **`30/30` route** (`#/`, `#/lich-ngay/*` hợp lệ/biên/sai/ngoài phạm vi, `#/lich-thang/*` hợp lệ/sai `?day=31`/tháng `13`, `#/lich-nam/*` thường/nhuận/ngoài phạm vi, `#/doi-ngay-am-duong`, `#/ngay-le*`, `#/gioi-thieu`, `#/chinh-sach`, `#/503`, `#/500`, `#/duong-dan-khong-ton-tai`) render thành công với **duy nhất `1` thẻ `<h1>` mỗi trang**.
   - Tổng số `href` duy nhất phát sinh qua `30` route: **`171` URLs**; số lượng liên kết rỗng `href="#"`: **`0`**.
3. **Kiểm định Parity Design Tokens (`design-system.md` vs `prototype/styles.css`):**
   - Tất cả `50` biến màu, radius, shadow, focus ring và spacing cốt lõi trong [design-system.md §6.1](../design/design-system.md#61-contract-css-custom-properties-root) đều có mặt trong [prototype/styles.css](../design/prototype/styles.css).
   - `prototype/styles.css` có thêm `18` token mở rộng cần chuẩn hóa khi hiện thực `apps/web/src/styles/tokens.css` tại `W01`: `--lv-space-10` (`2.5rem`), `--lv-space-16` (`4rem`), `10` biến `--lv-type-*` (`5rem` → `0.75rem`) và `6` biến border semantic (`--lv-color-primary-border-soft`, `--lv-color-accent-border-soft`, `--lv-color-success-border`, `--lv-color-info-border`, `--lv-color-warning-border`, `--lv-color-danger-border`) — đã ghi nhận vào `DEF-U13-03` cho `W01`.
4. **Typography, Contrast & Responsive (`360px`–`1440px` + Zoom `200%`):**
   - Font chuẩn `Be Vietnam Pro` (weights `400, 500, 600, 700`, `tabular-nums`, self-hosted tại build time theo `D-S14-01`), sàn chữ tối thiểu `>= 12px`, `max-width: 70ch` cho văn bản dài.
   - Đã đo đủ `23` cặp màu trong `design-system.md` §2.3 & `responsive-a11y.md` §5.1 (chữ thường `>= 4.5:1`, viền điều khiển/focus `>= 3.0:1`; cấm `#A77C3A` cho chữ nhỏ `<= 16px`, thay bằng `#7B5822` `>= 5.68:1`).
   - Toán học chống tràn ngang tại mốc khắc nghiệt `360px` (`336px` khả dụng) được chứng minh trong `responsive-a11y.md` §2.3 (`46.28×56px` cho mỗi ô `SCR-03`, `44×44px` tối thiểu cho mọi nút tương tác) và khớp với các breakpoint `385px`/`640px`/`768px`/`1024px`/`1280px` trong `prototype/styles.css`.
   - **Giới hạn đã biết:** Việc mở trực tiếp [preview.html](../design/prototype/preview.html) bằng trình duyệt đồ họa để kiểm tra trực quan ở `1440px`, `1024px`, `768px`, `390px`, `360px` thuộc thẩm quyền nghiệm thu trực tiếp của Chủ dự án tại Gate `U13` (`BLK-U13-01`); đo đạc tự động qua Playwright trên Next.js build thật thuộc `Q05`–`Q06`.

---

## 4. Kiểm định Nguồn, Bản quyền & Đồng bộ Asset Manifest (`U13` AC 2)

### 4.1 Kiểm tra Toàn vẹn Toàn bộ `18/18` Ảnh Mockup/Moodboard (`AST-U02-01`..`AST-U10-02`)
Quá trình hash và đọc header JPEG trực tiếp trên toàn bộ file ảnh trong `docs/design/assets/` và `docs/design/mockups/SCR-01/`..`SCR-07/` xác nhận **18/18 file** khớp **100%** kích thước pixel, dung lượng byte và mã `SHA-256` đã ghi trong [docs/design/assets/manifest.md](../design/assets/manifest.md):

| Asset ID | Tệp Trong Repo | Kích thước & Dung lượng | SHA-256 (8 ký tự đầu — Khớp 100%) |
|---|---|---|---|
| `AST-U02-01` / `02` | `assets/moodboard-desktop.jpg`, `moodboard-mobile.jpg` | `1008×703` (`145.794 B`) · `517×693` (`57.824 B`) | `a95c2a1a...` · `3ab914f2...` |
| `AST-U03-01` / `02` | `assets/scr-00-shell-desktop.jpg`, `scr-00-shell-mobile.jpg` | `1075×771` (`69.421 B`) · `1145×764` (`102.535 B`) | `1acf1cfc...` · `6feb9771...` |
| `AST-U04-01` / `02` | `mockups/SCR-01/scr-01-home-desktop.jpg`, `mobile.jpg` | `1082×769` (`119.456 B`) · `538×779` (`64.053 B`) | `a836ff4d...` · `471df49a...` |
| `AST-U05-01` / `02` | `mockups/SCR-02/scr-02-day-desktop.jpg`, `mobile.jpg` | `719×778` (`100.644 B`) · `513×761` (`63.399 B`) | `5be21da6...` · `89ee09f0...` |
| `AST-U06-01` / `02` | `mockups/SCR-03/scr-03-month-desktop.jpg`, `mobile.jpg` | `1065×767` (`129.320 B`) · `514×761` (`69.039 B`) | `a2c479dd...` · `9047909b...` |
| `AST-U07-01` / `02` | `mockups/SCR-04/scr-04-year-desktop.jpg`, `mobile.jpg` | `1116×801` (`165.882 B`) · `505×758` (`78.672 B`) | `ae090cc9...` · `d832a1ab...` |
| `AST-U08-01` / `02` | `mockups/SCR-05/scr-05-converter-desktop.jpg`, `mobile.jpg` | `978×703` (`78.895 B`) · `467×687` (`47.727 B`) | `83d40977...` · `7e2b94ff...` |
| `AST-U09-01` / `02` | `mockups/SCR-06/scr-06-holidays-desktop.jpg`, `mobile.jpg` | `1036×747` (`117.583 B`) · `525×762` (`72.818 B`) | `4fcfc922...` · `02bb732a...` |
| `AST-U10-01` / `02` | `mockups/SCR-07/scr-07-support-desktop.jpg`, `mobile.jpg` | `1072×769` (`134.700 B`) · `1008×681` (`138.258 B`) | `8926e6dd...` · `8047c33e...` |

### 4.2 Đồng bộ Asset Manifest, License & Sửa Lỗi Liên kết Tài liệu
- **Kiểm tra License & CSP (`D-S14-01`):**
  - `AST-FONT-01`: `Be Vietnam Pro` — `SIL Open Font License 1.1` (bắt buộc self-hosted via `next/font/google` tại `W01`, `0` gọi `fonts.googleapis.com`/`gstatic.com` lúc runtime).
  - `AST-ICON-01`: `lucide-react` — `ISC License` (pin version tại `F01`).
  - `AST-BRAND-01` / `02` & `AST-MOTIF-01`: Vector nguyên bản tự tạo cho *Lịch Việt*, không sao chép tài sản của sản phẩm khác.
  - `AST-PROTO-01`: Prototype tĩnh tại `docs/design/prototype/` — `0` external CDN/script/font URL (chỉ có XML namespace `http://www.w3.org/2000/svg` và chuỗi URL copy mẫu `https://lichviet.example/lich-ngay/...`).
- **Lỗi đồng bộ đã phát hiện và sửa ngay trong `U13`:**
  1. [docs/design/assets/manifest.md](../design/assets/manifest.md): Cập nhật trạng thái từ `IN_REVIEW (U10)` sang `IN_REVIEW (U13 — Exit Gate Phase U)`, cập nhật tham chiếu `U10`–`U12` (`DONE`), bổ sung `AST-PROTO-01`, và mã hóa `%28done%29` cho các liên kết `TASK/U02`..`TASK/U12` (sửa triệt để lỗi link gãy tới `TASK/U10` và lỗi parser Markdown cắt tại dấu `)`).
  2. [docs/design/responsive-a11y.md](../design/responsive-a11y.md): Sửa liên kết `TASK/U11` sang file `...%20%28done%29.md`.
  3. **Kiểm tra lại toàn bộ `36` file Markdown Phase U & ADR-009 + `ui-ux-review.md`:** **`0` liên kết nội bộ bị gãy** sau chỉnh sửa.

---

## 5. Kiểm định Data Mapping & Chống Bịa Dữ liệu (`Anti-Fake-Data`)

1. **Khớp Hợp đồng Dữ liệu `S11` ([interfaces.md](../design/interfaces.md) & [calendar-v1.yaml](../../contracts/openapi/calendar-v1.yaml)):**
   - `SCR-01`–`SCR-07` đều ánh xạ đúng DTO (`DayInfo`, `MonthGrid`, `MonthCell`, `YearOverview`, `HolidayOccurrence`, `CalendarMetaDto`, `CulturalInfo<T>`, `SolarToLunarConversionDto`, `LunarToSolarConversionDto`).
   - Không có logic tính âm lịch hay Can Chi viết lại ở tầng UI (`Zero Calculation Duplication`); mọi ngày âm trong `data.js` chỉ nạp từ tập fixture đối chiếu (`1985-01-21`, `2007-02-17`, `2033-12-22..2034-01-19`) và ngày giao diện mẫu (`2026-12-18` gắn nhãn **`Minh họa`**).
2. **Tuân thủ `month = 13` & `FR-07` (`ADR-006`, `ADR-008`, `ADR-016`):**
   - Toàn bộ specs, `state-matrix.md`, `prototype/data.js` và `app.js` đều biểu diễn tháng nhuận bằng `isLeapMonth: boolean` + nhãn `"Tháng {M} nhuận"`, **không** có code nào gán `month = 13` (duy nhất 1 dòng comment ghi chú quy tắc cấm trong `data.js:7`).
   - `FR-07` trong prototype mặc định ở trạng thái `unavailable` (*"Thông tin này đang được xác minh."*); chế độ `Verified` trong thanh demo chỉ phục vụ duyệt UI `HourTable` `13` segments (`H1`) và gắn nhãn rõ `"Minh họa"`.
   - `HolidayOccurrence` tách rạch ròi `isOfficialDayOff: true` vs `false` (`commemoration`, `tradition`, `monthly-observance`, `annotate-swap`).
3. **Kiểm tra ranh giới Pre-`G02`:** Danh sách thư mục gốc repo chỉ gồm `.agents`, `.git`, `.gitattributes`, `AGENTS.md`, `TASK`, `contracts`, `docs`, `gemini` — **0** production code (`apps/`, `packages/`), **0** `prisma/schema.prisma`, **0** `Dockerfile`, **0** DB thật.

---

## 6. Danh sách Vấn đề Chưa duyệt: `Blocking` (Exit Gate `U13`) vs `Deferred`

> Tuân thủ tiêu chí `U13` (`AC 2`): **tuyệt đối không tự duyệt thay Chủ dự án và không che giấu điểm mở**.

### 6.1 `Blocking` tại Exit Gate `U13` (Cần Chủ dự án Phê duyệt Trước khi Chuyển `G01` / `G02`)

| Mã Blocker | Tham chiếu | Nội dung Cần Chủ dự án Quyết định / Duyệt | Điều kiện Gỡ Block (`Exit Phase U`) | Owner | Trạng thái |
|---|---|---|---|---|---|
| **`BLK-U13-01`** | `TASK/U12`, `TASK/U13` AC 1, `MASTER_DESIGN.md` §14 & §23 | **Phê duyệt trực quan Interactive Prototype (`preview.html` / `index.html`) và tổng thể `18` mockup + quy tắc hiệu chỉnh (`SCR-00`–`SCR-07`)** | Chủ dự án mở `docs/design/prototype/preview.html` (Desktop `1440px`/`1024px`, Tablet `768px`, Mobile `390px`/`360px`), duyệt flow `UX-F01`–`UX-F08` và xác nhận `Approved` (hoặc phản hồi điểm cần chỉnh sửa). | **Chủ dự án** | **`Pending PO Approval`** |
| **`BLK-U13-02`** | `TBD-04`, `ADR-011`, `SCR-03`, `DEF-S15-03` | **Chốt hành vi `selectedDay` khi chuyển tháng trên `SCR-03`** | Xác nhận chốt phương án đã thiết kế & chạy thử trong prototype: đặt về ngày `1` (nếu chuyển về tháng hiện tại thì chọn `Hôm nay`) và đồng bộ URL `?day=DD` bằng `router.replace`. | **Chủ dự án** | **`Pending PO Approval`** |
| **`BLK-U13-03`** | `ADR-009`, `design-system.md`, `manifest.md` | **Chốt UI Design System v1.0 & Asset Manifest (`U02`–`U13`)** | Xác nhận chốt bộ tokens `Modern Vietnamese Calendar` (Light Mode `P0`, `#A52B33`/`#F8F5EF`/`#7B5822`, `Be Vietnam Pro` self-hosted, `AST-BRAND-01`) để mở khóa `G01`/`G02`. | **Chủ dự án** | **`Pending PO Approval`** |

### 6.2 `Deferred` (Đã Ghi nhận Rõ, Không Chặn `U13`, Chuyển sang Phase `W` / `Q` / `R`)

| Mã Deferred | Tham chiếu | Nội dung Chuyển tiếp | Mốc Giải quyết Bắt buộc | Owner |
|---|---|---|---|---|
| **`DEF-U13-01`** (`TBD-01`) | `ADR-015`, `S12` | Domain chính thức (`SITE_URL` env) | Trước deploy Staging/Prod (`R01`, `R05`) | Chủ dự án + DevOps |
| **`DEF-U13-02`** (`TBD-09`) | `A04`, `SCR-07` (`U10`) | Địa chỉ email hỗ trợ cụ thể (`SUPPORT_EMAIL`) cho Footer & `/chinh-sach` | Trước `W13` / `R01` | Chủ dự án |
| **`DEF-U13-03`** | `U02`–`U12` Minor Notes | Các chi tiết triển khai đã định danh sẵn cho Phase C/W:<br>1) Đưa đủ `--lv-space-10`, `--lv-space-16`, `--lv-type-*` & `6` border tokens vào `apps/web/src/styles/tokens.css` (`W01`)<br>2) Đồng bộ anchor TOC `/chinh-sach` (`W13`, minor `U10`)<br>3) Cấp đủ `6` hàng/`42` ô/tháng trong `MonthGrid` (`C11`/`W08`, minor `U06`)<br>4) Áp badge `annotate-swap` theo `dateBasis` & `isOfficialDayOff=false` (`W07`, minor `U05`) | `C11`, `W01`, `W07`, `W08`, `W13` *(sau `G02`)* | Developer Agent |
| **`DEF-U13-04`** | `NFR-06`, `NFR-07`, `TC-014`–`TC-017` | Đo kiểm tự động trên build Next.js thật bằng Playwright + axe-core ở `360/390/768/1024/1440px`, zoom `200%`, keyboard & no-JS SSR | `Q05`, `Q06` | QA / Developer |

---

## 7. Đối chiếu Design Gate Checklist (`MASTER_DESIGN.md` §23 — Phần UI/UX Design)

| Hạng mục Checklist (`MASTER_DESIGN.md` §23) | Mức độ Đáp ứng Hiện tại | Trạng thái |
|---|---|---|
| 1. Wireframe và hifi mockup `SCR-01`–`07`, desktop + mobile web | Đầy đủ `SCR-00`–`SCR-07` kèm `18/18` ảnh `AST-U02-01`..`AST-U10-02` đã duyệt từng task tại `U02`–`U10`. | **Đạt (chờ chốt tổng thể `BLK-U13-01`)** |
| 2. Navigation và flows hoàn chỉnh, không link/nút rỗng | `UX-F01`–`UX-F08` đầy đủ; prototype chạy `30/30` route với `171` hrefs, `0` `href="#"`, không menu `P1`–`P3`. | **Đạt** |
| 3. Tokens, typography tiếng Việt, component variants và state matrix | `design-system.md`, `components.md` (`20` components), `state-matrix.md` (`G-01`–`10`, `CELL-01`–`09`, `CONV-01`–`06`, `HOL-01`–`07`, `COPY-01`–`02`), `Be Vietnam Pro` self-hosted. | **Đạt (chờ chốt `BLK-U13-02` & `BLK-U13-03`)** |
| 4. Responsive, accessibility, contrast, keyboard, touch được review | `responsive-a11y.md` chứng minh `360–1440px` (`0` overflow, `>= 44×44px`), `200%` zoom, `23` cặp contrast WCAG 2.2 AA, roving tabindex & Drawer focus trap. | **Đạt (chờ verify trình duyệt `BLK-U13-01` & `Q05`/`Q06`)** |
| 5. Cultural content separation, source/disclaimer và unavailable states | Tách rạch ròi `DATA-CORE`/`DATA-REF`/`DATA-CULT`, `FR-07` mặc định `unavailable`, không `month = 13`, nhãn `"Minh họa"` tách khỏi fixture/production. | **Đạt** |
| 6. Asset license/manifest được duyệt | `docs/design/assets/manifest.md` đã đồng bộ đầy đủ `U02`–`U13`, SHA-256 `18/18` khớp `100%`, license hợp lệ (`SIL OFL 1.1`, `ISC`, tự tạo), `0` link gãy. | **Đạt (chờ chốt tại `U13`)** |

---

## 8. Kết luận & Đề xuất Bước Tiếp theo (`IN_REVIEW`)

1. **Tài liệu & Prototype Phase U** đã hoàn thiện, đồng bộ và đạt `0` lỗi liên kết nội bộ, `0` vi phạm Pre-`G02`, `0` dữ liệu bịa.
2. **Đề nghị dành cho Reviewer Agent & Chủ dự án:**
   - **Reviewer Agent:** Kiểm định độc lập tài liệu này, `manifest.md`, `responsive-a11y.md` và đối chiếu chứng cứ trước khi chuyển lên Chủ dự án.
   - **Chủ dự án:** Mở kiểm tra trực quan [docs/design/prototype/preview.html](../design/prototype/preview.html) và phê duyệt `3` mục **`BLK-U13-01`..`BLK-U13-03`** để chính thức đóng **Exit Gate `U13` (`Phase U DONE`)** và mở khóa **`G01` (Test Plan)** → **`G02` (Design Gate trước code)**.
