# Mockup Tham chiếu `SCR-03` — Lịch tháng (`/lich-thang/YYYY/MM`)

- **Task ID:** `U06` — Thiết kế `SCR-03` Lịch tháng
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`Approved Reference`** *(Chủ dự án đã phê duyệt định hướng giao diện qua 2 ảnh mockup đính kèm tại `TASK/U06` §6 ngày `2026-12-18`; đặc tả chuẩn hóa chi tiết xem tại [SCR-03-month.md](../../screens/SCR-03-month.md))*

> **Cảnh báo Ranh giới Dữ liệu (`ADR-008`, `ADR-016`, `TASK/U06` §3–§6):**
> Hai ảnh JPEG trong thư mục này là **tư liệu tham chiếu thiết kế UI/UX (mock data mang tính `Minh họa`)**. Tuyệt đối **không** sao chép hay hardcode các ngày/sự kiện hiển thị trong ảnh (`Tháng 12 năm 2026`, `18/12 Hôm nay`, `25/12 Giáng sinh`, `"Âm lịch: Ngày ... tháng ..."`) vào production code (`apps/web/`) hoặc coi là fixture lịch đã xác minh.

---

## 1. Danh mục Ảnh Mockup Trong Thư mục

| Asset ID | Tên file | Kích thước / Dung lượng | SHA-256 Checksum | Mục đích |
|---|---|---|---|---|
| **`AST-U06-01`** | [scr-03-month-desktop.jpg](./scr-03-month-desktop.jpg) | `1065 × 767 px` · `129,320 bytes` | `a2c479dd26ce3b24233f0607a5d0ead104462be5dd2976c4eaa5c4b79581ee29` | Tham chiếu bố cục 70/30 Desktop (`1440px` ref): Header `SCR-00` active `Lịch tháng`, `DateNavigator mode="month"`, lưới 7 cột × 6 hàng (`T2`–`CN`) bên trái, `SelectedDayDetailPanel` bên phải với CTA `Xem chi tiết ngày`, Legend bar và Footer `SCR-00`. |
| **`AST-U06-02`** | [scr-03-month-mobile.jpg](./scr-03-month-mobile.jpg) | `514 × 761 px` · `69,039 bytes` | `9047909b0ea574b8cb5d5fc4d7991d99391a7e22b3d338a6982b49c6ddce0f6c` | Tham chiếu bố cục 1 cột Mobile Web (`390px` ref): `DateNavigator` trên đỉnh, lưới đủ 7 cột (`T2`–`CN`) không tràn ngang, Legend bar, và `DayDetailPanel` (`Thông tin ngày đã chọn`) xếp ngay dưới lưới. |

---

## 2. Đối chiếu Điểm Giữ Nguyên vs Điểm Bắt buộc Hiệu chỉnh Theo Phê duyệt Chủ Dự án (`TASK/U06` §6)

| Hạng mục | Thực tế trên Ảnh Mockup AI | Quy chuẩn Bắt buộc trong [SCR-03-month.md](../../screens/SCR-03-month.md) |
|---|---|---|
| **Bố cục 70/30 & Mobile 1 cột** | Desktop lưới 70% trái + panel chi tiết 30% phải; Mobile lưới 7 cột full-width + panel xếp dưới lưới; nền `#F8F5EF`, card `#FFFFFF`, font `Be Vietnam Pro`. | **Giữ nguyên** theo Design System `U02`, App Shell `U03` và phê duyệt `TASK/U06` §6.2. |
| **Màu cột `T7` vs `CN` trên Mobile** | Trong `scr-03-month-mobile.jpg`, **cả cột `T7` và cột `CN`** đều bị tô chữ màu đỏ. | **Khắc phục lỗi mockup AI (`TASK/U06` §6.4):** Cột **`T7`** dùng màu charcoal chuẩn **`#232522`**; chỉ cột **`CN`** dùng màu đỏ cuối tuần **`#8A3438` / `#A52B33`**. |
| **Breadcrumb** | Cả 2 ảnh hiển thị ngắn `Trang chủ / Lịch tháng`. | **Chuẩn hóa 3 cấp đồng bộ JSON-LD (`02-ui-ux-design.md` §3.3):** `Trang chủ` (`/`) › `Lịch năm {YYYY}` (`/lich-nam/{YYYY}`) › `Tháng {M}/{YYYY}` (`aria-current="page"`). |
| **Phân biệt `Today`, `Selected` & `Today+Selected`** | Trong `scr-03-month-desktop.jpg`, 2 ô chú giải `Hôm nay` và `Đang chọn` khá giống nhau; chưa minh họa trường hợp trùng nhau. | **Áp dụng bảng class state `U02`/`U03`:** `Today` = viền `2px #A52B33` + badge `"Hôm nay"`; `Selected` = nền đặc `#A52B33` chữ `#FFFFFF`; `Today + Selected` = nền đặc `#A52B33` + **viền trong trắng `2px`** + nhãn `"Hôm nay"`. |
| **Ngày âm, Tháng nhuận & Nhãn minh họa** | Ảnh dùng dấu `–` ở ô lịch, badge `"Minh họa · Âm lịch chưa xác minh"`, và `"Ngày ... tháng ..."`. | Bỏ nhãn `"Minh họa"`; mọi ô trong range đọc số âm thật từ `MonthGrid` (`1/{M}` hoặc `1/{M}N` cho Mùng 1 nhuận, cấm `month = 13`); panel dùng `DayInfo.lunar` & `CulturalInfo.status` (`ADR-016`). |
| **Họa tiết góc `AST-MOTIF-01`** | Xuất hiện ở card header & `DayDetailPanel` trên Mobile. | Chỉ bật tiết chế (`opacity <= 0.15`, `aria-hidden="true"`) trên Desktop (`>= 1024px`) trong `DayDetailPanel`; **ẩn trên `< 768px`**. |
| **Khối `Sự kiện trong tháng` & Footer** | Mockup chưa có khối `Sự kiện trong tháng`; bản Mobile thiếu `BrandLogo` & metadata ở Footer. | Bổ sung khối **`Sự kiện trong tháng`** (`MonthViewDto.monthHolidays`) dưới lưới + panel, và **kế thừa đầy đủ Footer `U03`** (`BrandLogo` + 4 link thật + disclaimer + `rulesVersion` + `verifiedSolarRange`) trên cả Desktop & Mobile. |
