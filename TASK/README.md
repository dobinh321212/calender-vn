# TASK — Quản lý từng đầu việc (Lịch Việt)

Thư mục này chứa file riêng cho từng task trong [docs/PLAN TASK.md](../docs/PLAN%20TASK.md) (91 task: `A01`–`X11`).

## Quy ước đặt tên & Trạng thái (`Status`)
- `open`: Task chưa bắt đầu thực hiện — tên file dạng `<ID> <Tiêu đề>.md`.
- `inprogress`: Task đang làm hoặc đang chờ chủ dự án duyệt (kế hoạch / nghiệm thu) — tên file dạng `<ID> <Tiêu đề>.md`.
- `done`: Task đã hoàn thành đầy đủ Acceptance Criteria và được nghiệm thu — **đổi tên file thành `<ID> <Tiêu đề> (done).md`** (ví dụ: `A01 Chốt phạm vi MVP và mục tiêu sản phẩm (done).md`).

## Trạng thái hiện tại
- `done`:
  - [A01 Chốt phạm vi MVP và mục tiêu sản phẩm (done).md](./A01%20Ch%E1%BB%91t%20ph%E1%BA%A1m%20vi%20MVP%20v%C3%A0%20m%E1%BB%A5c%20ti%C3%AAu%20s%E1%BA%A3n%20ph%E1%BA%A9m%20(done).md)
  - [A02 Lập quy ước quản lý dự án và AI (done).md](./A02%20L%E1%BA%ADp%20quy%20%C6%B0%E1%BB%9Bc%20qu%E1%BA%A3n%20l%C3%BD%20d%E1%BB%B1%20%C3%A1n%20v%C3%A0%20AI%20(done).md)
  - [A03 Phân tích yêu cầu chi tiết và ma trận truy vết (done).md](./A03%20Ph%C3%A2n%20t%C3%ADch%20y%C3%AAu%20c%E1%BA%A7u%20chi%20ti%E1%BA%BFt%20v%C3%A0%20ma%20tr%E1%BA%ADn%20truy%20v%E1%BA%BFt%20(done).md)
  - [A04 Chốt release policy và câu hỏi mở (done).md](./A04%20Ch%E1%BB%91t%20release%20policy%20v%C3%A0%20c%C3%A2u%20h%E1%BB%8Fi%20m%E1%BB%9F%20(done).md)
  - [S01 Khảo sát nguồn lịch âm Việt Nam và license (done).md](./S01%20Kh%E1%BA%A3o%20s%C3%A1t%20ngu%E1%BB%93n%20l%E1%BB%8Bch%20%C3%A2m%20Vi%E1%BB%87t%20Nam%20v%C3%A0%20license%20(done).md)
  - [S02 Chốt phạm vi năm, timezone và nguyên tắc ngày dân dụng (done).md](./S02%20Ch%E1%BB%91t%20ph%E1%BA%A1m%20vi%20n%C4%83m%2C%20timezone%20v%C3%A0%20nguy%C3%AAn%20t%E1%BA%AFc%20ng%C3%A0y%20d%C3%A2n%20d%E1%BB%A5ng%20(done).md)
  - [S03 Đặc tả Calendar Engine và fixture plan (done).md](./S03%20%C4%90%E1%BA%B7c%20t%E1%BA%A3%20Calendar%20Engine%20v%C3%A0%20fixture%20plan%20(done).md)
  - [S04 Đặc tả Can Chi, tiết khí và giờ hoàng đạo (done).md](./S04%20%C4%90%E1%BA%B7c%20t%E1%BA%A3%20Can%20Chi%2C%20ti%E1%BA%BFt%20kh%C3%AD%20v%C3%A0%20gi%E1%BB%9D%20ho%C3%A0ng%20%C4%91%E1%BA%A1o%20(done).md)
  - [S05 Thiết kế nguồn dữ liệu ngày lễ, quy tắc và cập nhật (done).md](./S05%20Thi%E1%BA%BFt%20k%E1%BA%BF%20ngu%E1%BB%93n%20d%E1%BB%AF%20li%E1%BB%87u%20ng%C3%A0y%20l%E1%BB%85%2C%20quy%20t%E1%BA%AFc%20v%C3%A0%20c%E1%BA%ADp%20nh%E1%BA%ADt%20(done).md)
  - [S06 Thiết kế kiến trúc tổng thể (done).md](./S06%20Thi%E1%BA%BFt%20k%E1%BA%BF%20ki%E1%BA%BFn%20tr%C3%BAc%20t%E1%BB%95ng%20th%E1%BB%83%20(done).md)
  - [S07 Thiết kế data model MVP không cần DB (done).md](./S07%20Thi%E1%BA%BFt%20k%E1%BA%BF%20data%20model%20MVP%20kh%C3%B4ng%20c%E1%BA%A7n%20DB%20(done).md)
  - [S08 Đánh giá và quyết định nhu cầu database (done).md](./S08%20%C4%90%C3%A1nh%20gi%C3%A1%20v%C3%A0%20quy%E1%BA%BFt%20%C4%91%E1%BB%8Bnh%20nhu%20c%E1%BA%A7u%20database%20(done).md)
  - [S09 Thiết kế ERD database dự phòng (done).md](./S09%20Thi%E1%BA%BFt%20k%E1%BA%BF%20ERD%20database%20d%E1%BB%B1%20ph%C3%B2ng%20(done).md)
  - [S10 Thiết kế schema vật lý và phương án migration DB (done).md](./S10%20Thi%E1%BA%BFt%20k%E1%BA%BF%20schema%20v%E1%BA%ADt%20l%C3%BD%20v%C3%A0%20ph%C6%B0%C6%A1ng%20%C3%A1n%20migration%20DB%20(done).md)
  - [S11 Thiết kế service interface, error model và API contract (done).md](./S11%20Thi%E1%BA%BFt%20k%E1%BA%BF%20service%20interface%2C%20error%20model%20v%C3%A0%20API%20contract%20(done).md)
  - [S12 Thiết kế route, điều hướng và SEO (done).md](./S12%20Thi%E1%BA%BFt%20k%E1%BA%BF%20route%2C%20%C4%91i%E1%BB%81u%20h%C6%B0%E1%BB%9Bng%20v%C3%A0%20SEO%20(done).md)
  - [S13 Thiết kế clock, render, state và cache (done).md](./S13%20Thi%E1%BA%BFt%20k%E1%BA%BF%20clock%2C%20render%2C%20state%20v%C3%A0%20cache%20(done).md)
  - [S14 Thiết kế bảo mật, privacy và vận hành (done).md](./S14%20Thi%E1%BA%BFt%20k%E1%BA%BF%20b%E1%BA%A3o%20m%E1%BA%ADt%2C%20privacy%20v%C3%A0%20v%E1%BA%ADn%20h%C3%A0nh%20(done).md)
  - [S15 Nghiệm thu System Design (done).md](./S15%20Nghi%E1%BB%87m%20thu%20System%20Design%20(done).md)
  - [U01 Thiết kế sitemap và user flows (done).md](./U01%20Thi%E1%BA%BFt%20k%E1%BA%BF%20sitemap%20v%C3%A0%20user%20flows%20(done).md)
  - [U02 Thiết kế nhận diện và design tokens (done).md](./U02%20Thi%E1%BA%BFt%20k%E1%BA%BF%20nh%E1%BA%ADn%20di%E1%BB%87n%20v%C3%A0%20design%20tokens%20(done).md)
  - [U03 Thiết kế App Shell và component shared (done).md](./U03%20Thi%E1%BA%BFt%20k%E1%BA%BF%20App%20Shell%20v%C3%A0%20component%20shared%20(done).md)
  - [U04 Thiết kế SCR-01 Trang chủ Hôm nay (done).md](./U04%20Thi%E1%BA%BFt%20k%E1%BA%BF%20SCR-01%20Trang%20ch%E1%BB%A7%20H%C3%B4m%20nay%20(done).md)
  - [U05 Thiết kế SCR-02 Lịch ngày (done).md](./U05%20Thi%E1%BA%BFt%20k%E1%BA%BF%20SCR-02%20L%E1%BB%8Bch%20ng%C3%A0y%20(done).md)
  - [U06 Thiết kế SCR-03 Lịch tháng (done).md](./U06%20Thi%E1%BA%BFt%20k%E1%BA%BF%20SCR-03%20L%E1%BB%8Bch%20th%C3%A1ng%20(done).md)
  - [U07 Thiết kế SCR-04 Lịch năm (done).md](./U07%20Thi%E1%BA%BFt%20k%E1%BA%BF%20SCR-04%20L%E1%BB%8Bch%20n%C4%83m%20(done).md)
  - [U08 Thiết kế SCR-05 Đổi ngày âm dương (done).md](./U08%20Thi%E1%BA%BFt%20k%E1%BA%BF%20SCR-05%20%C4%90%E1%BB%95i%20ng%C3%A0y%20%C3%A2m%20d%C6%B0%C6%A1ng%20(done).md)
  - [U09 Thiết kế SCR-06 Ngày lễ (done).md](./U09%20Thi%E1%BA%BFt%20k%E1%BA%BF%20SCR-06%20Ng%C3%A0y%20l%E1%BB%85%20(done).md)
  - [U10 Thiết kế SCR-07 Giới thiệu, nguồn, chính sách và lỗi (done).md](./U10%20Thi%E1%BA%BFt%20k%E1%BA%BF%20SCR-07%20Gi%E1%BB%9Bi%20thi%E1%BB%87u%2C%20ngu%E1%BB%93n%2C%20ch%C3%ADnh%20s%C3%A1ch%20v%C3%A0%20l%E1%BB%97i%20(done).md)
  - [U11 Thiết kế responsive, accessibility và state matrix (done).md](./U11%20Thi%E1%BA%BFt%20k%E1%BA%BF%20responsive%2C%20accessibility%20v%C3%A0%20state%20matrix%20(done).md)
  - [U12 Tạo prototype tương tác UI-UX (done).md](./U12%20T%E1%BA%A1o%20prototype%20t%C6%B0%C6%A1ng%20t%C3%A1c%20UI-UX%20(done).md)
  - [U13 Review chất lượng mockup và duyệt UI-UX (done).md](./U13%20Review%20ch%E1%BA%A5t%20l%C6%B0%E1%BB%A3ng%20mockup%20v%C3%A0%20duy%E1%BB%87t%20UI-UX%20(done).md)
  - [G01 Thiết kế test plan và ma trận nghiệm thu (done).md](./G01%20Thi%E1%BA%BFt%20k%E1%BA%BF%20test%20plan%20v%C3%A0%20ma%20tr%E1%BA%ADn%20nghi%E1%BB%87m%20thu%20(done).md)
  - [G02 Design Gate – phê duyệt trước code (done).md](./G02%20Design%20Gate%20%E2%80%93%20ph%C3%AA%20duy%E1%BB%87t%20tr%C6%B0%E1%BB%9Bc%20code%20(done).md)
  - [F01 Khởi tạo repository và workspace (done).md](./F01%20Kh%E1%BB%9Fi%20t%E1%BA%A1o%20repository%20v%C3%A0%20workspace%20(done).md)
  - [F02 Thiết lập code quality và test infrastructure (done).md](./F02%20Thi%E1%BA%BFt%20l%E1%BA%ADp%20code%20quality%20v%C3%A0%20test%20infrastructure%20(done).md)
  - [F03 Thiết lập schema và dữ liệu nguồn MVP (done).md](./F03%20Thi%E1%BA%BFt%20l%E1%BA%ADp%20schema%20v%C3%A0%20d%E1%BB%AF%20li%E1%BB%87u%20ngu%E1%BB%93n%20MVP%20(done).md)
  - [F04 Thiết lập môi trường và rule AI triển khai (done).md](./F04%20Thi%E1%BA%BFt%20l%E1%BA%ADp%20m%C3%B4i%20tr%C6%B0%E1%BB%9Dng%20v%C3%A0%20rule%20AI%20tri%E1%BB%83n%20khai%20(done).md)
- `inprogress`: *(Chưa có — hoàn tất Phase F `4/4`, sẵn sàng khởi chạy `C01`)*
- `open`: `C01` – `X11` (53 task còn lại)
