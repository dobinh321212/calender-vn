# U05 — Thiết kế SCR-02 Lịch ngày

## 1. Thông tin chung
- **Phase:** U — UI/UX Design từng màn hình (13 task)
- **Mục tiêu Phase:** Thiết kế riêng từng màn hình, desktop và mobile browser; prototype + component + state matrix.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** U03,S03,S04

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Wireframe + hifi: hero, ngày trước/sau, date picker, copy link, Can Chi/tiết khí/giờ tốt, lễ, disclaimer, nút biên range, unavailable/empty.
- **Đầu ra (Deliverables):** `docs/design/screens/SCR-02-day.md; docs/design/mockups/SCR-02/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Mỗi dữ liệu hiển thị có nguồn contract.
- [x] thông tin dân gian tách rõ.
- [x] CTA/keyboard/focus/disabled đúng, desktop/mobile được duyệt.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 5. Yêu cầu Thiết kế UI/UX & Prompt Tạo Ảnh (Dành cho Chủ dự án)
- **Màn hình / Phạm vi:** `SCR-02 — Lịch ngày (/lich-ngay/YYYY-MM-DD)` (FR-02, AC-02, FR-07 (P0*))
- **Lưu ý khi thực hiện:** Khi triển khai đến task này, **AI phải thông báo và yêu cầu Chủ dự án tạo/cung cấp hoặc duyệt ảnh design/mockup** trước khi chốt tài liệu hoặc chuyển tiếp.
- **Quy chuẩn màu & font (Proposed):** Nền kem `#F8F5EF`, card trắng `#FFFFFF`, đỏ son `#A52B33`, vàng đồng `#A77C3A`, chữ `#232522`, font `Be Vietnam Pro`, Light Mode, nhãn `"Minh họa"` nếu dùng ngày mẫu.

### Prompt tạo ảnh Desktop (`1440px`)
```text
Desktop web UI mockup 1440px for 'Lịch Việt' Day Detail Page (Lịch ngày), warm cream #F8F5EF background. Top DateNavigator (Ngày trước / Chọn ngày / Hôm nay / Ngày sau). 2-column main area: large Solar/Lunar hero card with copy-link button & holiday badge on left; Calendar Info card (Can Chi năm/tháng/ngày, Tiết khí, source note) on right. Below: 12-hour Auspicious/Inauspicious Hours table (Giờ Hoàng Đạo tham khảo) with clear text labels and cultural disclaimer banner.
```

### Prompt tạo ảnh Mobile Web (`390px`)
```text
Mobile web UI mockup 390px for 'Lịch Việt' Day Detail Page, vertical stack: DateNavigator, Solar/Lunar hero card, core Can Chi & Tiết khí card, 12-hour table with clear text labels (no color-only indicators), and cultural reference disclaimer.
```

## 6. Nhật ký & Kết quả nghiệm thu
- **Trạng thái:** `DONE` (2026-12-18 — Chủ dự án đã phê duyệt định hướng `SCR-02` theo 2 mockup Desktop & Mobile Web đính kèm; **Reviewer Agent [`5ce8324a`] đã kiểm tra độc lập vòng 1/3 và trả kết quả `APPROVED`**, đạt 3/3 AC, `121/121` liên kết hợp lệ, 0 findings chặn và 0 code/DB trước `G02`). *(Lưu ý chuyển tiếp `W07`: căn cứ phát hiện badge `annotate-swap` theo thuộc tính `dateBasis === 'official-announcement'`, `isOfficialDayOff === false`, `shortNote`/`announcementRef`.)*
- **Quyết định & Yêu cầu phê duyệt từ Chủ dự án cho `U05` (`SCR-02`):**
  1. Tuân thủ Design System `U02` ([design-system.md](../docs/design/design-system.md)) và App Shell `U03` ([SCR-00-shell.md](../docs/design/screens/SCR-00-shell.md), [components.md](../docs/design/components.md)).
  2. **Layout:** Desktop bố cục **2 cột**, Mobile bố cục **1 cột** (`360px`–`1440px+`, không tràn ngang trên Mobile Web).
  3. **DateNavigator:** Hỗ trợ `Ngày trước`, `Ngày sau`, `Chọn ngày` (date picker) và `Hôm nay` (disabled đúng quy tắc tại biên dải năm `supportedSolarRange`).
  4. **Dữ liệu cốt lõi & Sao chép liên kết:** Hiển thị rõ **ngày dương, ngày âm và tháng nhuận nếu có** (`isLeapMonth: boolean`, cấm `month = 13`); nút sao chép **canonical URL** của ngày đang xem (`/lich-ngay/YYYY-MM-DD`).
  5. **Phân biệt ngày lễ & sự kiện:** Phân biệt rành mạch ngày lễ chính thức (`public-holiday` / `isOfficialDayOff`), kỷ niệm (`commemoration`), truyền thống (`tradition`), Mùng 1/Rằm (`monthly-observance`), và ngày hoán đổi (`annotate-swap`).
  6. **Can Chi, Tiết khí & 12 Giờ Hoàng đạo (`ADR-016` + `H1`):**
     - Can Chi và Tiết khí tuân thủ `ADR-016` (chỉ hiển thị khi `verified` kèm `sourceIds`, mặc định `unavailable`).
     - Áp dụng **`H1` Civil-day Lookup với đủ `13` segments**, tách riêng giờ **Tý đầu ngày (`00:00–01:00`)** và **Tý cuối ngày (`23:00–24:00`)**.
     - **Không** phân loại hoàng đạo/hắc đạo khi chưa xác minh; khi `unavailable`, hiển thị trạng thái phù hợp hoặc ẩn phần chưa xác minh theo `ADR-016`; khi `verified`, hiển thị nhãn trạng thái **bằng chữ** (không chỉ dựa vào màu sắc).
     - Luôn có nguồn dữ liệu cụ thể (`sourceIds` / link `/gioi-thieu#nguon-du-lieu`, `/gioi-thieu#van-hoa`) và **disclaimer văn hóa dân gian**.
  7. **Không hardcode & Hiệu chỉnh mockup AI:**
     - **Không hardcode** ngày tháng hoặc dữ liệu từ mockup (`25/12/2026`, `Giáng sinh · Sự kiện`, `"Âm lịch – Ngày ... tháng ..."` chỉ là minh họa).
     - **Khắc phục lỗi mockup Desktop AI:** Không tự đánh dấu menu **`Hôm nay`** ở Header là active (`aria-current="page"`) khi đang xem một ngày cố định khác ngày hôm nay theo `Asia/Ho_Chi_Minh`.
     - **Footer:** Kế thừa đầy đủ component Footer của `U03` (logo/brand + 4 link thật + metadata `rulesVersion`/`verifiedSolarRange`).
  8. **Ràng buộc Pre-G02:** Không triển khai production code trước `G02`.
- **Mockup tham chiếu đã lưu & kiểm tra checksum:**
  - Desktop (`1440px` ref): [docs/design/mockups/SCR-02/scr-02-day-desktop.jpg](../docs/design/mockups/SCR-02/scr-02-day-desktop.jpg) (`719×778 px`, `101,376` / `99K`, `sha256: 5be21da689a9fc94c57a0c4cd7429080c9bc34441de1fe611a7c5ce162108064`)
  - Mobile (`390px` ref): [docs/design/mockups/SCR-02/scr-02-day-mobile.jpg](../docs/design/mockups/SCR-02/scr-02-day-mobile.jpg) (`513×761 px`, `sha256: 89ee09f05c110991e4feec9e8a38882cbad512297af4d6f64cfd1368bd36cdc6`)
