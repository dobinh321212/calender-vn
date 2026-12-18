# U03 — Thiết kế App Shell và component shared

## 1. Thông tin chung
- **Phase:** U — UI/UX Design từng màn hình (13 task)
- **Mục tiêu Phase:** Thiết kế riêng từng màn hình, desktop và mobile browser; prototype + component + state matrix.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** U02,S11

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Header desktop, mobile menu, footer, breadcrumbs, DateNavigator, date picker, calendar cells, day hero, info card, result/error; quy tắc aria/focus, trạng thái.
- **Đầu ra (Deliverables):** `docs/design/screens/SCR-00-shell.md; docs/design/components.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Component matrix rõ props/variants/usage, responsive 360–1440px, touch/keyboard, heading hierarchy.
- [x] không thêm filler.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 5. Yêu cầu Thiết kế UI/UX & Prompt Tạo Ảnh (Dành cho Chủ dự án)
- **Màn hình / Phạm vi:** `SCR-00 — App Shell & Shared Components` (Mục 10.2, 11.4 MASTER_DESIGN)
- **Lưu ý khi thực hiện:** Khi triển khai đến task này, **AI phải thông báo và yêu cầu Chủ dự án tạo/cung cấp hoặc duyệt ảnh design/mockup** trước khi chốt tài liệu hoặc chuyển tiếp.
- **Quy chuẩn màu & font (Proposed):** Nền kem `#F8F5EF`, card trắng `#FFFFFF`, đỏ son `#A52B33`, vàng đồng `#A77C3A`, chữ `#232522`, font `Be Vietnam Pro`, Light Mode, nhãn `"Minh họa"` nếu dùng ngày mẫu.

### Prompt tạo ảnh Desktop (`1440px`)
```text
Desktop web UI header, navigation bar, breadcrumb, DateNavigator component, and footer for 'Lịch Việt' Vietnamese Perpetual Calendar, 1440px wide, warm cream #F8F5EF background, white #FFFFFF cards, cinnabar red #A52B33 active states, menu items: Hôm nay, Lịch tháng, Lịch năm, Đổi ngày, Ngày lễ. Clean modern Vietnamese web design.
```

### Prompt tạo ảnh Mobile Web (`390px`)
```text
Mobile web UI 390px header and slide-over accessible menu drawer for 'Lịch Việt', top bar with logo 'LỊCH VIỆT' and hamburger menu button, touch-friendly links, warm cream #F8F5EF and cinnabar red #A52B33.
```

## 6. Nhật ký & Kết quả nghiệm thu
- **Trạng thái:** `DONE` (2026-12-18 — Chủ dự án đã phê duyệt định hướng UI `SCR-00` theo 2 ảnh mockup `scr-00-shell-desktop.jpg` & `scr-00-shell-mobile.jpg`; **Reviewer Agent [`2831be57`] đã kiểm tra độc lập vòng 1/3 và trả kết quả `APPROVED`**, đạt 2/2 AC, `116/116` liên kết hợp lệ, 0 findings và 0 production code trước `G02`). *(Lưu ý chuyển tiếp `U10`: giữ đúng các anchor `#nguon-du-lieu`, `#van-hoa`, `#lien-he` trên `/gioi-thieu` như đã tham chiếu ở Footer.)*
- **Quyết định & Yêu cầu phê duyệt từ Chủ dự án cho `U03` (`SCR-00`):**
  1. Giữ nguyên Design System `U02` ([design-system.md](../docs/design/design-system.md)).
  2. **Logo thống nhất:** Tờ lịch kết hợp trăng khuyết trên cả Desktop và Mobile.
  3. **Desktop Header:** Gồm đúng **5 menu MVP** (`Hôm nay`, `Lịch tháng`, `Lịch năm`, `Đổi ngày`, `Ngày lễ`).
  4. **Mobile Header:** Sử dụng **Hamburger Menu** và **Slide-over Drawer** (gồm 5 mục MVP + `Giới thiệu`, `Chính sách`).
  5. **Chuẩn hóa component shared:** `Breadcrumb`, `DateNavigator` (tái sử dụng cho các màn hình phù hợp), `Footer` (mobile tự xuống dòng, không tràn ngang), date picker, calendar cells, day hero, info card, result/error/unavailable.
  6. **Accessibility & Keyboard cho Mobile Drawer & Menu:** Hỗ trợ `Escape`, focus trap, khôi phục focus về nút mở menu khi đóng, tự đóng khi chọn menu; menu active có `aria-current="page"` và dấu hiệu nhận biết ngoài màu sắc (vd: gạch chân / nền pill + viền / font weight).
  7. **Touch target & Responsive:** Touch target tối thiểu **`44px`**, responsive `360px`–`1440px+` không tràn ngang, heading hierarchy chuẩn, **không bổ sung tính năng ngoài MVP** (`href="#"` / menu `P1`–`P3`).
  8. **Ràng buộc dữ liệu & Pre-G02:** Ngày và nội dung minh họa trong ảnh (`Tháng 3 năm 2025`, nhãn `"Minh họa"`) **không sử dụng làm dữ liệu production**. Không viết production code trước `G02`.
- **Ảnh mockup tham chiếu đã lưu & kiểm tra checksum:**
  - Desktop (`1440px` ref): [docs/design/assets/scr-00-shell-desktop.jpg](../docs/design/assets/scr-00-shell-desktop.jpg) (`sha256: 1acf1cfc10d6f95da0218036625605aff5d0c72b4be29c5ac0c302ef677e4d1d`)
  - Mobile (`390px` ref): [docs/design/assets/scr-00-shell-mobile.jpg](../docs/design/assets/scr-00-shell-mobile.jpg) (`sha256: 6feb977138284ca111cd9dadc29c235408ddd0ecfb12a4343f0e8c9a78042d1a`)
