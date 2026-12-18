# Đặc tả User Flows, Điều hướng & Phục hồi Lỗi — Lịch Việt

- **Task ID:** `U01` — Thiết kế sitemap và user flows
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`IN_REVIEW` (Đồng đầu ra với [docs/02-ui-ux-design.md](../02-ui-ux-design.md); phần xác nhận cuối hành vi `selectedDay` trên `SCR-03` theo `D-S12-02` giữ `Proposed` tới `U06`/`U13`)**
- **Ràng buộc Giai đoạn Design:** Tài liệu mô tả luồng tương tác, URL/history state, keyboard/focus và error recovery trước Design Gate `G02`. Không viết production code; không bịa ngày âm, Can Chi, tiết khí, giờ tốt hay lịch nghỉ lễ.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2, §3, §6.2–§6.3, §10–§15)
  - [02-ui-ux-design.md](../02-ui-ux-design.md) *(Sitemap, Header/Footer, Entry/Exit Matrix)*
  - [traceability.md](../requirements/traceability.md) (`A03` — `FR-01`–`FR-07`, `FR-12`, `TC-001`–`TC-023`)
  - [interfaces.md](./interfaces.md) (`S11` — `CalendarService`, `WebRouteParser`, `ApiErrorCode`)
  - [routing-seo.md](./routing-seo.md) (`S12` — Route Matrix, `307`/`308`/`404`/`503`, `?day=DD`, `?category=`)
  - [render-cache.md](./render-cache.md) (`S13` — Midnight rollover `Asia/Ho_Chi_Minh`, Client cache, No N+1)

---

## 1. Kiến trúc Luồng Tổng thể & Quy ước Quản lý URL / History

### 1.1 Sơ đồ Liên kết Các Luồng Chính (`UX-F01` – `UX-F08`)

```mermaid
flowchart TD
  ENTRY["Điểm vào: Trực tiếp / Google Deep Link / Bookmark"] -->|"/"| F01["UX-F01: Trang chủ Hôm nay (SCR-01)"]
  ENTRY -->|"/lich-ngay/YYYY-MM-DD"| F02["UX-F02: Lịch ngày chi tiết (SCR-02)"]
  ENTRY -->|"/lich-thang/YYYY/MM"| F03["UX-F03: Lịch tháng 7 cột (SCR-03)"]
  ENTRY -->|"/lich-nam/YYYY"| F04["UX-F04: Lịch năm 12 tháng (SCR-04)"]
  ENTRY -->|"/doi-ngay-am-duong"| F05["UX-F05/F06: Đổi ngày Dương <-> Âm (SCR-05)"]
  ENTRY -->|"/ngay-le hoặc /ngay-le/YYYY"| F07["UX-F07: Danh sách Ngày lễ (SCR-06)"]
  ENTRY -->|"URL sai / Ngoài range / Outage"| F08["UX-F08: Trang lỗi & Phục hồi (SCR-07)"]

  F01 -->|"Xem chi tiết ngày / Ngày trước / Ngày sau / Chọn ngày"| F02
  F01 -->|"Xem lịch tháng / Header Lịch tháng"| F03
  F01 -->|"Header Lịch năm"| F04
  F01 -->|"Header Đổi ngày"| F05
  F01 -->|"Header Ngày lễ"| F07

  F04 -->|"Bấm tiêu đề Tháng 1..12"| F03
  F04 -->|"Xem ngày lễ năm YYYY"| F07
  F03 -->|"Chọn ô ngày (?day=DD) -> Xem chi tiết ngày"| F02
  F02 -->|"Xem lịch tháng (/lich-thang/YYYY/MM?day=DD)"| F03
  F05 -->|"Kết quả hợp lệ -> Xem lịch ngày"| F02
  F07 -->|"Bấm sự kiện -> Xem lịch ngày"| F02

  F02 -->|"Ngày sai / Ngoài range / Lỗi dịch vụ"| F08
  F03 -->|"Tháng sai / Ngoài range / Lỗi dịch vụ"| F08
  F04 -->|"Năm sai / Ngoài range / Lỗi dịch vụ"| F08
  F07 -->|"Năm sai / Ngoài range / Lỗi dịch vụ"| F08
  F08 -->|"CTA phục hồi: Về Hôm nay / Lịch tháng / Đổi ngày / Thử lại"| F01
  F08 -->|"CTA Đổi ngày âm dương"| F05
```

### 1.2 Quy tắc History Stack (`push` vs `replace`) & Deep Link (`S12`, `S13`)

| Hành động người dùng | Cơ chế điều hướng | Lý do UX & Khôi phục (`TC-013`) |
|---|---|---|
| Chuyển màn hình khác (`/`, `/lich-ngay/*`, `/lich-thang/*`, `/lich-nam/*`, `/doi-ngay-am-duong`, `/ngay-le/*`) | **`router.push` / `<a href>` chuẩn** | Cho phép bấm **Back / Forward** trình duyệt quay lại đúng màn hình trước đó. |
| Bấm nút `‹ Ngày trước` / `Ngày sau ›` / `Chọn ngày` trên `SCR-01` hoặc `SCR-02` | **`router.push` sang `/lich-ngay/YYYY-MM-DD`** | Trang chủ `/` chỉ dành cho Hôm nay; chuyển ngày phải đổi URL để chia sẻ đúng và Back quay lại được ngày vừa xem. |
| Bấm ô ngày **trong cùng tháng** trên `SCR-03` | **`router.replace` thêm/cập nhật `?day=DD` (`scroll: false`)** | Cập nhật `DayDetailPanel` ngay lập tức, đồng thời khi bấm sang `SCR-02` rồi bấm **Back** (hoặc **Reload**) vẫn khôi phục đúng `selectedDay` mà không làm đầy History stack. |
| Bấm ô **tháng liền kề** (trong range) trên `SCR-03` | **`router.push` tới `/lich-thang/{adjY}/{adjM}?day={adjD}`** | Người dùng chuyển sang tháng khác nên cần ghi nhận bước điều hướng để Back quay lại tháng cũ. |
| Đổi tháng bằng `‹` / `›` / `MonthPicker` trên `SCR-03` | **`router.push` tới `/lich-thang/{targetY}/{targetM}`** *(không mang `?day`)* | Theo `D-S12-02` (`Proposed`): đặt `selectedDay` về ngày `1` (hoặc ngày hôm nay nếu chọn nút `Hôm nay`), tránh kẹp sai ngày `31` khi lùi tháng. |
| Chuyển tháng trên **mini-grid của `SCR-01` (Trang chủ)** | **Local client state + `GET /api/v1/calendar/months/{Y}/{M}`** | Không thay đổi URL `/` và không làm đổi Hero "Hôm nay"; đi kèm nhãn tháng đang xem và CTA `<a href="/lich-thang/YYYY/MM">Xem lịch tháng</a>`. |
| Đổi bộ lọc danh mục trên `SCR-06` (`/ngay-le/YYYY`) | **`router.replace` cập nhật `?category=...`** *(hoặc xóa query khi chọn `Tất cả`)* | Reload hoặc Back từ `SCR-02` quay về vẫn giữ đúng danh mục đang lọc. |
| Nhập liệu trong form `SCR-05` (`/doi-ngay-am-duong`) | **Local component state** | Không nhồi dữ liệu input thô lên URL (`MASTER_DESIGN.md` §6.3); Reload làm sạch form. |

---

## 2. Đặc tả Chi tiết Từng Luồng Người Dùng (`UX-F01` – `UX-F08`)

### 2.1 `UX-F01` — Vào Trang chủ "Hôm nay" (`FR-01` | `SCR-01` | `/`)

- **Tác nhân & Mục tiêu:** Người dùng mở `/` (trực tiếp hoặc từ bookmark) muốn biết ngay hôm nay là ngày dương/âm nào theo giờ Việt Nam (`Asia/Ho_Chi_Minh`) và truy cập nhanh các chức năng lịch.
- **Luồng chính (Happy Path):**
  1. Browser gửi `GET /` (không cần cookie/login).
  2. Server dùng `ClockAdapter.getTodaySolar()` (`UTC+7`, bất kể timezone thiết bị người dùng là `UTC-8`, `UTC+0` hay `UTC+9`) và gọi duy nhất `CalendarService.getTodayView()` (`S13`, không N+1).
  3. Server trả SSR HTML hoàn chỉnh (`200 OK`, không cần JS cho nội dung lõi `TC-017`):
     - **Desktop (`>= 1024px`):** Bố cục 2 cột song song — trái là `DayHero` Hôm nay (ngày dương lớn, thứ, ngày âm kèm `"nhuận"` nếu `isLeapMonth === true`, nút `‹ Ngày trước` / `Chọn ngày` / `Ngày sau ›`, CTA `"Xem chi tiết ngày"`), phải là mini-grid tháng hiện tại (`T2`–`CN`); phía dưới là khối thông tin ngày (`FR-07` theo trạng thái `verified`/`unavailable`) và khối Ngày lễ / Sự kiện sắp tới.
     - **Mobile (`360px`–`639px`):** Xếp 1 cột theo thứ tự ưu tiên đọc: Điều khiển chọn ngày → `DayHero` Hôm nay → Tóm tắt văn hóa (nếu `verified`) → Mini-grid 7 cột → Sự kiện sắp tới → `SourceNote` & Footer.
- **Nhánh rẽ từ `SCR-01`:**
  - Bấm `‹ Ngày trước` hoặc `Ngày sau ›` hoặc chọn ngày ở `DatePicker` → `push` sang `/lich-ngay/YYYY-MM-DD` (`UX-F02`).
  - Bấm `"Xem chi tiết ngày"` → `push` sang `/lich-ngay/{todayIso}`.
  - Bấm `‹` / `›` trên mini-grid → cập nhật riêng mini-grid qua `/api/v1/calendar/months/{Y}/{M}` (cache client theo `(Y, M, rulesVersion)`), Hero Hôm nay giữ nguyên; bấm ô ngày trên mini-grid → `push` sang `/lich-ngay/YYYY-MM-DD`; bấm `"Xem lịch tháng"` → `push` sang `/lich-thang/{gridY}/{gridM}`.
- **Xử lý Qua nửa đêm `00:00:00 Asia/Ho_Chi_Minh` (`AC-01.3`, `TC-021`):**
  - Nếu người dùng mở lại tab (`visibilitychange` / `focus`), tải lại (`F5`), hoặc hết hạn timer `nextVnMidnightUtcMs + 1500ms + jitter`, client gọi `GET /api/v1/calendar/today` (`cache: no-store`) để cập nhật sang ngày mới của Việt Nam mà không cần reload cả trang.
  - Nếu `/api/v1/calendar/today` lỗi mạng/5xx khi tự động rollover: giữ nguyên nội dung đã render kèm `StatusBanner` nhẹ cảnh báo dữ liệu có thể chưa cập nhật qua nửa đêm + nút `Thử lại`.

```mermaid
sequenceDiagram
  actor U as Người dùng (Bất kỳ TZ)
  participant B as Browser (SCR-01 /)
  participant S as Next.js SSR + CalendarService
  U->>B: Mở /
  B->>S: GET / (ClockAdapter -> Asia/Ho_Chi_Minh)
  S-->>B: SSR HTML TodayViewDto + nextVnMidnightUtcMs
  Note over U,B: Thấy ngay Dương/Âm lịch, Thứ, Lễ, Mini-grid
  alt Chuyển ngày trước/sau hoặc Chọn ngày
    U->>B: Bấm Ngày trước / Ngày sau / Chọn ngày
    B->>S: Navigate -> /lich-ngay/YYYY-MM-DD (UX-F02)
  else Chuyển tháng trên mini-grid
    U->>B: Bấm ‹ / › ở mini-grid
    B->>S: GET /api/v1/calendar/months/{Y}/{M}
    S-->>B: Cập nhật mini-grid (Hero Hôm nay giữ nguyên)
  else Đồng hồ VN qua 00:00:00
    B->>S: GET /api/v1/calendar/today (no-store)
    S-->>B: TodayViewDto ngày mới
  end
```

---

### 2.2 `UX-F02` — Tra cứu Chi tiết Lịch ngày (`FR-02`, `FR-07` | `SCR-02` | `/lich-ngay/YYYY-MM-DD`)

- **Tác nhân & Mục tiêu:** Người dùng đi từ Google search, link bạn bè gửi, hoặc bấm vào một ngày từ `SCR-01`/`SCR-03`/`SCR-05`/`SCR-06` để xem đầy đủ thông tin ngày dương, ngày âm, lễ và thông tin văn hóa tham khảo.
- **Luồng chính:**
  1. Truy cập `/lich-ngay/YYYY-MM-DD` → `WebRouteParser` kiểm tra cú pháp 10 ký tự và lịch Gregorian hợp lệ → `CalendarService.getDayView(date)`.
  2. Render SSR `200 OK` (`canonical: /lich-ngay/YYYY-MM-DD`):
     - Breadcrumb (`Trang chủ > Lịch năm YYYY > Tháng M > Ngày DD/MM/YYYY`).
     - Thanh `DateNavigator`: `[‹ Ngày trước]` · `[Chọn ngày]` · `[Hôm nay]` · `[Ngày sau ›]`.
     - `DayHero`: Ngày dương lớn + thứ, ngày âm đầy đủ (nếu `isLeapMonth === true` hiển thị rõ `"Tháng X nhuận"`), badge ngày lễ (nếu có) hoặc câu trung lập *"Không có ngày lễ trong danh sách đã công bố."*, nút `[Sao chép liên kết]`.
     - Khối chi tiết `FR-07` (`DATA-CULT`) & `SourceNote` (chi tiết phân nhánh bên dưới).
     - Liên kết liên quan: `[Xem lịch tháng YYYY/MM]` (`/lich-thang/YYYY/MM?day=DD`) và link sang `/ngay-le/YYYY` nếu trong ngày có sự kiện.
- **Tương tác & Trạng thái Đặc biệt:**
  - **Nút biên phạm vi (`AC-02.2`):** Khi `date === "{minSolarYear}-01-01"` → nút `Ngày trước` mang trạng thái `disabled` (không trỏ href sang năm ngoài range); tương tự nút `Ngày sau` bị `disabled` tại `"{maxSolarYear}-12-31"`.
  - **Sao chép liên kết (`MASTER_DESIGN.md` §13):** Bấm `[Sao chép liên kết]` copy `https://<SITE_URL>/lich-ngay/YYYY-MM-DD`. Chỉ hiện `"Đã sao chép."` khi `navigator.clipboard.writeText` resolve thành công; nếu bị chặn quyền/lỗi → hiện `"Không thể sao chép tự động. Bạn có thể sao chép liên kết."` kèm input/text chọn sẵn URL để user copy thủ công.
  - **Trạng thái `FR-07` (`AC-02.4`, `AC-07.2`):** Kiểm tra độc lập từng thành phần `canChi`, `solarTerm`, `auspiciousHours`:
    - Nếu `status === "verified"`: render kèm `sourceIds` và disclaimer bắt buộc (*"Thông tin ngày tốt, giờ tốt dựa trên quan niệm văn hóa dân gian, chỉ mang tính tham khảo."*).
    - Nếu `status === "unavailable"`: ẩn riêng khối chưa xác minh hoặc hiển thị trạng thái trung lập *"Thông tin này đang được xác minh."* kèm link tới `/gioi-thieu#van-hoa`. Dữ liệu lõi dương/âm/thứ/lễ vẫn hiển thị bình thường.
  - **Cố định qua nửa đêm (`AC-02.5`):** Reload `/lich-ngay/YYYY-MM-DD` luôn giữ nguyên `YYYY-MM-DD` trên URL, **không** nhảy sang ngày hôm nay khi bước qua `00:00 VN` (chỉ cập nhật nhãn `"Hôm nay"` nếu ngày đó hết là hôm nay hoặc trở thành hôm nay).

---

### 2.3 `UX-F03` — Luồng Hôm nay → Lịch tháng → Lịch ngày (`FR-03` | `SCR-03` | `/lich-thang/YYYY/MM`)

- **Tác nhân & Mục tiêu:** Người dùng từ trang chủ hoặc header mở Lịch tháng để quét cả tháng 7 cột (Thứ Hai → Chủ nhật), chọn ngày trên lưới xem trước ở `DayDetailPanel`, sau đó đi sâu vào chi tiết ngày nếu cần.
- **Luồng chính:**
  1. Từ `SCR-01` bấm `"Xem lịch tháng"` hoặc Header `"Lịch tháng"` → mở `/lich-thang/YYYY/MM` (hoặc `/lich-thang` `307` về tháng VN hiện tại; `/lich-thang/2026/2` `308` về `/lich-thang/2026/02`).
  2. Server render SSR 1 lần qua `CalendarService.getMonthView(year, month, selectedDay)` (`200 OK`):
     - Lưới `MonthGrid` cố định **7 cột (`T2`–`CN`)**, đủ `4–6` hàng tuần (không thừa, không thiếu ngày).
     - Mỗi ô hiển thị số dương (chính), số âm (phụ); ngày `1` âm ghi kèm tên tháng + chỉ báo nhuận nếu `isLeapMonth === true`; dấu hiệu lễ không chỉ dựa vào màu sắc (kèm dot/icon/nhãn đọc được và chú giải).
     - Phân biệt độc lập trạng thái `Hôm nay` (vòng viền + nhãn) và `Đang chọn` (nền highlight + `aria-selected`/`aria-current`), có thể đồng thời trên cùng 1 ô hoặc khác ô (`AC-03.3`).
     - Mặc định `selectedDay` khi không có `?day`: nếu là tháng hiện tại VN → `todaySolar.day`; nếu tháng khác → `1`.
  3. **Chọn ô ngày trong cùng tháng:**
     - Cập nhật URL bằng `router.replace("/lich-thang/YYYY/MM?day=DD", { scroll: false })`.
     - Lấy thông tin `DayDetailPanel` (hiển thị bên phải lưới trên desktop `>= 1024px`, ngay dưới lưới trên mobile/tablet `< 1024px` mà **không** giật focus hay scroll ép bất ngờ). Dữ liệu panel lấy từ cache client `(date, rulesVersion)` hoặc gọi đúng 1 request `GET /api/v1/calendar/days/YYYY-MM-DD`.
  4. **Mở chi tiết ngày:** Bấm CTA `"Xem chi tiết ngày"` trong `DayDetailPanel` → `push` sang `/lich-ngay/YYYY-MM-DD` (`UX-F02`). Khi user bấm **Back**, trình duyệt quay lại `/lich-thang/YYYY/MM?day=DD` và khôi phục đúng ô đang chọn (`TC-013`).
- **Tương tác Ô liền kề, Đổi tháng & Lỗi Query:**
  - Bấm ô thuộc tháng trước/sau **trong range**: `push` sang `/lich-thang/{adjY}/{adjM}?day={adjD}` (`AC-03.2`).
  - Ô thuộc tháng trước/sau **ngoài `[minSolarYear, maxSolarYear]`** (vd: cuối tháng `12/{minSolarYear-1}` hoặc đầu tháng `01/{maxSolarYear+1}`): render `disabled`, **không** gắn `<a href>` và không bấm được.
  - Bấm `‹` / `›` hoặc chọn trong `MonthPicker`: `push` tới `/lich-thang/{targetY}/{targetM}` (reset `selectedDay = 1` theo `D-S12-02` `Proposed`, chờ xác nhận cuối ở `U06`).
  - Query `?day=31` (ở tháng 30 ngày) hoặc `?day=abc`: vẫn trả `200 OK`, dùng `selectedDay` mặc định + hiển thị `StatusBanner` giải thích (*"Ngày trên liên kết không tồn tại trong tháng này; đang hiển thị ngày mặc định."*), **không** âm thầm sửa URL/ngày không báo trước.

---

### 2.4 `UX-F04` — Luồng Lịch năm → Lịch tháng → Lịch ngày (`FR-04` | `SCR-04` | `/lich-nam/YYYY`)

- **Tác nhân & Mục tiêu:** Người dùng xem tổng quan 12 tháng của một năm để nắm nhịp tháng, ngày lễ chính và nhảy nhanh vào tháng cần tra cứu.
- **Luồng chính:**
  1. Từ Header `"Lịch năm"` hoặc Breadcrumb trên `SCR-03` → mở `/lich-nam/YYYY` (`/lich-nam` → `307` năm VN hiện tại).
  2. Server gọi `CalendarService.getYearView(year)` (1 aggregate call duy nhất, **không** lặp `getDayInfo` 365 lần).
  3. Hiển thị đủ **12 mini-months** (`Tháng 1`..`Tháng 12`) theo thứ tự:
     - Desktop: 3–4 cột; Tablet: 2 cột; Mobile `360px`–`639px`: 1 cột (hoặc 2 cột nếu `U07` chứng minh đạt touch target & readability, không tràn ngang).
     - Năm nhuận dương lịch (vd: `2024`, `2000`) hiển thị đủ `29/02`; năm thường (vd: `2026`, `1900`, `2100`) dừng ở `28/02` (`AC-04.1`).
     - Mini-grid hiển thị số dương + marker hôm nay (nếu đúng năm VN hiện tại) + marker ngày lễ; **không** nhồi số âm vào từng ô quá nhỏ.
  4. **Chuyển hướng:**
     - Bấm tiêu đề `"Tháng M"` của bất kỳ mini-month nào → `push` sang `/lich-thang/YYYY/MM` (`UX-F03`).
     - Bấm `‹ Năm trước` / `Năm sau ›` / `YearPicker` / `Năm nay` → `push` sang `/lich-nam/{targetYear}` (disable ở biên `minSolarYear` / `maxSolarYear`).
     - Bấm `"Xem chi tiết ngày lễ năm YYYY"` → `push` sang `/ngay-le/YYYY` (`UX-F07`).
- **Kiểm soát Keyboard (`AC-04.3`):** Mỗi mini-month chỉ có **1 điểm dừng Tab chính** tại link tiêu đề `"Tháng M"` (tránh 365+ button/link rác làm nghẽn người dùng bàn phím & screen reader).

---

### 2.5 `UX-F05` — Đổi ngày Dương → Âm (`FR-05` | `SCR-05` | `/doi-ngay-am-duong`)

- **Tác nhân & Mục tiêu:** Người dùng nhập một ngày dương lịch bất kỳ để tìm ngày âm tương ứng và mở trang chi tiết ngày đó.
- **Luồng chính:**
  1. Mở `/doi-ngay-am-duong` (từ Header, Mobile Drawer, Footer, hoặc CTA recovery trên `SCR-07`).
  2. Tab mặc định đang ở **`Dương → Âm`**; form có 3 trường gắn `<label>` rõ ràng: `Ngày`, `Tháng`, `Năm` (cùng phạm vi năm hợp lệ đọc từ `CalendarMetaDto` trên SSR shell).
  3. Người dùng nhập hoặc chọn ngày/tháng/năm dương → nhấn **`Đổi ngày`** (hoặc `Enter`).
  4. Client gọi `GET /api/v1/calendar/convert/solar-to-lunar?date=YYYY-MM-DD` (không tự tính nhẩm bằng JS tại trình duyệt).
  5. Khi nhận HTTP `200`: hiển thị khối kết quả (`aria-live="polite"`): ngày dương đã đổi, thứ, **ngày/tháng/năm âm + trạng thái tháng thường / tháng nhuận** rõ ràng, nút **`Xem lịch ngày`** (`/lich-ngay/YYYY-MM-DD`) và nút **`Sao chép`**.
- **Quy tắc Chống Hiểu Nhầm & Lỗi (`AC-05.3`, `AC-05.4`):**
  - Nhập `31/02/YYYY` hoặc `29/02` ở năm không nhuận → API trả `422 INVALID_DATE`; UI giữ nguyên input user vừa nhập, hiện thông báo lỗi ngay tại trường `Ngày` (`aria-invalid="true"`, `aria-describedby`), và chuyển focus vào trường lỗi đầu tiên khi submit. **Tuyệt đối không tự đổi `31/02` thành `03/03`.**
  - **Xóa / đánh dấu kết quả cũ (`Stale Result`):** Ngay khi người dùng sửa bất kỳ trường `Ngày`/`Tháng`/`Năm` nào hoặc bấm nút `Đặt lại` hoặc chuyển tab chiều chuyển đổi, kết quả cũ lập tức bị **xóa** (hoặc chuyển sang trạng thái ẩn/vô hiệu rõ ràng) để không bao giờ gây nhầm kết quả cũ thuộc ngày vừa sửa.

---

### 2.6 `UX-F06` — Đổi ngày Âm → Dương (Có Tháng Nhuận) (`FR-05` | `SCR-05` | `/doi-ngay-am-duong`)

```mermaid
flowchart TD
  TAB["Chọn tab: Âm -> Dương"] --> YEAR["Nhập/chọn Năm âm (YYYY)"]
  YEAR --> FETCH["GET /api/v1/calendar/lunar-months/{year}\n(Cache client theo year + rulesVersion)"]
  FETCH --> OPT["Cập nhật danh sách tháng âm thực tế của năm:\nTháng 1..12 + 'Tháng X nhuận' (nếu có, isLeapMonth=true)"]
  OPT --> INPUT["Chọn Ngày âm (1..30), Tháng âm, Loại tháng (Thường/Nhuận)"]
  INPUT -->|"Đổi năm âm khi đang chọn Tháng Nhuận"| CHECK{"Năm mới còn tháng nhuận này?"}
  CHECK -->|"Không còn"| RESET_LEAP["Xóa/báo lỗi lựa chọn tháng nhuận cũ\n(KHÔNG âm thầm ép sang tháng thường)"]
  CHECK -->|"Còn hoặc là tháng thường"| SUBMIT["Bấm 'Đổi ngày' (Enter)"]
  SUBMIT --> API["GET /api/v1/calendar/convert/lunar-to-solar?year=...&month=...&day=...&isLeapMonth=0|1"]
  API -->|"422 INVALID_LUNAR_DAY (vd: ngày 30 ở tháng thiếu)"| ERR_DAY["Hiện lỗi tại trường Ngày + focus vào trường Ngày"]
  API -->|"422 INVALID_LEAP_MONTH / OUT_OF_SUPPORTED_RANGE"| ERR_FIELD["Hiện lỗi tại trường Tháng/Năm + giữ input + focus"]
  API -->|"200 OK"| RES["Hiện Ngày dương + Thứ + CTA 'Xem lịch ngày' + 'Sao chép'"]
  RES -->|"Bấm 'Xem lịch ngày'"| F02["Điều hướng /lich-ngay/YYYY-MM-DD (UX-F02)"]
```

- **Điểm kiểm soát bắt buộc (`AC-05.2`, `ADR-API-001`):**
  1. Không bao giờ dùng `month = 13`. Tháng nhuận luôn biểu diễn qua tùy chọn riêng gắn với `isLeapMonth = 0 | 1` (ví dụ: `"Tháng 6"` vs `"Tháng 6 nhuận"`).
  2. Nếu người dùng chọn `Tháng X nhuận` ở năm `A`, sau đó sửa năm sang năm `B` không có `Tháng X nhuận`: xóa/báo lỗi lựa chọn cũ tại trường `Tháng / Loại tháng`, bắt buộc người dùng xác nhận lại thay vì tự đổi ngầm sang tháng thường.
  3. Ngày `30` âm trong tháng âm chỉ có `29` ngày trả `422 INVALID_LUNAR_DAY` ngay tại trường `Ngày`.
  4. Ngày âm nằm ở năm biên mà ngày dương quy đổi vượt ra ngoài `[minSolarYear, maxSolarYear]` trả `422 OUT_OF_SUPPORTED_RANGE` kèm hướng dẫn phạm vi hỗ trợ.

---

### 2.7 `UX-F07` — Luồng Ngày lễ & Sự kiện → Lịch ngày (`FR-06` | `SCR-06` | `/ngay-le`, `/ngay-le/YYYY`)

- **Tác nhân & Mục tiêu:** Người dùng tra cứu danh sách ngày lễ chính thức, ngày kỷ niệm và ngày truyền thống theo từng năm dương lịch, lọc theo nhóm và nhảy tới ngày cụ thể.
- **Luồng chính:**
  1. Mở `/ngay-le` (SSR `200 OK` năm hiện tại VN, `canonical` trỏ về `/ngay-le/{currentVnYear}` theo `D-S12-03`) hoặc `/ngay-le/YYYY`.
  2. Server gọi `CalendarService.getHolidaysByYear(year)` (`HolidayOccurrence[]` đã sort ổn định theo ngày dương, gồm cả `monthly-observance` Mùng 1/Rằm và `HolidayOverride` đã publish; mọi ngày âm được quy đổi qua cùng Calendar Engine).
  3. Giao diện hiển thị:
     - Bộ chọn năm (`‹` · `YearPicker` · `›`) → `push` sang `/ngay-le/{YYYY}`.
     - Thanh lọc danh mục (`Tất cả` · `Ngày lễ` · `Kỷ niệm` · `Truyền thống`) → `router.replace` cập nhật `?category=public-holiday|commemoration|tradition`.
     - Danh sách nhóm theo tháng dương lịch: mỗi mục hiển thị ngày dương, ngày âm tương ứng, tên sự kiện, nhãn phân loại rõ ràng (`public-holiday` vs `commemoration` vs `tradition`), nhãn ghi chú `annotate-swap` (`isOfficialDayOff: false`, `appliesTo`) nếu là ngày làm việc bù theo công văn (`D-S05-04`), và liên kết mở chi tiết ngày.
     - Khối nguồn & ghi chú minh bạch ở cuối danh sách: tách biệt rõ **ngày kỷ niệm/truyền thống không đồng nghĩa ngày nghỉ hưởng lương**, và **không hiển thị số ngày nghỉ bù suy đoán** nếu năm đó chưa có `HolidayOverride` chính thức.
  4. Bấm vào một sự kiện → `push` sang `/lich-ngay/YYYY-MM-DD` (`UX-F02`).
- **Trạng thái rỗng & Query sai:**
  - Bộ lọc không có mục nào (hoặc dữ liệu nhóm trống): hiển thị `EmptyState` (*"Không có sự kiện thuộc nhóm này trong năm {YYYY}."*) kèm nút **`Xóa bộ lọc`** đưa về URL sạch `/ngay-le/YYYY`.
  - Query `?category=xyz` không hợp lệ: fallback về `Tất cả` + `StatusBanner` nhẹ giải thích bộ lọc không hợp lệ đã được đặt lại.

---

### 2.8 `UX-F08` — Luồng Lỗi & Phục hồi (`Error → Recovery` | `SCR-07` & Inline States)

Mọi tình huống lỗi đều phải giữ nguyên thông tin bối cảnh cho người dùng sửa/hiểu, **không** lộ stack trace/SQL/lỗi kỹ thuật, và luôn có ít nhất 1 đường thoát hợp lệ (`AC 1`):

| Mã lỗi / Tình huống | Nơi xảy ra | HTTP / UI Behavior | Thông điệp hướng dẫn người dùng | Nút / Đường phục hồi (`Recovery Actions`) |
|---|---|---|---|---|
| **1. URL sai định dạng hoặc ngày không tồn tại** (`/lich-ngay/2026-02-31`, `/lich-ngay/1900-02-29`, `/lich-ngay/2026-2-5`, `/lich-thang/2026/13`, `/abc`) | SSR Route (`SCR-02`, `SCR-03`, `SCR-04`, `SCR-06`, Unknown) | **HTTP `404`** + `SCR-07` tại chính URL lỗi (`noindex, nofollow`), **cấm** redirect sang `2026-03-03` hay `/` | Giải thích ngắn gọn tiếng Việt: ngày hoặc đường dẫn không hợp lệ trên lịch Gregorian (vd: tháng 2 không có ngày 31). | 1. **`Về Hôm nay`** (`/`)<br>2. **`Lịch tháng hiện tại`** (`/lich-thang/{vnY}/{vnM}`)<br>3. **`Đổi ngày âm dương`** (`/doi-ngay-am-duong`)<br>4. Browser `Back` |
| **2. Ngày/Tháng/Năm ngoài phạm vi hỗ trợ** (`/lich-ngay/1850-05-01`, `/lich-nam/2200`) | SSR Route (`D-S12-01`) | **HTTP `404`** + `SCR-07 Out-of-Range` (`noindex, nofollow`) | Nêu rõ phạm vi năm thực tế đang hỗ trợ (`[minSolarYear..maxSolarYear]`) lấy từ `CalendarMetaDto`. | 1. **`Date / Year Picker` giới hạn trong phạm vi hỗ trợ** để nhảy ngay tới năm hợp lệ<br>2. **`Về Hôm nay`** (`/`)<br>3. **`Đổi ngày âm dương`** |
| **3. Query params phụ không hợp lệ** (`?day=31` tháng 4, `?day=abc`, `?category=unknown`) | `SCR-03`, `SCR-06` | **HTTP `200 OK`** + fallback giá trị mặc định | `StatusBanner` không chặn ở đầu trang giải thích tham số liên kết không hợp lệ nên đang hiển thị mặc định. | Tự động hiển thị dữ liệu hợp lệ; nút **`Đóng thông báo`** hoặc chọn lại ngày/bộ lọc đúng. |
| **4. Lỗi Validation Form / API** (`422` `INVALID_DATE`, `INVALID_LUNAR_DAY`, `INVALID_LEAP_MONTH`, `OUT_OF_SUPPORTED_RANGE`) | `SCR-05` (`/doi-ngay-am-duong`) | **HTTP `422` JSON**; URL giữ nguyên `/doi-ngay-am-duong` | Thông báo tiếng Việt gắn cạnh trường (`fields`), giữ nguyên input user, xóa kết quả cũ. | Tự động **focus vào trường lỗi đầu tiên** để sửa nhanh, hoặc bấm **`Đặt lại`**. |
| **5. Quá giới hạn tần suất (`429 RATE_LIMITED`)** | Client islands (`SCR-01`, `SCR-03`, `SCR-05`) hoặc Edge SSR | **HTTP `429`** + `Retry-After` | *"Bạn đã thao tác quá nhanh. Vui lòng chờ giây lát rồi thử lại."* | Nút **`Thử lại`** (có thể khóa tạm theo `Retry-After` ngắn) hoặc chuyển sang các link SSR khác. |
| **6. Outage DB / Snapshot / Engine (`503 DATA_UNAVAILABLE`, `500 INTERNAL_ERROR`) hoặc Timeout mạng client** | Bất kỳ SSR page hoặc API call | **HTTP `503`/`500`** (`Cache-Control: no-store`, `noindex`); **tuyệt đối không hiện ngày âm giả** | *"Chưa thể tải dữ liệu lịch. Vui lòng thử lại."* (kèm mã tham chiếu ngắn nếu có `requestId`, không có stack trace). | 1. **`Thử lại`** (gọi lại request / reload route)<br>2. **`Về Hôm nay`** (`/`) hoặc **`Giới thiệu nguồn dữ liệu`** (`/gioi-thieu`). |
| **7. Thiếu dữ liệu văn hóa `FR-07` (`CulturalInfo.status === "unavailable"`)** | `SCR-01`, `SCR-02` | **HTTP `200 OK`**; dữ liệu lõi (`DATA-CORE`) giữ nguyên | Ẩn riêng mục thiếu xác minh hoặc hiện *"Thông tin này đang được xác minh."* | Liên kết tới **`/gioi-thieu#van-hoa`** để xem giải thích minh bạch về quy tắc kiểm chứng. |

---

## 3. Quy tắc Điều hướng Bàn phím, Focus & Accessibility Toàn cục (`NFR-06`, `NFR-07`)

1. **Thứ tự Tab tự nhiên & Skip Link (`SCR-00`):**
   - Phần tử focus đầu tiên trên mọi trang là liên kết ẩn **`Bỏ qua đến nội dung chính`** (`<a href="#main-content">`), hiện rõ khi focus bằng `Tab`.
   - Thứ tự: `Skip link` → `Logo (/)` → `5 mục Nav chính` (hoặc `Nút Menu` trên mobile) → `Breadcrumb` → `Page Controls (DateNavigator / Filter)` → `Nội dung chính (#main-content)` → `Footer`.
2. **Focus Visibility & Touch Target:**
   - Mọi phần tử tương tác (`<a>`, `<button>`, `<input>`, `<select>`) phải dùng thẻ HTML ngữ nghĩa (cấm `div` click-only), có vòng focus rõ (`>= 2px`, độ tương phản chuẩn ở `U02`) và vùng chạm mục tiêu tối thiểu `44×44 CSS px` (ở lưới tháng `360px`, điều chỉnh padding/kích thước ô tối ưu tại `U06`/`U11` để không tràn ngang).
3. **Focus Management Khi Chuyển Trạng thái:**
   - **Mở Mobile Drawer:** chuyển focus vào drawer + focus trap + `Escape` đóng và trả focus về nút `☰ Menu`.
   - **Chọn ô ngày trên `SCR-03`:** giữ focus tại ô vừa chọn (không kéo focus xuống `DayDetailPanel` làm mất vị trí bàn phím); thông tin panel cập nhật và announce nhẹ nếu cần.
   - **Submit lỗi trên `SCR-05`:** chuyển focus tới trường nhập đầu tiên bị lỗi (`aria-invalid="true"`).
   - **Submit thành công trên `SCR-05`:** giữ focus ở nút submit hoặc vùng kết quả có `aria-live="polite"` để screen reader đọc kết quả mà không bị nhảy loạn.
4. **Kiểm soát Tab Stop trên Lưới lớn (`SCR-04`):**
   - Lịch năm `SCR-04` không đặt 365 button trong thứ tự `Tab`; mỗi tháng chỉ dùng link tiêu đề `"Tháng M"` để vào `SCR-03`.

---

## 4. Ma trận Truy vết `UX-F01`–`UX-F08` (`AC 1`, `AC 2`)

| UX Flow | FR / NFR liên kết | Màn hình tham gia | Test Case đích (`traceability.md`) | Task UI tiếp theo hoàn thiện chi tiết |
|---|---|---|---|---|
| `UX-F01` | `FR-01`, `FR-07`, `FR-12`, `NFR-01`..`07` | `SCR-00`, `SCR-01` | `TC-001`, `TC-004`, `TC-017`, `TC-021` | `U03`, `U04`, `U11`, `U12` |
| `UX-F02` | `FR-02`, `FR-07`, `FR-12`, `NFR-03`, `06`, `13` | `SCR-00`, `SCR-02` | `TC-002`, `TC-004`, `TC-012`, `TC-013`, `TC-017` | `U03`, `U05`, `U11`, `U12` |
| `UX-F03` | `FR-03`, `FR-12`, `NFR-06`, `07`, `13` | `SCR-00`, `SCR-03`, `SCR-02` | `TC-005`, `TC-006`, `TC-013`, `TC-014`, `TC-015`, `TC-018` | `U03`, `U06`, `U11`, `U12` |
| `UX-F04` | `FR-04`, `FR-12`, `NFR-02`, `06`, `07` | `SCR-00`, `SCR-04`, `SCR-03`, `SCR-06` | `TC-007`, `TC-013`, `TC-014`, `TC-015`, `TC-016` | `U03`, `U07`, `U11`, `U12` |
| `UX-F05` | `FR-05`, `FR-12`, `NFR-01`, `06`, `07`, `13` | `SCR-00`, `SCR-05`, `SCR-02` | `TC-008`, `TC-010`, `TC-014`, `TC-015`, `TC-016` | `U03`, `U08`, `U11`, `U12` |
| `UX-F06` | `FR-05`, `FR-12`, `NFR-01`, `06`, `07`, `13` | `SCR-00`, `SCR-05`, `SCR-02` | `TC-009`, `TC-010`, `TC-014`, `TC-015`, `TC-016` | `U03`, `U08`, `U11`, `U12` |
| `UX-F07` | `FR-06`, `FR-12`, `NFR-03`, `06`, `07`, `13` | `SCR-00`, `SCR-06`, `SCR-02`, `SCR-07` | `TC-011`, `TC-013`, `TC-017`, `TC-019` | `U03`, `U09`, `U11`, `U12` |
| `UX-F08` | `FR-01`–`07`, `NFR-06`, `07`, `10`, `11` | `SCR-00`, `SCR-07`, `SCR-02`–`SCR-06` | `TC-003`, `TC-010`, `TC-012`, `TC-019`, `TC-020` | `U03`, `U10`, `U11`, `U12` |
