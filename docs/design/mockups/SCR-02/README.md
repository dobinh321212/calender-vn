# Mockup Tham chiếu `SCR-02` — Lịch ngày chi tiết (`/lich-ngay/YYYY-MM-DD`)

- **Task ID:** `U05` — Thiết kế `SCR-02` Lịch ngày
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`Approved Reference`** *(Chủ dự án đã phê duyệt định hướng giao diện qua 2 ảnh mockup đính kèm tại `TASK/U05` §6 ngày `2026-12-18`; đặc tả chuẩn hóa chi tiết xem tại [SCR-02-day.md](../../screens/SCR-02-day.md))*

> **Cảnh báo Ranh giới Dữ liệu (`ADR-008`, `ADR-016`, `TASK/U05` §3–§6):**
> Hai ảnh JPEG trong thư mục này là **tư liệu tham chiếu thiết kế UI/UX (mock data mang tính `Minh họa`)**. Tuyệt đối **không** sao chép hay hardcode các ngày/sự kiện hiển thị trong ảnh (`25/12/2026`, `Giáng sinh · Sự kiện`, `"Âm lịch – Ngày ... tháng ..."`) vào production code (`apps/web/`) hoặc coi là fixture lịch đã xác minh.

---

## 1. Danh mục Ảnh Mockup Trong Thư mục

| Asset ID | Tên file | Kích thước / Dung lượng | SHA-256 Checksum | Mục đích |
|---|---|---|---|---|
| **`AST-U05-01`** | [scr-02-day-desktop.jpg](./scr-02-day-desktop.jpg) | `719 × 778 px` · `100,644 bytes` | `5be21da689a9fc94c57a0c4cd7429080c9bc34441de1fe611a7c5ce162108064` | Tham chiếu bố cục 2 cột Desktop (`1440px` ref): `DateNavigator` trên đỉnh, `DayHero` (`detail`) bên trái, `InfoCard` (`Thông tin ngày`) bên phải, `HourTable` 13 khung giờ bên dưới, Header & Footer `SCR-00`. |
| **`AST-U05-02`** | [scr-02-day-mobile.jpg](./scr-02-day-mobile.jpg) | `513 × 761 px` · `63,399 bytes` | `89ee09f05c110991e4feec9e8a38882cbad512297af4d6f64cfd1368bd36cdc6` | Tham chiếu bố cục 1 cột Mobile Web (`390px` ref): `DateNavigator`, `DayHero` (`detail`), `InfoCard` (`Thông tin ngày`), bảng 13 khung giờ `00:00–01:00` .. `23:00–24:00` và banner disclaimer văn hóa dân gian. |

---

## 2. Đối chiếu Điểm Giữ Nguyên vs Điểm Bắt buộc Hiệu chỉnh Theo Phê duyệt Chủ Dự án (`TASK/U05` §6)

| Hạng mục | Thực tế trên Ảnh Mockup AI | Quy chuẩn Bắt buộc trong [SCR-02-day.md](../../screens/SCR-02-day.md) |
|---|---|---|
| **Bố cục & Palette** | Desktop 2 cột (Hero + Thông tin ngày, bảng 12 giờ kéo ngang bên dưới), Mobile 1 cột; nền `#F8F5EF`, card `#FFFFFF`, đỏ son `#A52B33`, vàng đồng `#A77C3A`, font `Be Vietnam Pro`. | **Giữ nguyên** theo Design System `U02` và App Shell `U03`. |
| **Active State trên Header Desktop** | Trong `scr-02-day-desktop.jpg`, mục **`Hôm nay`** ở Header bị gạch chân đỏ như đang active. | **Khắc phục lỗi mockup AI (`TASK/U05` §6.7):** Trên `SCR-02` (`/lich-ngay/YYYY-MM-DD`), `activeNav = "none"` — **không** đánh dấu active (`aria-current="page"`) cho mục `Hôm nay` khi đang xem trang Lịch ngày cố định. |
| **Breadcrumb** | Cả 2 ảnh hiển thị ngắn `Trang chủ / Lịch ngày`. | **Chuẩn hóa 4 cấp đồng bộ JSON-LD:** `Trang chủ` (`/`) › `Lịch năm {YYYY}` (`/lich-nam/{YYYY}`) › `Tháng {M}` (`/lich-thang/{YYYY}/{MM}?day={DD}`) › `Ngày {DD}/{MM}/{YYYY}` (`aria-current="page"`). |
| **CTA Điều hướng trên `DayHero`** | Mockup có nút `[Sao chép liên kết]`, chưa có nút sang lịch tháng. | **Bổ sung CTA `[Xem lịch tháng →]`** (`/lich-thang/{YYYY}/{MM}?day={DD}`) cạnh `[Sao chép liên kết]`; thêm fallback copy thủ công khi Clipboard API bị chặn. |
| **Ngày âm, Tháng nhuận & Ngày lễ** | Ảnh ghi `"Minh họa"`, `"25/12/2026"`, `"Giáng sinh · Sự kiện"`, `"Âm lịch – Ngày ... tháng ..."`. | Đọc 100% từ `DayViewDto` (`DATA-CORE` + `DATA-REF`): hiển thị ngày âm đầy đủ + `Badge` `Tháng nhuận` khi `isLeapMonth === true` (cấm `month = 13`); phân biệt `public-holiday`/`isOfficialDayOff`/`commemoration`/`tradition`/`monthly-observance`/`annotate-swap`; không lễ hiển thị câu trung lập. |
| **Can Chi, Tiết khí & 12 Giờ (`H1` 13 segments)** | Ảnh minh họa Can Chi/Tiết khí `"Chưa xác minh"` và bảng 13 hàng (`00:00–01:00` Tý .. `23:00–24:00` Tý) đều `"Chưa xác minh"`, mobile có chú thích `— = Chưa xác minh`. | Tuân thủ `ADR-016` + `H1`: không phân loại tốt/xấu khi chưa xác minh (render thẻ trạng thái `unavailable` sạch hoặc giữ nhãn chữ `"Chưa xác minh"` đạt `>= 4.5:1`); khi `verified`, render đủ 13 segments với **nhãn chữ** (`Giờ Hoàng đạo` vs `Giờ Hắc đạo`), không dùng màu đơn lẻ, kèm `sourceIds` và disclaimer. |
| **Họa tiết góc `AST-MOTIF-01`** | Xuất hiện ở `DayHero` cả Desktop & Mobile. | Chỉ bật tiết chế (`opacity <= 0.15`, `aria-hidden="true"`) trên Desktop (`>= 1024px`); **ẩn trên `< 768px`** (`360px`/`390px`) để tránh rối chữ. |
| **Footer trên Mobile** | `scr-02-day-mobile.jpg` thiếu `BrandLogo`, thiếu disclaimer và thiếu `rulesVersion`/`verifiedSolarRange`. | **Kế thừa đầy đủ Footer `U03`** trên cả Desktop & Mobile (`BrandLogo` + 4 link thật + disclaimer + `rulesVersion` + phạm vi năm). |
