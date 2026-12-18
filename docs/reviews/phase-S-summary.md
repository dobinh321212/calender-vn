# Báo cáo Tổng hợp Phase S — System Design, Calendar Rules & Database Design

- **Ngày lập:** 2026-12-18
- **Mục tiêu Phase S:** Hoàn thiện toàn bộ thiết kế kiến trúc hệ thống, thuật toán & quy ước lịch Việt Nam, data model, ERD & physical schema MySQL 8.x + Prisma, service/API contracts (OpenAPI 3.0.3), routing/SEO, clock/render/cache, và bảo mật/privacy/vận hành trước khi qua UI/UX & Design Gate `G02`.
- **Trạng thái Phase S:** **`S01`–`S14` đã `DONE`; `S15` (Exit Gate Phase S) đã đạt Reviewer Agent `APPROVED` (vòng 1/3) và đang chờ Chủ dự án phê duyệt Exit Gate `S15`.**
- **Ràng buộc thực thi:** **0** source code (`apps/`, `packages/`), **0** `prisma/schema.prisma`, **0** `Dockerfile` và **0** DB thật được tạo (tuân thủ trước `G02`).

---

## 1. Tổng hợp Tiến độ 15 Task trong Phase S

| Task ID | Tiêu đề | Trạng thái | Reviewer / Gate | Tài liệu Đầu ra Chính |
|---|---|---|---|---|
| `S01` | Khảo sát nguồn lịch âm Việt Nam & license | `DONE` | Reviewer `78a32666` (`APPROVED` 1/3) | [lunar-calendar-sources.md](../research/lunar-calendar-sources.md) |
| `S02` | Chốt phạm vi năm, timezone & nguyên tắc ngày dân dụng | `DONE` | Reviewer `89d3a2d8` (`APPROVED` 1/3) | [ADR-005-006-007.md](../adr/ADR-005-006-007.md), [03-calendar-rules.md](../03-calendar-rules.md) |
| `S03` | Đặc tả Calendar Engine & fixture plan | `DONE` | Reviewer `adbcbbf7` (`APPROVED` 1/3) | [calendar-engine.md](../design/calendar-engine.md), [fixture-manifest.md](../research/fixture-manifest.md) |
| `S04` | Đặc tả Can Chi, tiết khí & giờ hoàng đạo (`FR-07`) | `DONE` | Reviewer `afd7067a` (`APPROVED` 1/3) | [cultural-rules.md](../design/cultural-rules.md), [ADR-008.md](../adr/ADR-008.md) |
| `S05` | Thiết kế nguồn dữ liệu ngày lễ, quy tắc & cập nhật | `DONE` | Reviewer `f47e67be` (`APPROVED` 1/3) | [holiday-rules.md](../design/holiday-rules.md), [ADR-014.md](../adr/ADR-014.md) |
| `S06` | Thiết kế kiến trúc tổng thể | `DONE` | Reviewer `b0cd8cc6` (`APPROVED` 1/3) | [01-system-design.md](../01-system-design.md), [ADR-003-004.md](../adr/ADR-003-004.md) |
| `S07` | Thiết kế data model MVP & data dictionary | `DONE` | Reviewer `50fa8e47` (`APPROVED` 1/3) | [data-model.md](../design/data-model.md), [data-dictionary.md](../design/data-dictionary.md) |
| `S08` | Đánh giá và quyết định nhu cầu database *(Gate `S08`)* | `DONE` | **Chủ dự án duyệt Chế độ B** + Reviewer `c6068cc9` (`APPROVED`) | [ADR-DB-001.md](../adr/ADR-DB-001.md) |
| `S09` | Thiết kế ERD database (`P0` & `P1`/`P2`) | `DONE` | Reviewer `f09c1b97` (`APPROVED` 1/3) | [database-erd.md](../design/database-erd.md) |
| `S10` | Thiết kế schema vật lý MySQL 8.x & migration | `DONE` | Reviewer `8e26028d` (`APPROVED` 1/3) | [database-physical-design.md](../design/database-physical-design.md) |
| `S11` | Thiết kế service interface, error model & API contract | `DONE` | Reviewer `fcb09087` (`APPROVED` 1/3) | [interfaces.md](../design/interfaces.md), [calendar-v1.yaml](../../contracts/openapi/calendar-v1.yaml) |
| `S12` | Thiết kế route, điều hướng & SEO | `DONE` | Reviewer `3e5ab7f2` (`APPROVED` 1/3) | [routing-seo.md](../design/routing-seo.md) |
| `S13` | Thiết kế clock, render, state & cache | `DONE` | Reviewer `d6b0af2f` (`APPROVED` 1/3) | [render-cache.md](../design/render-cache.md) |
| `S14` | Thiết kế bảo mật, privacy & vận hành | `DONE` | Reviewer `7ce28c8f` (`APPROVED` 1/3) | [security-operations.md](../design/security-operations.md) |
| `S15` | Nghiệm thu System Design *(Exit Gate)* | **`IN_REVIEW`** *(Chờ Chủ dự án duyệt)* | Reviewer `4fce1ef2` (`APPROVED` 1/3) | [system-design-review.md](./system-design-review.md), [docs/adr/index.md](../adr/index.md) |

---

## 2. Kết quả & Bằng chứng Kiểm tra Độc lập Toàn Phase S

- **15/15 task** đều được kiểm định độc lập bởi **Reviewer Agent** (`APPROVED` ngay ở vòng 1/3).
- **Kiểm tra định lượng & tự động:**
  - `18/18` ADR và `48/48` quyết định con (`D-S02-01`..`D-S14-05`) được lập chỉ mục đầy đủ tại [docs/adr/index.md](../adr/index.md), không tự mặc định duyệt các mục `Proposed`/`TBD`.
  - `22` sơ đồ Mermaid trên `11` tài liệu, `0` liên kết markdown bị gãy trên `23` file Phase S & ADR.
  - Hợp đồng API [calendar-v1.yaml](../../contracts/openapi/calendar-v1.yaml) (`OpenAPI 3.0.3`, `10` paths, `41` schemas, `131/131` `$ref` hợp lệ, `71/71` examples pass JSON Schema).
  - JSON Schema Draft 2020-12 (`manifest`, `sources`, `holiday-rules`) và XML `<sitemapindex>` kiểm tra hợp lệ; dọn dẹp file trùng `TASK/S08...md` (`DEF-S15-09`).

---

## 3. Các Quyết định Cần Chủ Dự Án Phê Duyệt tại Exit Gate `S15` (Chi tiết tại [system-design-review.md §4 & §6](./system-design-review.md))

Để đóng **`S15` `DONE`** và chuyển sang **Phase U (`U01`–`U13`)**, đề nghị Chủ dự án xác nhận 4 nhóm quyết định (`BLK-S15-01`..`07`):

1. **Dải năm & Phương pháp Âm lịch (`BLK-S15-01`, `BLK-S15-02`):**
   - Chọn dải **`1901–2100` (Phương án A — 200 năm)** *(khuyến nghị vì khớp đồng thời 2 nguồn NASA + HKO)* hay `1900–2100` (B) / `1976–2100` (C)? *(Chỉ công bố dải nào pass 100% fixture ở `C03`–`Q01`).*
   - Đồng ý quy ước **hồi tố `UTC+7` trước 1975** kèm giải thích minh bạch tại `/gioi-thieu`?
   - Chọn **`astronomy-engine` (`MIT`, Phương án 4B)** sau port `AstronomyProvider` *(khuyến nghị)* hay tự cài đặt 100% Meeus (`4A`)?
2. **Phạm vi & Quy ước `FR-07` (`BLK-S15-03`):**
   - Chọn Can Chi **Hệ A (`vn-canchi-tet-lunar-v1` — theo Tết Âm & tháng âm)** *(khuyến nghị)* hay Hệ B (theo Lập Xuân & tiết khí)?
   - Chọn Giờ Tý **H1 (`Civil-day Lookup` 13 segments)** *(khuyến nghị)* hay H2 (Next-day Dạ Tý)?
   - Đồng ý lộ trình bật `solarTerm` + `canChi` + `auspiciousHours` sau khi pass `C07`–`C09` (mặc định giữ `unavailable` cho phần chưa đạt)?
3. **Ngày lễ `FR-06` (`BLK-S15-04`):**
   - Duyệt mô hình BLLĐ 2019 + `HolidayOverride` `chinhphu.vn`, Mùng 1/Rằm `lunar-monthly` (`monthly-observance`), hiển thị `annotate-swap` (`isOfficialDayOff: false`), và biên tập 15–25 mốc `commemoration`/`tradition` chốt danh sách trước `F03`?
4. **Kiến trúc, DB vật lý, API, SEO, Cache & Security (`BLK-S15-05`–`07`):**
   - Duyệt toàn bộ thiết kế `S03`–`S14` (Modular Monolith + `packages/calendar-engine` pure TS, 7 bảng `DATA-REF` MySQL 8.x + Prisma, thống nhất 1 đường dẫn nguồn tĩnh **`apps/web/data/calendar/`**, OpenAPI `v1`, `404` Out-of-Range SSR, `/ngay-le` canonical `/ngay-le/{currentVnYear}`, SEO chọn lọc 6 tầng, Cache nửa đêm VN + LKG `15 phút` + `/healthz` `degraded`, Rate limit 2 tầng, tách quyền `lichviet_ro`/`lichviet_migrator`) và ghi nhận `DEF-S15-01`..`08` chuyển tiếp đúng mốc?

> Sau khi Chủ dự án duyệt Exit Gate `S15`, Coordinator sẽ cập nhật `S15` → `DONE` (`S15 Nghiệm thu System Design (done).md`), đồng bộ `decision-log.md` và mở **Phase U (`U01`–`U13`)** (lưu ý: theo quy tắc dự án, đến các task tạo ảnh/UI như `U02`, `U04`–`U10`, AI sẽ dừng hỏi và cung cấp prompt để bạn tạo/duyệt design).
