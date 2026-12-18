# Mockup Tham chiếu `SCR-01` — Trang chủ "Hôm nay" (`/`)

- **Task ID:** `U04` — Thiết kế `SCR-01` Trang chủ Hôm nay
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`Approved Reference`** *(Chủ dự án đã phê duyệt định hướng giao diện qua 2 ảnh mockup đính kèm tại `TASK/U04` §6 ngày `2026-12-18`; đặc tả chuẩn hóa chi tiết xem tại [SCR-01-home.md](../../screens/SCR-01-home.md))*

> **Cảnh báo Ranh giới Dữ liệu (`ADR-008`, `ADR-016`, `TASK/U04` §3–§6):**
> Hai ảnh JPEG trong thư mục này là **tư liệu tham chiếu thiết kế UI/UX (mock data mang tính `Minh họa`)**. Tuyệt đối **không** sao chép hay hardcode các ngày/sự kiện hiển thị trong ảnh (`18/12/2026`, `25/12 Giáng sinh`, `01/01 Tết Dương lịch`) vào production code (`apps/web/`) hoặc coi là fixture lịch đã xác minh.

---

## 1. Danh mục Ảnh Mockup Trong Thư mục

| Asset ID | Tên file | Kích thước / Dung lượng | SHA-256 Checksum | Mục đích |
|---|---|---|---|---|
| **`AST-U04-01`** | [scr-01-home-desktop.jpg](./scr-01-home-desktop.jpg) | `1082 × 769 px` · `119,456 bytes` | `a836ff4d6037ffa0c058d67722eb0e68ef24a1ba1d32f6df699cef3105686932` | Tham chiếu bố cục 2 cột Desktop (`1440px` ref): `DayHero` + `DateNavigator` bên trái, `CompactMonthGrid` + `UpcomingHolidays` bên phải, Header & Footer `SCR-00`. |
| **`AST-U04-02`** | [scr-01-home-mobile.jpg](./scr-01-home-mobile.jpg) | `538 × 779 px` · `64,053 bytes` | `471df49a7317b5e3caaad151a618fd4eefa41e666db80c0edec009b04296894e` | Tham chiếu bố cục 1 cột Mobile Web (`390px` ref): `DayHero` above-the-fold, lưới 7 cột `T2`–`CN`, `Ngày lễ sắp tới`. |

---

## 2. Đối chiếu Điểm Giữ Nguyên vs Điểm Bắt buộc Hiệu chỉnh Theo Phê duyệt Chủ Dự án (`TASK/U04` §6)

| Hạng mục | Thực tế trên Ảnh Mockup AI | Quy chuẩn Bắt buộc trong [SCR-01-home.md](../../screens/SCR-01-home.md) |
|---|---|---|
| **Bố cục & Palette** | Desktop 2 cột, Mobile 1 cột; nền `#F8F5EF`, card `#FFFFFF`, đỏ son `#A52B33`, vàng đồng `#A77C3A`, font `Be Vietnam Pro`. | **Giữ nguyên** theo Design System `U02` và App Shell `U03`. |
| **Breadcrumb trên Desktop** | Trên `scr-01-home-desktop.jpg` hiển thị thanh Breadcrumb `Trang chủ / Hôm nay` phía trên 2 cột. | **Ẩn Breadcrumb trên `/`:** Tuân thủ [SCR-00-shell.md §3.3](../../screens/SCR-00-shell.md#33-breadcrumb-scr-02scr-07-trừ-trang-lỗi) và `SCR-01-home.md` §3.1 — trang chủ không hiển thị Breadcrumb. |
| **Lưới tháng: ngày `19`, `25`, `26`** | Trên `scr-01-home-desktop.jpg`, các số ngày `19`, `25`, `26` trong tháng bị tô xám nhạt giống ngày ngoài tháng (`30`, `1`, `2`, `3`). | **Sửa lỗi thị giác:** Chỉ ngày thuộc tháng liền kề (`isCurrentMonth === false` trong `MonthGrid.weeks`) mới dùng state `outside-month` (`#686B64` trên `#F4EFE7`). Mọi ngày trong tháng hiện tại (gồm `19`, `25`, `26`) dùng màu chữ chính `#232522`. |
| **Ngày âm trong ô lịch tháng** | Ô trong `CompactMonthGrid` chỉ hiện số dương (`1..31`). | **Bổ sung số âm** (`12px`, `tabular-nums`) vào từng ô khi `cell.lunar !== null` (`1/M` hoặc `1/MN` cho Mùng 1 âm), vẫn bảo đảm đủ 7 cột không tràn từ `360px`. |
| **Điều hướng ngày vs tháng trên Mobile** | Thanh đầu trang `scr-01-home-mobile.jpg` ghi `"Tháng 12 năm 2026"`, dễ gây nhầm là điều hướng tháng. | **Tách biệt rõ:** `DateNavigator` của `DayHero` dùng `mode="day"` (`[‹]` `DD/MM/YYYY` `[›]`); thanh điều hướng tháng (`[‹]` `Tháng M năm YYYY` `[›]`) đặt ngay trong card `CompactMonthGrid`. |
| **Footer trên Mobile** | `scr-01-home-mobile.jpg` chỉ hiện 3 link ngắn, thiếu logo, thiếu `Báo lỗi dữ liệu` và metadata. | **Kế thừa đầy đủ Footer `U03`** trên cả Desktop & Mobile (`BrandLogo` + 4 link thật + `rulesVersion` + `verifiedSolarRange`, wrap gọn ở `360px`–`390px`). |
| **Can Chi, Tiết khí & Ngày lễ** | Ảnh ghi `"Minh họa"` (Desktop) / `"Minh họa (không khả dụng)"` (Mobile) và ví dụ `25/12`, `01/01`. | Tuân thủ `ADR-016`: hiển thị `verified` kèm `sourceIds` + disclaimer khi qua gate `C07`–`C08`, mặc định `unavailable` khi chưa xác minh; không hardcode dữ liệu ngày lễ/ngày âm mẫu. |
| **Họa tiết góc `AST-MOTIF-01`** | Xuất hiện trên `DayHero` cả Desktop & Mobile. | Chỉ bật tiết chế (`opacity <= 0.15`, `aria-hidden="true"`) trên Desktop (`>= 1024px`) hoặc vùng trống an toàn; **ẩn trên `< 768px`** để tránh rối chữ tại `360px`. |
