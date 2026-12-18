# U12 — Tạo prototype tương tác UI/UX

## 1. Thông tin chung
- **Phase:** U — UI/UX Design từng màn hình (13 task)
- **Mục tiêu Phase:** Thiết kế riêng từng màn hình, desktop và mobile browser; prototype + component + state matrix.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** U04,U05,U06,U07,U08,U09,U10,U11

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Dùng mockup đã chọn và prototype tách biệt (không production); nối các luồng chính, chuyển ngày, converter, tháng/năm, lỗi; dùng fixture đã verify hoặc nhãn minh họa.
- **Đầu ra (Deliverables):** `docs/design/prototype/; docs/design/prototype-guide.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Prototype click được, không link chết trong flow mục tiêu.
- [x] có hướng dẫn demo, có đủ desktop/mobile, ghi rõ giới hạn dữ liệu.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 5. Yêu cầu Thiết kế UI/UX & Prompt Tạo Ảnh (Dành cho Chủ dự án)
- **Màn hình / Phạm vi:** `Clickable Prototype (SCR-01 đến SCR-07)` (UX-F01 đến UX-F08)
- **Lưu ý khi thực hiện:** Khi triển khai đến task này, **AI phải thông báo và yêu cầu Chủ dự án tạo/cung cấp hoặc duyệt ảnh design/mockup** trước khi chốt tài liệu hoặc chuyển tiếp.
- **Quy chuẩn màu & font (Proposed):** Nền kem `#F8F5EF`, card trắng `#FFFFFF`, đỏ son `#A52B33`, vàng đồng `#A77C3A`, chữ `#232522`, font `Be Vietnam Pro`, Light Mode, nhãn `"Minh họa"` nếu dùng ngày mẫu.

### Prompt tạo ảnh Desktop (`1440px`)
```text
Interactive user flow diagram connecting 'Lịch Việt' desktop & mobile screens: Home (/) -> Month Grid -> Day Detail -> Date Converter -> Holidays -> Error Recovery.
```

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-18`): Theo chỉ đạo tiếp tục `U11`–`U13` của Chủ dự án dựa trên toàn bộ Design System (`U02`), App Shell (`U03`) và `7` màn hình mockup đã duyệt (`U04`–`U10`), triển khai clickable HTML/CSS/JS prototype tách biệt hoàn toàn trong `docs/design/prototype/` + `docs/design/prototype-guide.md` (gắn nhãn `"Minh họa"`, không dùng làm dữ liệu thật, không link chết trong `UX-F01`–`UX-F08`, hỗ trợ Desktop & Mobile, tuyệt đối không viết code production trong `apps/` hay `packages/` trước `G02`).*
- *Bàn giao Developer (`IN_REVIEW`, `2026-12-18`):*
  - **Deliverables đã tạo:**
    - [docs/design/prototype/index.html](../docs/design/prototype/index.html)
    - [docs/design/prototype/preview.html](../docs/design/prototype/preview.html) *(Trình xem Desktop `1440px`/`1024px`, Tablet `768px`, Mobile `390px`/`360px`)*
    - [docs/design/prototype/styles.css](../docs/design/prototype/styles.css)
    - [docs/design/prototype/data.js](../docs/design/prototype/data.js)
    - [docs/design/prototype/app.js](../docs/design/prototype/app.js)
    - [docs/design/prototype-guide.md](../docs/design/prototype-guide.md)
  - **Kết quả Review (`DONE`, `2026-12-18`):** **Reviewer Agent [`1c75f06d`] đã kiểm tra độc lập vòng 1/3 và trả kết quả `APPROVED`**, đạt 2/2 AC (`28/28` route render, `160/160` liên kết phát sinh hợp lệ, `0` `href="#"`, `28/28` link `prototype-guide.md` hợp lệ, `0` `month = 13`, `FR-07` mặc định `unavailable`, `0` CDN ngoài, `0` code production/DB trước `G02`). *(Lưu ý: duyệt trực quan `preview.html` trên trình duyệt thuộc thẩm quyền nghiệm thu của Chủ dự án tại `U13`).*
