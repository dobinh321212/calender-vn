# Hướng dẫn Demo & Kiểm thử UI/UX Prototype — Lịch Việt

- **Task ID:** `U12` — Tạo prototype tương tác UI/UX *(Phase U: `U01`–`U13`)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`IN_REVIEW`** *(Chờ Reviewer Agent kiểm định độc lập và Chủ dự án nghiệm thu tại `U13`)*
- **Ràng buộc Giai đoạn Design (Pre-`G02`):** Bộ prototype tại [docs/design/prototype/](./prototype/index.html) là **tài liệu thiết kế tĩnh tách biệt hoàn toàn** phục vụ nghiệm thu trải nghiệm người dùng trước Design Gate `G02`. **KHÔNG** thuộc mã nguồn production (`apps/web/`, `packages/calendar-engine/`), **KHÔNG** kết nối MySQL, và **KHÔNG** thay thế cho Calendar Engine tại Phase C.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2 — `FR-01`–`FR-07`, `FR-12`, §10–§13)
  - [flows.md](./flows.md) (`U01` — `UX-F01`–`UX-F08`)
  - [design-system.md](./design-system.md) (`U02` — `Modern Vietnamese Calendar`)
  - [SCR-00-shell.md](./screens/SCR-00-shell.md) & [components.md](./components.md) (`U03`)
  - Screen Specs (`U04`–`U10`): [SCR-01](./screens/SCR-01-home.md) · [SCR-02](./screens/SCR-02-day.md) · [SCR-03](./screens/SCR-03-month.md) · [SCR-04](./screens/SCR-04-year.md) · [SCR-05](./screens/SCR-05-converter.md) · [SCR-06](./screens/SCR-06-holidays.md) · [SCR-07](./screens/SCR-07-support.md)
  - [responsive-a11y.md](./responsive-a11y.md) & [state-matrix.md](./state-matrix.md) (`U11` — `DONE`)
  - [fixture-manifest.md](../research/fixture-manifest.md) (`S03`) · [holiday-rules.md](./holiday-rules.md) (`S05`)

---

## 1. Cấu trúc Thư mục Prototype & Cách Mở Demo

| Tệp | Vai trò | Ghi chú |
|---|---|---|
| [prototype/index.html](./prototype/index.html) | Ứng dụng Prototype chính (`SCR-00`–`SCR-07`) | Mở trực tiếp qua `file://` hoặc HTTP local; dùng hash routing (`#/`) để không cần server rewrite và không tạo link chết. |
| [prototype/preview.html](./prototype/preview.html) | **Trình xem Desktop & Mobile song song** | Nhúng `index.html` qua `<iframe>` với các nút chọn tức thì: **Desktop `1440px` + Mobile `390px` cạnh nhau**, `1024px`, `768px`, `390px`, `360px` để kiểm tra media query CSS thật. |
| [prototype/styles.css](./prototype/styles.css) | Bộ Design Tokens (`U02` + `--lv-space-10`/`16`) & Responsive CSS | Đáp ứng đầy đủ 5 mốc `360/390/768/1024/1440px`, `prefers-reduced-motion`, focus ring `#1268B3`, touch target `>= 44×44px`. |
| [prototype/data.js](./prototype/data.js) | Toán học Gregorian (`ISO 8601`) & Tập Fixture Minh họa | **Không** nhúng thuật toán âm lịch giả; chỉ nạp fixture đối chiếu (`1985`, `2007`, `2033`) và mẫu gắn nhãn `"Minh họa"`. |
| [prototype/app.js](./prototype/app.js) | Điều hướng, quản lý state, a11y & mô phỏng lỗi | Xử lý Drawer focus trap, `DatePicker`, roving tabindex `SCR-03`, validation `422` `SCR-05`, lọc `SCR-06`, phục hồi lỗi `SCR-07`. |

### Cách khởi chạy nhanh
1. **Cách 1 (Không cần cài đặt):** Mở trực tiếp tệp [docs/design/prototype/preview.html](./prototype/preview.html) (hoặc [index.html](./prototype/index.html)) bằng trình duyệt Chrome/Edge/Firefox/Safari.
2. **Cách 2 (Qua HTTP cục bộ để test nút `Sao chép` Clipboard API):**
   ```bash
   python3 -m http.server 4173 --bind 127.0.0.1 --directory docs/design/prototype
   ```
   Sau đó mở `http://127.0.0.1:4173/preview.html` (hoặc `http://127.0.0.1:4173/index.html`). *(Lưu ý: Mở qua `file://` có thể bị trình duyệt tắt `navigator.clipboard`, khi đó nút `Sao chép liên kết` sẽ kích hoạt đúng trạng thái fallback `COPY-02` theo thiết kế).*

---

## 2. Giới hạn Dữ liệu & Cam kết Trung thực (`Anti-Fake-Data` — AC 2)

1. **Tách biệt hoàn toàn khỏi Production (`Pre-G02`):** Không có bất kỳ dòng code nào trong `apps/` hay `packages/`; toàn bộ logic và dữ liệu nằm gọn trong `docs/design/prototype/`.
2. **Dữ liệu Dương lịch (`src-gregorian-iso`):** Số ngày trong tháng (`28/29/30/31`), năm nhuận dương (`2000`, `2024` có `29/02`; `1900`, `2026`, `2100` chỉ có `28/02`), thứ trong tuần (`Thứ Hai = 1` .. `Chủ nhật = 7`) và cộng/trừ ngày dân dụng được tính bằng số học Gregorian thuần túy trong [data.js](./prototype/data.js).
3. **Dữ liệu Âm lịch (`KHÔNG` bịa thuật toán):**
   - Prototype **không** cài đặt thuật toán âm lịch phỏng đoán ở JS để tránh sai lệch `UTC+7` hoặc sai tháng nhuận.
   - Chỉ nạp một tập **Fixture đối chiếu** đã ghi trong [fixture-manifest.md](../research/fixture-manifest.md) (`1985-01-21` Tết Ất Sửu, `2007-02-17` Tết Đinh Hợi, `2033-12-22` đến `2034-01-19` Tháng 11 nhuận `29` ngày với `isLeapMonth: true`, tuyệt đối **không** dùng `month = 13`) và mốc giao diện mẫu (`2026-12-18` gắn badge **`Minh họa`**).
   - Các ngày khác nằm trong `[1901..2100]` nhưng ngoài tập fixture tĩnh sẽ hiển thị thông báo minh bạch *"Chưa nối Calendar Engine (Phase C) — Prototype chỉ nạp fixture minh họa"* thay vì bịa ngày âm.
4. **Dữ liệu `FR-07` (`Can Chi`, `Tiết khí`, `Giờ Hoàng đạo`):**
   - Mặc định mở ở trạng thái **`unavailable`** (*"Thông tin này đang được xác minh"* — không vẽ giờ mẫu giả).
   - Thanh **Prototype Control Bar** ở đầu trang cho phép chuyển giữa `Unavailable`, `Partial` và `Verified (Minh họa H1 13 phân đoạn qua nửa đêm)` để review giao diện cả 3 trạng thái `CULT-01`..`CULT-03`.
5. **Dữ liệu Ngày lễ (`FR-06`):** Tách rõ `Ngày lễ · Nghỉ chính thức` (`public-holiday`), `Kỷ niệm` (`commemoration`), `Truyền thống` (`tradition`), `Mùng 1 / Rằm` (`monthly-observance`), `Ngày làm việc (Hoán đổi)` (`annotate-swap`, `isOfficialDayOff: false`) và hiển thị banner cảnh báo `HOL-03` khi năm chưa có `HolidayOverride`.
6. **Zero External CDN (`D-S14-01`):** Không gọi Google Fonts hay script bên ngoài lúc chạy; sử dụng `'Be Vietnam Pro'` trong font stack kèm fallback hệ thống để chạy hoàn toàn offline.

---

## 3. Kịch bản Demo Từng Luồng Chính (`UX-F01` – `UX-F08`)

### 3.1 `SCR-00` App Shell (Desktop `>= 1024px` & Mobile `< 1024px`)
- **Desktop (`1440px` / `1024px`):** Kiểm tra Header ngang gồm đúng **5 mục MVP** (`Hôm nay`, `Lịch tháng`, `Lịch năm`, `Đổi ngày`, `Ngày lễ`), logo tờ lịch + trăng khuyết (`AST-BRAND-01`) không bọc trong `<h1>`, không có menu `P1`–`P3`.
- **Mobile (`390px` / `360px`):** Nút `☰ Menu` (`44×44px`) mở Slide-over Drawer (5 mục MVP + `Giới thiệu`, `Chính sách`). Thử nhấn `Tab` / `Shift+Tab` (focus trap trong Drawer), nhấn `Escape` hoặc click nền tối để đóng và kiểm tra focus tự trả về nút `☰ Menu`.
- **Footer:** Đầy đủ `BrandLogo`, 4 liên kết thật (`Giới thiệu`, `Phương pháp & nguồn`, `Chính sách`, `Báo lỗi dữ liệu`), disclaimer văn hóa và `rulesVersion`.

### 3.2 `UX-F01` — Trang chủ `Hôm nay` (`SCR-01`, `#/`)
1. Quan sát bố cục 2 cột trên Desktop (`DayHero` trái + `CompactMonthGrid` & `Ngày lễ sắp tới` phải) và 1 cột trên Mobile (`DayHero` nằm ngay phần đầu màn hình, **ẩn Breadcrumb**, **ẩn họa tiết `AST-MOTIF-01` dưới `768px`**).
2. Bấm `‹` / `›` trên `CompactMonthGrid` (cột phải): chỉ lưới tháng đổi tháng, khối `DayHero` "Hôm nay" ở cột trái giữ nguyên.
3. Bấm **`Mô phỏng qua 00:00 VN`** hoặc **`Mô phỏng lỗi Rollover`** để kiểm tra trạng thái `G-03` / `G-04`.
4. Bấm **`Xem chi tiết ngày`** (hoặc bất kỳ ô ngày nào trong mini-grid) để chuyển sang `SCR-02`.

### 3.3 `UX-F02` — Lịch ngày chi tiết (`SCR-02`, `#/lich-ngay/YYYY-MM-DD`)
1. Kiểm tra `activeNav = "none"` (không gạch chân đỏ mục `Hôm nay` trên Header) và Breadcrumb 4 cấp.
2. Thử thanh Prototype Bar đổi `FR-07` sang `Verified (Minh họa 13 giờ H1)` để xem bảng **13 phân đoạn** (`00:00–01:00` Tý đầu ngày và `23:00–24:00` Tý cuối ngày) kèm nhãn chữ `Giờ Hoàng đạo` / `Giờ Hắc đạo`.
3. Bấm **`Sao chép liên kết`** (và nút `Mô phỏng lỗi Clipboard`) để kiểm tra cả `COPY-01` (`"Đã sao chép."`) lẫn `COPY-02` (khung input chọn sẵn).
4. Trên dropdown nhảy nhanh ở Prototype Bar, chọn **`Biên dưới 1901-01-01`** hoặc **`Biên trên 2100-12-31`** để kiểm tra nút `Ngày trước` / `Ngày sau` chuyển `disabled`.

### 3.4 `UX-F03` — Lịch tháng 7 cột (`SCR-03`, `#/lich-thang/YYYY/MM`)
1. Kiểm tra lưới cố định **7 cột × 6 hàng = 42 ô** từ `T2` đến `CN`: cột **`T7` giữ màu chữ than `#232522`**, chỉ cột **`CN` màu đỏ `#8A3438`**.
2. Thử bấm vào ngày `18` (trùng `Hôm nay`) trên `#/lich-thang/2026/12?day=18`: ô hiển thị đồng thời nền `#A52B33` và viền trong trắng `2px` (`Today + Selected`). Bấm sang ngày khác cùng tháng: URL cập nhật `?day=DD` bằng `replaceState`, panel chi tiết cập nhật tức thì mà **không làm giật cuộn trang hay mất focus bàn phím**.
3. Thử điều hướng trên lưới bằng các phím **`ArrowLeft` / `ArrowRight` / `ArrowUp` / `ArrowDown` / `Home` / `End`** (Roving Tabindex).
4. Bấm vào ô thuộc tháng liền kề (nền `#F4EFE7`): chuyển sang tháng đó kèm `?day=DD`.
5. Nhảy tới `#/lich-thang/2026/04?day=31` để kiểm tra `StatusBanner` thông báo `?day` không hợp lệ và fallback về ngày mặc định.

### 3.5 `UX-F04` — Lịch năm 12 tháng (`SCR-04`, `#/lich-nam/YYYY`)
1. Kiểm tra đủ 12 tháng (`4×3` Desktop, `3×4` Tablet `768px`, `2×6` Mobile `390px`, `1×12` Mobile `360px`), **6 hàng cố định đều nhau**, `T7` chữ đen `#232522`.
2. Nhấn phím `Tab` qua vùng lưới: chỉ có **12 điểm dừng Tab** tại tiêu đề `Tháng 1`..`Tháng 12` (`AC-04.3`).
3. Chọn `#/lich-nam/2024` (năm nhuận có `29/02`) so với `2026` (`28/02`).

### 3.6 `UX-F05` & `UX-F06` — Đổi ngày âm dương (`SCR-05`, `#/doi-ngay-am-duong`)
1. Chuyển qua lại 2 tab **`Dương → Âm`** và **`Âm → Dương`** (hỗ trợ cả phím mũi tên trái/phải).
2. Bấm các chip **Nạp nhanh ca kiểm thử** bên dưới form:
   - Fixture đúng: `21/01/1985` (Tết Ất Sửu), `17/02/2007` (Tết Đinh Hợi), `01/11 nhuận 2033` (Tháng 11 nhuận → `22/12/2033`, dùng `isLeapMonth = true`, không dùng `month = 13`).
   - Lỗi `422`: `31/02/2026`, `29/02/1900`, `30/11 nhuận 2033`, `15/06 nhuận 2026`, `01/01/1850` → báo lỗi gắn trực tiếp cạnh trường và tự động `focus()` vào trường lỗi đầu tiên (**không** tự sửa `31/02` sang `03/03`).
3. Sau khi có kết quả hợp lệ, sửa bất kỳ ô nhập nào → **kết quả cũ biến mất ngay lập tức** (`AC-05.4`).

### 3.7 `UX-F07` — Ngày lễ & Sự kiện (`SCR-06`, `#/ngay-le/2026`)
1. Thử bấm 4 pill lọc (`Tất cả`, `Ngày lễ`, `Kỷ niệm`, `Truyền thống`) và checkbox **`Bao gồm Mùng 1 & Rằm`**: kiểm tra đủ 6 biến thể badge (`Ngày lễ · Nghỉ chính thức`, `Chưa nghỉ luật định`, `Kỷ niệm`, `Truyền thống`, `Mùng 1 / Rằm`, `Ngày làm việc (Hoán đổi)`).
2. Bấm nút **`Override 2026: Có/Chưa có`** trên thanh Prototype Bar (hoặc nhảy sang năm `2025`/`2027`) để thấy banner cảnh báo `HOL-03` khi năm chưa có thông báo lịch nghỉ bổ sung chính thức.
3. Chọn lọc `Truyền thống` ở năm không có dữ liệu mẫu (vd `#/ngay-le/2024?category=tradition`) để kiểm tra `EmptyState` + nút **`Xóa bộ lọc`**.

### 3.8 `UX-F08` — Giới thiệu, Chính sách & Phục hồi lỗi (`SCR-07`)
1. Mở `#/gioi-thieu` (kiểm tra 5 nút mục lục nội bộ cuộn mượt tới 5 section `#phuong-phap`..`#lien-he` mà không phá route) và `#/chinh-sach`.
2. Kiểm tra 4 màn hình lỗi (đều **ẩn Breadcrumb**, `activeNav="none"`, không lộ stack trace):
   - `#/lich-ngay/2026-02-31` (`404 Ngày không hợp lệ`)
   - `#/lich-nam/1900` (`404 Ngoài phạm vi` kèm ô nhảy nhanh tới năm hợp lệ trong `1901–2100`)
   - `#/503` (`503 Tạm gián đoạn` kèm nút `Thử lại` + `Về Hôm nay`)
   - `#/500` (`500 Lỗi hệ thống` kèm `requestId` ngắn)

---

## 4. Kiểm định Desktop & Mobile (`360px` – `1440px`)

Mở [preview.html](./prototype/preview.html) để chuyển đổi qua lại giữa 5 mốc kích thước:
- **`1440px` & `1024px` (Desktop):** Header 1 hàng 5 mục; `SCR-01` 2 cột; `SCR-03` 70/30 sticky; `SCR-04` 4 cột × 3 hàng; họa tiết `AST-MOTIF-01` hiển thị nhẹ ở góc card (`opacity: 0.14`).
- **`768px` (Tablet):** Dùng Mobile Top Bar + Drawer (`< 1024px`); `SCR-04` 3 cột × 4 hàng; `DateNavigator` nằm 1 hàng ngang.
- **`390px` (Mobile chuẩn):** `SCR-03` giữ đủ 7 cột không tràn ngang; `SCR-04` 2 cột × 6 hàng; `SCR-06` lưới lọc `2×2`; ẩn họa tiết `AST-MOTIF-01`.
- **`360px` (Mobile hẹp):** Container padding `12px`; `SCR-04` tự chuyển **1 cột × 12 thẻ**; `SCR-05` 2 nút hành động xếp dọc 1 cột; tất cả nút chạm đạt tối thiểu `44×44px` và `scrollWidth <= clientWidth` (0 thanh cuộn ngang).

---

## 5. Checklist Tự kiểm tra Acceptance Criteria (`U12`)

- [x] **AC 1 — Prototype click được, không link chết trong flow mục tiêu (`UX-F01`–`UX-F08`):** Toàn bộ 8 luồng chính, các màn hình `SCR-00`–`SCR-07`, điều hướng Header/Drawer/Footer/Breadcrumb/DateNavigator/DatePicker, lưới tháng/năm, converter 2 chiều, bộ lọc ngày lễ và 4 trang lỗi đều click được và không có `href="#"` hay link chết.
- [x] **AC 2 — Có hướng dẫn demo, có đủ desktop/mobile, ghi rõ giới hạn dữ liệu:** Tài liệu này cung cấp hướng dẫn chạy và kịch bản demo đầy đủ; [preview.html](./prototype/preview.html) hỗ trợ xem trực tiếp Desktop (`1440px`/`1024px`), Tablet (`768px`) và Mobile (`390px`/`360px`); §2 ghi rõ ranh giới Pre-`G02`, chỉ dùng toán học Gregorian chuẩn + fixture minh họa có nhãn `"Minh họa"`, không dùng `month = 13` và không bịa dữ liệu âm lịch/Can Chi/giờ tốt.
