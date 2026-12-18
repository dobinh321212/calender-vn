# U06 — Thiết kế SCR-03 Lịch tháng

## 1. Thông tin chung
- **Phase:** U — UI/UX Design từng màn hình (13 task)
- **Mục tiêu Phase:** Thiết kế riêng từng màn hình, desktop và mobile browser; prototype + component + state matrix.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** U03,S03,S12

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Wireframe + hifi grid 7 cột, day/âm, tháng nhuận, today vs selected, holiday marker, adjacent month, prev/next/picker, detail panel và query state.
- **Đầu ra (Deliverables):** `docs/design/screens/SCR-03-month.md; docs/design/mockups/SCR-03/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Tháng 28–31 ngày, 6 tuần, date boundary, class state dễ phân biệt ngoài màu.
- [x] mobile giữ đủ 7 cột, panel dưới grid.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 5. Yêu cầu Thiết kế UI/UX & Prompt Tạo Ảnh (Dành cho Chủ dự án)
- **Màn hình / Phạm vi:** `SCR-03 — Lịch tháng (/lich-thang/YYYY/MM)` (FR-03, AC-03)
- **Lưu ý khi thực hiện:** Khi triển khai đến task này, **AI phải thông báo và yêu cầu Chủ dự án tạo/cung cấp hoặc duyệt ảnh design/mockup** trước khi chốt tài liệu hoặc chuyển tiếp.
- **Quy chuẩn màu & font (Proposed):** Nền kem `#F8F5EF`, card trắng `#FFFFFF`, đỏ son `#A52B33`, vàng đồng `#A77C3A`, chữ `#232522`, font `Be Vietnam Pro`, Light Mode, nhãn `"Minh họa"` nếu dùng ngày mẫu.

### Prompt tạo ảnh Desktop (`1440px`)
```text
Desktop web UI mockup 1440px for 'Lịch Việt' Monthly Calendar (Lịch tháng), 70/30 split layout on warm cream #F8F5EF. Left: 7-column calendar grid (T2 to CN), each cell shows bold Solar day + smaller Lunar day (with leap month badge & holiday dot/label), distinct styles for Today (red ring) vs Selected (soft red fill #F9E9E8) vs Outside-month (muted). Right: Selected Day Detail Panel with 'Xem chi tiết ngày' CTA. Legend bar at bottom.
```

### Prompt tạo ảnh Mobile Web (`390px`)
```text
Mobile web UI mockup 390px for 'Lịch Việt' Monthly Calendar, full-width readable 7-column grid (T2-CN) with Solar + Lunar numbers, no horizontal scroll, Selected Day Detail Panel stacked neatly below the grid.
```

## 6. Nhật ký & Kết quả nghiệm thu
- **Trạng thái:** `DONE` (2026-12-18 — Chủ dự án đã phê duyệt định hướng `SCR-03` theo 2 mockup Desktop & Mobile Web đính kèm; **Reviewer Agent [`2f998d74`] đã kiểm tra độc lập vòng 1/3 và trả kết quả `APPROVED`**, đạt 2/2 AC, `155/155` liên kết hợp lệ, 0 findings và 0 code/DB trước `G02`). *(Lưu ý phối hợp `C11`/`W08`: đảm bảo `CalendarService.getMonthGrid` cấp đủ `6` tuần / `42` ô cố định từ Engine.)*
- **Quyết định & Yêu cầu phê duyệt từ Chủ dự án cho `U06` (`SCR-03`):**
  1. Giữ nguyên Design System `U02` ([design-system.md](../docs/design/design-system.md)) và App Shell `U03` ([SCR-00-shell.md](../docs/design/screens/SCR-00-shell.md), [components.md](../docs/design/components.md)).
  2. **Bố cục Responsive:** Desktop bố cục **70/30** (`MonthGrid` bên trái + `SelectedDayDetailPanel` bên phải); Mobile bố cục **1 cột**, `SelectedDayDetailPanel` nằm ngay dưới lưới lịch; không tràn ngang (`360/390/768/1024/1440px`).
  3. **Calendar Grid:** Cố định **7 cột, 6 hàng** (42 ô, bắt đầu **Thứ Hai** `T2`–`CN`) bao phủ mọi tháng 28–31 ngày và các ngày tháng liền kề; hiển thị **ngày dương, ngày âm, chỉ báo tháng nhuận (`isLeapMonth: boolean`, cấm `month = 13`) và sự kiện** từ Calendar Engine đã xác minh.
  4. **Hệ thống Trạng thái & Kết hợp:** Phân biệt rõ ngoài màu sắc cho `Today`, `Selected`, `OutsideMonth`, `Holiday`, `Disabled` và `Focus`; **xử lý tường minh trường hợp `Today` đồng thời là `Selected`** (`today+selected`); quy định màu cột `T7` chuẩn charcoal `#232522` và `CN` đỏ son `#A52B33` (sửa lỗi mockup Mobile tô đỏ cả cột `T7`).
  5. **Tương tác, Keyboard & Điều hướng:**
     - Hỗ trợ điều hướng bàn phím đầy đủ (mũi tên trong grid / focus ring `#1268B3`) và **touch target `>= 44×44px`**.
     - Chọn ngày trong tháng cập nhật đồng bộ `SelectedDayDetailPanel` và URL `?day=DD` (`router.replace` không làm rác History theo `S12`); giữ rõ quy tắc `D-S12-02`/`TBD-04` (đổi tháng qua `‹`/`›`/picker đặt về ngày `1`, trừ nút `Hôm nay` chọn đúng ngày hôm nay; `?day` sai hiện `StatusBanner` + fallback).
     - Chọn ô thuộc **tháng liền kề (`OutsideMonth`)** phải điều hướng sang đúng tháng `/lich-thang/{YYYY}/{MM}?day={DD}`.
     - CTA **`Xem chi tiết ngày`** dẫn tới `SCR-02` (`/lich-ngay/YYYY-MM-DD`).
  6. **Dữ liệu & Pre-G02:** Dữ liệu lịch lấy từ Calendar Engine / `MonthGridViewDto` đã xác minh (`S11`/`S12`/`S13`), Can Chi & Tiết khí theo `ADR-016` (mặc định `unavailable`), **không hardcode dữ liệu trong mockup** (`Tháng 12/2026`, `25/12 Giáng sinh` chỉ là minh họa), và không triển khai production code trước `G02`.
- **Mockup tham chiếu đã lưu & kiểm tra checksum:**
  - Desktop (`1440px` ref): [docs/design/mockups/SCR-03/scr-03-month-desktop.jpg](../docs/design/mockups/SCR-03/scr-03-month-desktop.jpg) (`1065×767 px`, `127K`, `sha256: a2c479dd26ce3b24233f0607a5d0ead104462be5dd2976c4eaa5c4b79581ee29`)
  - Mobile (`390px` ref): [docs/design/mockups/SCR-03/scr-03-month-mobile.jpg](../docs/design/mockups/SCR-03/scr-03-month-mobile.jpg) (`514×761 px`, `68K`, `sha256: 9047909b0ea574b8cb5d5fc4d7991d99391a7e22b3d338a6982b49c6ddce0f6c`)
