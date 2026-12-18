# Mockup Tham chiếu `SCR-05` — Đổi ngày âm dương (`/doi-ngay-am-duong`)

- **Task ID:** `U08` — Thiết kế `SCR-05` Đổi ngày âm dương
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`Approved Reference`** *(Chủ dự án đã phê duyệt định hướng giao diện qua 2 ảnh mockup đính kèm tại `TASK/U08` §6 ngày `2026-12-18`; đặc tả chuẩn hóa chi tiết xem tại [SCR-05-converter.md](../../screens/SCR-05-converter.md))*

> **Cảnh báo Ranh giới Dữ liệu (`ADR-008`, `ADR-016`, `TASK/U08` §4–§6):**
> Hai ảnh JPEG trong thư mục này là **tư liệu tham chiếu thiết kế UI/UX (mock data mang tính `Minh họa`)**. Tuyệt đối **không** sao chép hay hardcode cặp ngày hiển thị trong ảnh (`01/01/2026 · Tháng thường` → `17/02/2026 · Thứ Ba · Dương lịch`) hay viết lại công thức âm lịch vào client code; mọi phép chuyển đổi phải gọi `CalendarEngine` qua `/api/v1/calendar/convert/*` và `/api/v1/calendar/lunar-months/{year}`.

---

## 1. Danh mục Ảnh Mockup Trong Thư mục

| Asset ID | Tên file | Kích thước / Dung lượng | SHA-256 Checksum | Mục đích |
|---|---|---|---|---|
| **`AST-U08-01`** | [scr-05-converter-desktop.jpg](./scr-05-converter-desktop.jpg) | `978 × 703 px` · `78,895 bytes` | `83d409777003e37c6e208e8e5aa7c255b4d57b5a9ebcf198fd6586f54e0b7e87` | Tham chiếu bố cục Desktop (`1440px` ref): Header `SCR-00` active `Đổi ngày`, thẻ form căn giữa với tab 2 chiều (`Dương → Âm` \| `Âm → Dương`), 3 trường `Ngày`/`Tháng`/`Năm` trên 1 hàng, radio `Loại tháng` (`Tháng thường` / `Tháng nhuận`), nút `Đổi ngày` / `Đặt lại`, và thẻ `Kết quả chuyển đổi` có `Xem lịch ngày` & `Sao chép`. |
| **`AST-U08-02`** | [scr-05-converter-mobile.jpg](./scr-05-converter-mobile.jpg) | `467 × 687 px` · `47,727 bytes` | `7e2b94ffa60c5a0518a631013bc030c33640105bacc3a2879ca7dbabcd7ea2b6` | Tham chiếu bố cục Mobile Web (`390px` ref): Top Bar `SCR-00`, các trường `Ngày *`, `Tháng *`, `Năm *` xếp dọc full-width `>= 44px`, minh họa trạng thái `Validation Error` gắn ngay dưới trường `Ngày` (`"Ngày âm lịch phải từ 1 đến 30."`), vùng kết quả trống `"Chưa có kết quả"` và Footer. |

---

## 2. Đối chiếu Điểm Giữ Nguyên vs Điểm Bắt buộc Hiệu chỉnh Theo Phê duyệt Chủ Dự án (`TASK/U08` §6)

| Hạng mục | Thực tế trên Ảnh Mockup AI | Quy chuẩn Bắt buộc trong [SCR-05-converter.md](../../screens/SCR-05-converter.md) |
|---|---|---|
| **Bố cục tổng thể Desktop & Mobile** | Desktop: 2 card căn giữa trên nền `#F8F5EF`, 3 trường ngang hàng; Mobile: 1 cột xếp dọc full-width cao `>= 44px`. | **Giữ nguyên** bố cục tham chiếu (`max-width: 760px` trên Desktop, `1` cột trên `< 640px`, `0` tràn ngang tại `360px`–`1440px+`). |
| **Contrast nút `Đổi ngày` trên Mobile** | Trên `scr-05-converter-mobile.jpg`, nút `Đổi ngày` dùng nền xám nhạt `#B0B0B0` với chữ trắng `#FFFFFF` (`~2.18:1`, **FAIL WCAG 2.2 AA**). | **Khắc phục tuyệt đối (`TASK/U08` §6.5):** Trạng thái `disabled` (chỉ dùng khi đang `Loading`/`isSubmitting`) bắt buộc dùng token `U02` **`#EFECE6`** (`--lv-color-disabled-bg`) + chữ **`#767972`** (`--lv-color-text-disabled`). Khi form đang sửa lỗi nhập liệu, giữ nút `Đổi ngày` bấm được (`Primary` `#A52B33` chữ `#FFFFFF`) để nhấn `Enter`/click kiểm tra và focus trường lỗi đầu tiên. |
| **Breadcrumb** | Mockup ghi `Trang chủ / Đổi ngày`. | Chuẩn hóa **2 cấp khớp `02-ui-ux-design.md` §3.3 & JSON-LD**: `Trang chủ` (`/`) › `Đổi ngày âm dương` (`aria-current="page"`). |
| **Họa tiết `AST-MOTIF-01`** | Hiện trên cả Mobile và Desktop. | Chỉ giữ ở `>= 768px` (`opacity <= 0.15`, `aria-hidden="true"`); **ẩn hoàn toàn dưới `768px`** (`360px`/`390px`). |
| **Loại control & Không normalize** | Mockup vẽ icon dropdown ở cả 3 ô `Ngày`, `Tháng`, `Năm` nhưng nhập `Ngày = 31` lỗi âm lịch. | Dùng `<input inputMode="numeric">` cho `Ngày` & `Năm` (hỗ trợ gõ `31/02` hoặc năm ngoài range để kiểm chứng lỗi không tự normalize) và `<select>` `01..12` cho `Tháng` (cấm `13`); `Loại tháng` (`isLeapMonth`) chỉ hiện ở `Âm → Dương` và kiểm tra theo `/api/v1/calendar/lunar-months/{year}`. |
| **Nhãn `"Minh họa"` & Dữ liệu mẫu** | Ảnh gắn badge `"Minh họa"` và mẫu `01/01/2026` → `17/02/2026`. | Bỏ `"Minh họa"` trên production (`W10`/`W11`), không hardcode dữ liệu mẫu; xóa kết quả cũ ngay khi đổi input/tab và chống race condition bằng `AbortController` + monotonic `requestId`. |
| **Footer `SCR-00`** | Mockup thiếu disclaimer văn hóa, `rulesVersion` và phạm vi năm. | **Kế thừa đầy đủ Footer `U03`** (`BrandLogo` + 4 link thật + disclaimer + `rulesVersion` + `verifiedSolarRange` / `supportedSolarRange`). |
