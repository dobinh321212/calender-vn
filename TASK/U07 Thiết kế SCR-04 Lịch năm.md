# U07 — Thiết kế SCR-04 Lịch năm

## 1. Thông tin chung
- **Phase:** U — UI/UX Design từng màn hình (13 task)
- **Mục tiêu Phase:** Thiết kế riêng từng màn hình, desktop và mobile browser; prototype + component + state matrix.
- **Status:** `inprogress` (`IN_PROGRESS`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** U03,S03,S12

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Wireframe + hifi 12 mini months, năm trước/sau/picker, highlight today/lễ, link tới tháng, responsive 1–4 cột.
- **Đầu ra (Deliverables):** `docs/design/screens/SCR-04-year.md; docs/design/mockups/SCR-04/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [ ] Có đủ 12 tháng.
- [ ] số ngày đọc được.
- [ ] không tạo hàng trăm tab stop thừa, điều hướng rõ.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 5. Yêu cầu Thiết kế UI/UX & Prompt Tạo Ảnh (Dành cho Chủ dự án)
- **Màn hình / Phạm vi:** `SCR-04 — Lịch năm (/lich-nam/YYYY)` (FR-04, AC-04)
- **Lưu ý khi thực hiện:** Khi triển khai đến task này, **AI phải thông báo và yêu cầu Chủ dự án tạo/cung cấp hoặc duyệt ảnh design/mockup** trước khi chốt tài liệu hoặc chuyển tiếp.
- **Quy chuẩn màu & font (Proposed):** Nền kem `#F8F5EF`, card trắng `#FFFFFF`, đỏ son `#A52B33`, vàng đồng `#A77C3A`, chữ `#232522`, font `Be Vietnam Pro`, Light Mode, nhãn `"Minh họa"` nếu dùng ngày mẫu.

### Prompt tạo ảnh Desktop (`1440px`)
```text
Desktop web UI mockup 1440px for 'Lịch Việt' Yearly Overview (Lịch năm), 3-column or 4-column grid of 12 mini-month calendars on warm cream #F8F5EF, year navigator (< Chọn năm > Năm nay) at top, clean solar numbers with today circle and holiday markers, clickable month headers, major holidays summary at bottom.
```

### Prompt tạo ảnh Mobile Web (`390px`)
```text
Mobile web UI mockup 390px for 'Lịch Việt' Yearly Overview, 1-column or spacious 2-column stack of 12 mini-month cards, readable numbers, touch-friendly month links, no horizontal overflow.
```

## 6. Nhật ký & Kết quả nghiệm thu
- **Trạng thái:** `IN_PROGRESS` (2026-12-18 — Chủ dự án đã phê duyệt định hướng `SCR-04` theo 2 mockup Desktop & Mobile Web đính kèm; sẵn sàng cho Developer hoàn thiện `docs/design/screens/SCR-04-year.md`, `docs/design/mockups/SCR-04/README.md` và cập nhật `docs/design/assets/manifest.md`).
- **Quyết định & Yêu cầu phê duyệt từ Chủ dự án cho `U07` (`SCR-04`):**
  1. Tuân thủ Design System `U02` ([design-system.md](../docs/design/design-system.md)) và App Shell `U03` ([SCR-00-shell.md](../docs/design/screens/SCR-00-shell.md), [components.md](../docs/design/components.md)).
  2. **Lưới 12 tháng & Responsive:**
     - Hiển thị **đủ 12 tháng (`1`–`12`)**, không lặp hoặc thiếu tháng; mỗi `MiniMonthCalendar` bắt đầu từ **Thứ Hai** (`T2`–`CN`).
     - Desktop (`>= 1024px` / `1440px`): lưới **4 cột × 3 hàng**; Tablet (`768px`): điều chỉnh số cột theo chiều rộng (2 hoặc 3 cột); Mobile (`360px`–`390px`): **2 cột nếu đủ dễ đọc hoặc 1 cột** (không tràn ngang, số ngày đọc rõ).
  3. **YearNavigator & Điều hướng:**
     - `YearNavigator` hỗ trợ `Năm trước`, `Năm sau`, `Chọn năm` (trong phạm vi hỗ trợ, vd `1901–2100`, disabled ở biên) và về `Năm nay` (năm hiện tại theo `Asia/Ho_Chi_Minh`).
     - Chọn **tiêu đề tháng** để điều hướng đến `SCR-03` (`/lich-thang/YYYY/MM`); **touch target của liên kết mở tháng tối thiểu `44px`**.
     - **Không tạo hàng trăm tab stop thừa** (các ô ngày trong `MiniMonthCalendar` là ô hiển thị tĩnh, chỉ tiêu đề tháng là phần tử focusable — tổng 12 tab stop cho lưới tháng).
  4. **Trạng thái & Kiểm tra biên:**
     - Phân biệt rõ **tháng hiện tại**, **hôm nay** và **sự kiện** ngoài màu sắc.
     - Kiểm tra **năm nhuận dương lịch**, **ngày `29/02`** (chỉ xuất hiện đúng năm nhuận theo Gregorian: `1900`/`2100` không có `29/02`, `2000` có `29/02`) và **giới hạn `1901–2100`** (`supportedSolarRange`); **không hiển thị ngày vượt phạm vi hỗ trợ như ngày hợp lệ** (`Out-of-Range` trả `404` / màn hình `SCR-07`).
  5. **Hiệu năng & Dữ liệu (`S11`/`S13`):**
     - **Không tải toàn bộ thông tin chi tiết của 365/366 ngày** khi chỉ cần tổng quan năm (dùng 1 lần gọi `CalendarService.getYearView` / `GET /api/v1/calendar/years/{YYYY}` trả `YearOverview` + `majorHolidays`).
     - Dữ liệu ngày lễ/sự kiện lấy từ Calendar Engine & `DATA-REF` đã xác minh (`public-holiday` vs `commemoration`/`tradition`), **không hardcode ngày tháng từ ảnh mockup** (`2026`, `18/12`, `Giáng sinh` chỉ là minh họa).
  6. **Khắc phục lỗi mockup AI & Pre-G02:** Sửa lỗi mockup AI tô đỏ cột `T7` (giữ `T7` màu `#232522`, chỉ `CN` đỏ son), sửa lỗi rớt dòng ngày `30`/`31` ở `Tháng 8`/`Tháng 11`, và ẩn họa tiết trang trí `< 768px`. Không triển khai production code trước `G02`.
- **Mockup tham chiếu đã lưu & kiểm tra checksum:**
  - Desktop (`1440px` ref): [docs/design/mockups/SCR-04/scr-04-year-desktop.jpg](../docs/design/mockups/SCR-04/scr-04-year-desktop.jpg) (`1116×801 px`, `162K`, `sha256: ae090cc94be87adb7b9ee26b6eda8af490b6b8941b6ea26fbd69c226b02a70d7`)
  - Mobile (`390px` ref): [docs/design/mockups/SCR-04/scr-04-year-mobile.jpg](../docs/design/mockups/SCR-04/scr-04-year-mobile.jpg) (`505×758 px`, `77K`, `sha256: d832a1ab0cbac53cac82546f0b48fd99488f33663a944243944cba5d228d4370`)
