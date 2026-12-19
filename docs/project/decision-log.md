# Decision Log, Danh sách Câu hỏi Mở & Blockers — Lịch Việt

- **Task ID:** `G02 (DONE)` *(Design Gate `G02` đã được Chủ dự án chính thức phê duyệt ngày `2026-12-18`, hoàn tất `34/34` task thiết kế `A01`–`G02` và mở khóa Phase F — tham chiếu đầy đủ tại [docs/adr/index.md](../adr/index.md) và [docs/reviews/design-gate.md](../reviews/design-gate.md))*
- **Ngày cập nhật:** 2026-12-18
- **Nguyên tắc:** Không tự mặc định `Accepted` cho các đề xuất (`Proposed`) hoặc câu hỏi mở (`TBD`). Chỉ các nội dung đã được Chủ dự án phê duyệt tường minh (tại Review `A01`, `MASTER_DESIGN.md` v1.2, Exit Gate `A04`, Gate `S08`, Exit Gate `S15`, Exit Gate `U13`, và **Design Gate `G02`**) mới ghi `Accepted`. Các gate kiểm chứng dữ liệu (`C03`–`C09`, `C12`, `Q01`) và hạ tầng phát hành (`Q09`, `R01`, `R03`, `R05`) vẫn giữ nguyên điều kiện nghiệm thu độc lập.
- **Tài liệu liên quan:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2, §18–§19, §23)
  - [00-product-brief.md](../00-product-brief.md) (`A01`)
  - [traceability.md](../requirements/traceability.md) (`A03`)
  - [ADR-001-002-016.md](../adr/ADR-001-002-016.md) (`A04`) · [ADR-DB-001.md](../adr/ADR-DB-001.md) (`S08`)
  - [04-testing-and-release.md](../04-testing-and-release.md) & [test/traceability.md](../test/traceability.md) (`G01`)
  - [design-gate.md](../reviews/design-gate.md) & [phase-G-summary.md](../reviews/phase-G-summary.md) (`G02` — `IN_REVIEW`)
  - [workflow.md](./workflow.md) (`A02`)

---

## 1. Bảng Trạng thái Quyết định Kiến trúc & Sản phẩm (`ADR-001` – `ADR-016`, `ADR-DB-001`, `ADR-API-001`)

| Mã ADR | Chủ đề | Phần đã chốt (`Accepted`) | Phần chờ duyệt / chưa chốt (`Proposed` / `TBD`) | Trạng thái tổng thể | Owner | Mốc chốt |
|---|---|---|---|---|---|---|
| `ADR-001` | Web-first, trì hoãn Native Mobile | Web responsive (`360px`–`1440px+`); chưa làm native app (`P3`/`X10`). | — | `Accepted` *(tại `A01`)* | Chủ dự án | `A01` (Đã xong) |
| `ADR-002` | Bản chất Lịch Vạn Niên & Scope | Thuần Lịch Vạn Niên Việt Nam; loại trừ todo/meeting/habit; việc nên làm/kiêng kỵ & Dark Mode chuyển `P1`. | — | `Accepted` *(tại `A01`)* | Chủ dự án | `A01` (Đã xong) |
| `ADR-003` | Kiến trúc Next.js + TS + MySQL | Chốt **Next.js Full-stack + TypeScript strict + MySQL**, **Docker-first** (`A01`, `A04`); chốt kiến trúc **Modular Monolith** & **Hybrid Render**, không Redis/queue/CMS/auth ở MVP (`S15`). | Pin phiên bản thư viện hỗ trợ (`Prisma`, `Zod`, `Tailwind`, `shadcn/ui`, `Vitest`, `Playwright`, `pnpm`) thực hiện tại `F01` (`TBD-10`). | `Accepted` *(kiến trúc)* / `TBD-10` *(pin `F01`)* | System Designer + Chủ dự án | `S15` *(Đã xong)*; `F01` |
| `ADR-004` | Pure TS Calendar Engine & Service | Tách `packages/calendar-engine` Pure TypeScript; SSR & `/api/v1` dùng chung `CalendarService`; ưu tiên `INVALID_DATE` trước `OUT_OF_SUPPORTED_RANGE`; cấm duplicate logic ở client (`S15`). | — | `Accepted` *(tại `S15`)* | System Designer + Chủ dự án | `S15` *(Đã xong)* |
| `ADR-005` | Múi giờ, Civil Date & Tuần | Múi giờ `Asia/Ho_Chi_Minh` (`UTC+7`), tuần **Thứ Hai** (`A01`); thuần civil date + `ClockAdapter`, hồi tố `UTC+7` trước `1975` kèm ghi rõ là quy ước tính toán không cam kết tái hiện lịch sử (`S15`). | — | `Accepted` *(tại `A01` & `S15`)* | System Designer + Chủ dự án | `S15` *(Đã xong)* |
| `ADR-006` | Phạm vi năm hỗ trợ | Mục tiêu Phương án A **`1901–2100`**, chính sách `Solar-Bounded ±2`, nguyên tắc **chỉ công bố phạm vi đã kiểm chứng** độc lập (tháng nhuận, giao năm, nửa đêm, 2 đầu phạm vi) (`A01`, `S15`). | `verifiedSolarRange` thực tế khóa sau khi pass fixture độc lập tại `C03`–`C05` & `Q01`. | `Accepted` *(chính sách `A`)* / `TBD` *(khóa `Q01`)* | System Designer + Chủ dự án | `S15` *(Đã xong)*; `C03`–`C05`, `Q01` |
| `ADR-007` | Thuật toán âm lịch, Nguồn & Fixture | Chọn **`astronomy-engine` (`4B`)** qua `AstronomyProvider` + Clean-room Pure TS + đối chiếu 3 lớp (`S15`). | Pin phiên bản thư viện, lưu license tại `F01`/`C01`; kiểm chứng độc lập đầy đủ tại `C03`–`C05` & `Q01`. | `Accepted` *(kiến trúc `4B`)* / Gate `C03`–`C05` | System Designer + Chủ dự án | `S15` *(Đã xong)*; `F01`/`C01`, `C03`–`C05` |
| `ADR-008` | Quy ước & Provenance `FR-07` | Việc nên làm/kiêng kỵ sang `P1` (`A01`); chốt Can Chi **Hệ A (`vn-canchi-tet-lunar-v1`)**, Giờ Tý **H1 (`13` segments)**, lộ trình `solarTerm` + `canChi` + `auspiciousHours`, giữ **`unavailable`** cho từng thành phần chưa đạt gate (`S15`). | Nghiệm thu fixture độc lập từng thành phần tại `C07`–`C09` trước khi bật `verified`. | `Accepted` *(quy ước & lộ trình)* / Gate `C07`–`C09` | System Designer + Chủ dự án | `S15` *(Đã xong)*; `C07`–`C09` |
| `ADR-009` | Giao diện, Palette & Typography | Light Mode `P0`, Dark Mode & cỡ chữ `P1` (`A01`); self-host font (`next/font`, `S15`); chốt khóa **UI Design System v1.0 (`Modern Vietnamese Calendar`)**, palette đỏ son/kem (`#A52B33`/`#F8F5EF`/`#7B5822`), `Be Vietnam Pro`, logo `AST-BRAND-01`, `18` mockup & prototype (`U02` & `U13`). | — | **`Accepted`** *(tại `U02` & `U13`)* | UI/UX Designer + Chủ dự án | `U02`, `U13` *(Đã xong)* |
| `ADR-010` | Canonical URL, Render & Cache | Home `/` theo giờ VN (`A01`); `404` Out-of-Range SSR, `/ngay-le` `200 OK` canonical `/ngay-le/{currentVnYear}`, `308`/`307`, Cache 3 tầng theo `rulesVersion` + `safeSecondsUntilVnMidnight` + LKG tối đa `15 phút` chỉ dùng snapshot hợp lệ (`S15`). | — | `Accepted` *(tại `S15`)* | System Designer + Chủ dự án | `S15` *(Đã xong)* |
| `ADR-011` | Tuần Thứ Hai & Selected Day | Tuần bắt đầu **Thứ Hai** (`A01`); đổi tháng trên `SCR-03` reset `selectedDay = 1` (trừ `Hôm nay`), đồng bộ `?day=DD` bằng `router.replace` (`U13`). | — | **`Accepted`** *(tại `A01` & `U13`)* | UI/UX Designer + Chủ dự án | `U06`, `U13` *(Đã xong)* |
| `ADR-012` | Chính sách SEO Index | **SEO có chọn lọc 6 tầng** + `/sitemap.xml` Sitemap Index + `SITE_URL` env; không tạo trang SEO rỗng (`A01`, `A04`, `S15`). | — | `Accepted` *(tại `S15`)* | System Designer + Chủ dự án | `S15` *(Đã xong)* |
| `ADR-013` | Hosting, Domain, Ngân sách & CI | Chốt **VPS + Docker + Nginx**, **Docker-first** (`A04`) & bảo vệ Staging Edge Auth + 4 lớp `noindex` (`S15`). | Domain chính thức, cấu hình VPS/ngân sách cụ thể & CI/CD chốt trước deploy (`R01`, `R03`, `R05`). | `Accepted` *(VPS+Docker & Staging)* / `TBD` *(domain & chi phí)* | Chủ dự án + DevOps/Architect | `S15` *(Staging)*; `R01`, `R05` |
| `ADR-014` | Nguồn Ngày lễ & Lịch nghỉ | Tách 3 nhóm (`A01`, `A03`); chốt `HolidayOverride` `chinhphu.vn`, `monthly-observance` (Mùng 1/Rằm), `annotate-swap`, `15–25` mốc văn hóa, kiểm tra hiệu lực/năm/đối tượng, cấm suy đoán tương lai hay hồi tố luật (`S15`). | Danh mục `15–25` mốc chi tiết & nguồn văn bản cụ thể hoàn tất và kiểm định tại `F03`. | `Accepted` *(mô hình & chính sách)* / `F03` *(dữ liệu)* | System Designer + Chủ dự án | `S15` *(Đã xong)*; `F03` |
| `ADR-015` | Tên sản phẩm & Nhận diện | Tên chính thức là **Lịch Việt** (`Accepted` tại `A01`); logo `AST-BRAND-01` & bộ nhận diện `Modern Vietnamese Calendar` (`Accepted` tại `U02`/`U13`). | Domain chính thức `SITE_URL` (`TBD-01` / `DEF-U13-01`). | `Accepted` *(tên, logo, nhận diện)* / `TBD` *(domain `R01`)* | Chủ dự án | `U02`, `U13` *(Đã xong)*; `R01` |
| `ADR-016` | Release Policy & Thiếu dữ liệu `FR-07` | **Phương án A** + tách `DATA-CORE`/`DATA-CULT` + disclaimer (`A04`); giữ `unavailable` từng thành phần `FR-07` cho tới khi pass gate (`S15`). | Kiểm chứng fixture độc lập của từng mục `FR-07` (`C07`–`C09`). | **`Accepted`** *(tại `A04` & `S15`)* | **Chủ dự án** | `A04`, `S15` *(Đã duyệt)*; `C07`–`C09` |
| `ADR-DB-001` | Thiết kế Lưu trữ MySQL | **Chế độ B (`S08`):** **MySQL 8.x + Prisma** cho 7 bảng `DATA-REF`; nguồn JSON chuẩn **`apps/web/data/calendar/`** (`S15`); physical schema, index, `CHECK`, `lichviet_ro`/`lichviet_migrator`, backup/rollback (`S10`, `S15`). | Pin version MySQL 8.x & Prisma cụ thể tại `F01`; tạo migration & seed tại `F01`/`F03` sau `G02`. | **`Accepted`** *(Chế độ B `S08` & thiết kế `S15`)* / `TBD` *(pin `F01`)* | System Designer + Chủ dự án | `S08`, `S15` *(Đã xong)*; `F01`, `F03` |
| `ADR-API-001` | Route Handlers `/api/v1` | `/api/v1` same-origin (`P0`), OpenAPI 3.0.3 (`10` paths, `41` schemas), `{ data, meta }`, `isLeapMonth=0\|1`, Rate Limit 2 tầng, `/healthz` `200 degraded` trong LKG `15 phút` vs `503` (`A01`, `S15`). | — | **`Accepted`** *(tại `S15`)* | System Designer + Chủ dự án | `S15` *(Đã xong)* |

---

## 2. Danh sách Blockers & Câu hỏi Mở (`TBD-01` – `TBD-10`) có Owner Rõ ràng

> Mọi blocker và câu hỏi mở từ [traceability.md §5](../requirements/traceability.md) được theo dõi tại đây để bảo đảm **không có mục nào bị bỏ sót hoặc tự duyệt ngầm**.

| ID | Nội dung Blocker / Câu hỏi mở | Mức độ / Ảnh hưởng | Trạng thái | Owner chịu trách nhiệm | Mốc phải giải quyết | Điều kiện gỡ Block |
|---|---|---|---|---|---|---|
| `BLK-01` (`TBD-03` / `ADR-016`) | **Chính sách phát hành `FR-07` khi thiếu nguồn:** Chủ dự án đã phê duyệt **Phương án A** (phát hành lõi MVP khi đạt AC; các thành phần `FR-07` chỉ hiển thị khi đạt điều kiện xác minh riêng, thiếu trả `unavailable`). | Đã chốt hướng xử lý tại `A04` | **`Resolved` (`Accepted` tại `A04`)** | **Chủ dự án** | `A04` *(Đã xong)* | Đã duyệt Phương án A, tách `DATA-CORE`/`DATA-CULT`, disclaimer và SEO chọn lọc. |
| `BLK-02` (`TBD-02` / `ADR-007`, `ADR-006`) | **Nguồn thuật toán âm lịch Việt Nam, license & phạm vi năm:** Đã chốt Phương án A (`1901–2100`), hồi tố `UTC+7`, chọn `astronomy-engine` (`4B`) qua `AstronomyProvider` tại `S15`. | Thiết kế đã chốt; còn bước pin version/license tại `F01`/`C01` & kiểm chứng độc lập `C03`–`C05`/`Q01`. | **`Policy Resolved at S15`** *(Verify gate `C03`–`C05`)* | **System Designer / Developer** *(pin & verify)* + **Chủ dự án** *(đã chốt)* | `S15` *(Đã chốt)*; **`C03`–`C05`**, **`Q01`** | Chỉ công bố `verifiedSolarRange` đã pass đối chiếu độc lập (bao gồm tháng nhuận, giao năm, biên nửa đêm & 2 đầu phạm vi). |
| `BLK-03` (`TBD-03` / `ADR-008`) | **Quy ước chi tiết `FR-07`:** Đã chốt Can Chi Hệ A (`vn-canchi-tet-lunar-v1`), Giờ Tý `H1` (`13` segments), lộ trình `solarTerm` + `canChi` + `auspiciousHours` tại `S15`. | Giữ **`unavailable`** cho từng thành phần cho đến khi pass gate fixture độc lập `C07`–`C09`. | **`Policy Resolved at S15`** *(Verify gate `C07`–`C09`)* | **System Designer / Developer** *(fixture `C07`–`C09`)* + **Chủ dự án** *(đã chốt)* | `S15` *(Đã chốt)*; **`C07`–`C09`** | Hoàn thành kiểm chứng fixture độc lập cho từng thành phần trước khi chuyển từ `unavailable` sang `verified`. |
| `BLK-04` (`TBD-07` / `ADR-014`) | **Nguồn ngày lễ & lịch nghỉ hằng năm:** Đã chốt BLLĐ 2019 + `HolidayOverride` `chinhphu.vn`, `monthly-observance`, `annotate-swap`, hướng biên tập `15–25` mốc văn hóa tại `S15`. | Phải kiểm tra hiệu lực văn bản, năm/đối tượng áp dụng; không đánh đồng hoán đổi/kỷ niệm/nghỉ lễ; không suy đoán tương lai hay hồi tố luật; chốt danh sách ở `F03`. | **`Policy Resolved at S15`** *(Data seed `F03`)* | **System Designer / Developer** *(seed `F03`)* + **Chủ dự án** *(đã chốt)* | `S15` *(Đã chốt)*; **`F03`** | Đóng gói và kiểm định `apps/web/data/calendar/` + migration/seed `F03` theo đúng 4 nguyên tắc pháp lý đã duyệt. |
| `TBD-01` (`ADR-015`) | **Domain chính thức (`SITE_URL`):** Tên `Lịch Việt` (`A01`), logo `AST-BRAND-01` & nhận diện `Modern Vietnamese Calendar` (`U02`/`U13`) đã `Accepted`; chỉ còn chốt domain chính thức. | Ảnh hưởng SEO canonical, sitemap, cấu hình deploy | `Accepted` *(tên, logo, nhận diện)* / `TBD` *(domain `R01`)* | **Chủ dự án** *(chốt domain)* + **DevOps** | `R01`, `R05` | Chủ dự án chốt domain dự kiến trước Staging/Prod (`R01`). |
| `TBD-04` (`ADR-011`) | **Hành vi `selected day` khi chuyển tháng trên `SCR-03`:** Đặt về ngày `1` (trừ `Hôm nay` chọn đúng ngày hiện tại), đồng bộ `?day=DD` bằng `router.replace`. | Đã chốt tại `U13` | **`Resolved at U13`** | **UI/UX Designer** + **Chủ dự án** | `U13` *(Đã xong)* | Đã duyệt trong `docs/reviews/ui-ux-review.md` (`BLK-U13-02`) và prototype `U12`. |
| `TBD-05` | **Canonical của route `/ngay-le` (không có `/YYYY`):** Canonical trỏ về `/ngay-le/{currentVnYear}`, trả `200 OK`, `noindex, follow` (`D-S12-03`). | Đã chốt tại `S12` & `S15` | **`Resolved at S15`** | **System Designer** | `S15` *(Đã xong)* | Đã duyệt trong `docs/design/routing-seo.md` và Exit Gate `S15`. |
| `TBD-06` (`ADR-012`) | **Phạm vi SEO index có chọn lọc:** Chốt ma trận 6 tầng + `/sitemap.xml` Sitemap Index (`D-S12-04`). | Đã chốt tại `S12` & `S15` | **`Resolved at S15`** | **System Designer** *(đề xuất)* + **Chủ dự án** *(đã duyệt)* | `S15` *(Đã xong)* | Đã duyệt trong `docs/design/routing-seo.md` và Exit Gate `S15`. |
| `TBD-08` | **Cơ chế cập nhật qua nửa đêm `00:00` `Asia/Ho_Chi_Minh` trên `/`:** `ClockAdapter` (`Intl.DateTimeFormat`) + `safeEdgeTtl` + client timer/focus sync (`D-S13-01`). | Đã chốt tại `S13` & `S15` | **`Resolved at S15`** | **System Designer** | `S15` *(Đã xong)* | Đã duyệt trong `docs/design/render-cache.md` và Exit Gate `S15`. |
| `TBD-09` | **Kênh liên hệ / báo lỗi dữ liệu trên `SCR-07` & Footer:** Đã chốt hướng dùng **email hỗ trợ** tại Footer & `SCR-07` (`A04`); địa chỉ email cụ thể chốt sau. | Ảnh hưởng `SCR-00`, `SCR-07`, `NFR-12` | `Accepted` *(kênh email)* / `TBD` *(địa chỉ cụ thể)* | **Chủ dự án** *(cung cấp địa chỉ)* + **UI/UX Designer** *(spec `U10`)* | `U10`, `R01` | Chủ dự án cung cấp địa chỉ email hỗ trợ chính thức trước phát hành. |
| `TBD-10` (`ADR-003`, `ADR-013`) | **Thư viện hỗ trợ (`Prisma`, `Tailwind`, `shadcn/ui`, `Zod`, `Vitest`, `Playwright`, `pnpm`) & Hosting:** Đã chốt **VPS + Docker + Nginx**, **Docker-first** (`A04`) & kiến trúc `S06`/`S10` (`S15`); pin version thư viện tại `F01`, ngân sách/VPS tại `R01`/`R05`. | Ảnh hưởng `F01`, `R01`, `R05` | `Accepted` *(VPS+Docker+Nginx & kiến trúc)* / `TBD` *(pin `F01` & ngân sách `R01`)* | **System Designer** *(pin `F01`)* + **Chủ dự án** *(ngân sách & deploy)* | `F01`, `R01`, `R05` | Pin version tại `F01`; Chủ dự án duyệt ngân sách & cấu hình VPS tại `R01`/`R05`. |

---

## 3. Tóm tắt Phân tầng Phạm vi (`P0` / `P0*` / `P1` / `P2` / `P3`) để Kiểm soát Scope

| Tầng ưu tiên | Trạng thái Scope | Nội dung tóm tắt | Điều kiện mở khóa |
|---|---|---|---|
| **`P0` (MVP Core)** | `Accepted` *(tại `A01`)* | `FR-01`–`FR-06`, `FR-12` (Light Mode), `SCR-00`–`SCR-07`, `/api/v1/calendar/*` (same-origin), `/healthz`, Next.js Full-stack + TypeScript strict + MySQL + Docker-first. | Qua các Design Gates (`A04` → `S15` → `U13` → `G02`) mới bắt đầu code (`F01`+). |
| **`P0*` (Có điều kiện)** | `Accepted` *(Phương án A tại `A04`)* | `FR-07`: Can Chi năm/tháng/ngày, Tiết khí, 12 Giờ Hoàng đạo/Hắc đạo. | Đạt đủ 4 điều kiện `FR-07 Data Source Gate`; nếu thiếu nguồn áp dụng fallback `unavailable` (đã duyệt Phương án A tại `A04`). |
| **`P1` (Post-MVP Đợt 1)** | `Accepted` loại khỏi MVP (`X01`–`X04`) | Việc nên làm / kiêng kỵ (`FR-08`), Xem ngày tốt theo mục đích (`FR-08`), Đếm ngược (`FR-09`), Văn khấn (`FR-10`), Phong tục (`FR-11`), Dark Mode & Cỡ chữ (`FR-12`). | Hoàn tất MVP (`Q09`/`R05`), có nguồn nội dung/bản quyền hợp lệ và quyết định mở phase mới của Chủ dự án. |
| **`P2` (Post-MVP Đợt 2)** | `Accepted` loại khỏi MVP (`X05`–`X09`) | Thời tiết (`FR-13`), Nhắc lịch (`FR-14`), Tài khoản/CMS/DB mở rộng (`FR-15`), Redis, Queue. | Có ADR mở rộng DB/Auth/Privacy (`X05`–`X07`) được Chủ dự án duyệt. |
| **`P3` (Dài hạn / Ngoài MVP)** | `Accepted` loại khỏi MVP (`X10`–`X11`) | Native Mobile App, Public API bên thứ ba, Trợ lý AI (`FR-16`), Quảng cáo. | Phê duyệt roadmap mới độc lập. |

---

## 4. Kết quả Phê duyệt Exit Gate `A04` (2026-12-17)

Chủ dự án đã chính thức phê duyệt Exit Gate `A04` với các quyết định sau:
1. **`ADR-016` — Phương án A (`Accepted`):** Phát hành lõi MVP khi đạt đầy đủ AC và kiểm chứng dữ liệu; các thành phần `FR-07` chỉ hiển thị khi đạt đủ điều kiện xác minh riêng (thiếu nguồn trả `unavailable`).
2. **Dữ liệu & SEO (`Accepted`):** Tách `DATA-CORE` và `DATA-CULT`, bắt buộc ghi nguồn, disclaimer tham khảo, và áp dụng SEO có chọn lọc (`ADR-012`).
3. **Tên & Kênh liên hệ:** Giữ tên **Lịch Việt** (`Accepted`), domain/logo chốt sau (`TBD-01`); đề xuất **email hỗ trợ** tại Footer & `SCR-07`, địa chỉ email cụ thể chốt sau (`TBD-09`).
4. **Hạ tầng & Kiến trúc:** Chốt **VPS + Docker + Nginx**, **Docker-first** cho dev/test/deploy (`ADR-013`), giữ **Next.js Full-stack + TypeScript + MySQL** (không Laravel).
5. **Quy trình:** Tiếp tục dùng **Developer Agent + Reviewer Agent** review chéo tự động; chưa triển khai production code trước `G02`.

## 5. Kết quả Phê duyệt Gate `S08` — `ADR-DB-001` (`2026-12-18`)

Chủ dự án đã chính thức phê duyệt **Chế độ B** cho `ADR-DB-001` tại Gate `S08`:
1. **Runtime DB MVP:** Sử dụng **MySQL 8.x + Prisma ORM** ngay từ MVP; phiên bản cụ thể tương thích và được hỗ trợ sẽ chọn tại `F01`.
2. **Phạm vi dữ liệu:** Giữ **7 bảng `DATA-REF`** đã đề xuất; **Calendar Engine** tính toán động hoàn toàn, không lưu toàn bộ ngày âm/dương vào SQL.
3. **Nguồn & Audit:** JSON versioned (`apps/web/data/calendar/`, thống nhất tại `S15`) là nguồn import và audit; MySQL là nguồn dữ liệu tham chiếu runtime.
4. **Hạ tầng & Thiết kế:** Áp dụng **Docker-first** cho Next.js và MySQL; thiết kế đầy đủ **migration, seed, index, constraint, backup/restore và rollback snapshot** trong `S09`–`S10`.
5. **Giới hạn phạm vi & Gate:** Chưa triển khai tài khoản, CMS, Redis hoặc queue; chỉ thực hiện System Design (`S09`–`S15`), chưa tạo DB thực tế hay code production trước Design Gate `G02`.

## 6. Kết quả Phê duyệt Exit Gate `S15` (`2026-12-18`)

Chủ dự án đã chính thức phê duyệt **Exit Gate `S15`** với các quyết định sau:
1. **`BLK-S15-01` / `BLK-S15-02` (Dải năm & Phương pháp Âm lịch):**
   - Chọn dải năm **`1901–2100` (Phương án A)** và đồng ý **quy ước hồi tố `UTC+7`**, ghi rõ đây là quy ước tính toán, không cam kết tái hiện lịch sử.
   - Chọn **`astronomy-engine` (Phương án `4B`)** thông qua `AstronomyProvider`; phải **pin phiên bản thư viện và lưu thông tin license** (thực hiện tại `F01`/`C01`).
   - Kiểm chứng độc lập đầy đủ (gồm tháng nhuận, giao năm, biên nửa đêm và hai đầu phạm vi hỗ trợ); **chỉ công bố phạm vi thực tế đã được kiểm chứng**.
2. **`BLK-S15-03` (Quy ước & Lộ trình `FR-07`):**
   - Chọn Can Chi **Hệ A (`vn-canchi-tet-lunar-v1`)** và Giờ Tý **`H1` (`Civil-day Lookup`, `13` segments)**.
   - Đồng ý lộ trình bật `solarTerm`, `canChi`, `auspiciousHours` sau khi pass fixture độc lập (`C07`–`C09`); giữ **`unavailable`** cho từng thành phần chưa đạt gate.
3. **`BLK-S15-04` (Ngày lễ & Quy tắc Dữ liệu `FR-06`):**
   - Đồng ý thiết kế `HolidayOverride`, `monthly-observance` (Mùng 1/Rằm), `annotate-swap`, và hướng biên tập `15–25` mốc văn hóa (chốt danh sách ở `F03`).
   - Bắt buộc kiểm tra hiệu lực văn bản, năm áp dụng và đối tượng áp dụng; không đánh đồng ngày hoán đổi, ngày kỷ niệm và ngày nghỉ lễ theo luật; không suy đoán lịch nghỉ tương lai hoặc áp dụng hồi tố quy định hiện hành.
4. **`BLK-S15-05` đến `BLK-S15-07` (Kiến trúc, DB, API, SEO, Cache, Security & Deferred):**
   - Đồng ý toàn bộ bộ thiết kế `S03`–`S14` (Next.js Full-stack Modular Monolith, Pure TS Calendar Engine, MySQL 8.x + Prisma với 7 bảng `DATA-REF`, đường dẫn nguồn tĩnh **`apps/web/data/calendar/`**, OpenAPI `/api/v1`, SEO chọn lọc 6 tầng, Cache nửa đêm VN, Rate limit 2 tầng, tách quyền `lichviet_ro`/`lichviet_migrator`, **LKG tối đa `15 phút` chỉ dùng snapshot còn hợp lệ**).
   - Đồng ý lịch xử lý `DEF-S15-01`..`DEF-S15-08`; chuyển tiếp sang **Phase U (`U01`–`U13`)**, dừng tại các task cần Chủ dự án tạo hoặc duyệt hình ảnh UI, và chưa viết production code trước `G02`.

## 7. Kết quả Phê duyệt Exit Gate `U13` (`2026-12-18`)

Chủ dự án đã chính thức phê duyệt **Exit Gate `U13`** (hoàn tất toàn bộ Phase U `U01`–`U13`) với 3 hạng mục chốt sau:
1. **`BLK-U13-01` (`Approved`):** Phê duyệt trực quan Interactive Prototype ([preview.html](../design/prototype/preview.html) / [index.html](../design/prototype/index.html)) và tổng thể `18` mockup + quy tắc hiệu chỉnh cho `SCR-00`–`SCR-07` (`Desktop` & `Mobile Web`).
2. **`BLK-U13-02` (`Approved` — `TBD-04` / `ADR-011`):** Chốt quy tắc `selectedDay` khi chuyển tháng trên `SCR-03`: đặt về ngày `1` (trừ nút `Hôm nay` chọn ngày hiện tại), đồng bộ URL `?day=DD` qua `router.replace`.
3. **`BLK-U13-03` (`Approved` — `ADR-009`):** Chốt khóa UI Design System v1.0 (`Modern Vietnamese Calendar`, Light Mode `P0`, `#A52B33`/`#F8F5EF`/`#7B5822`, `Be Vietnam Pro` self-hosted, logo `AST-BRAND-01`) và Asset Manifest ([manifest.md](../design/assets/manifest.md)).
4. **Mở khóa Phase G:** Đóng `U13` → `DONE`, triển khai `G01` (Test Plan & Ma trận Nghiệm thu — đã `DONE` sau kiểm định Reviewer `3d22a429`) và trình Chủ dự án duyệt **Design Gate `G02`** trước khi khởi tạo production code (`F01`).

---

## 8. Kết quả Phê duyệt Design Gate `G02` (`APPROVED` — `2026-12-18`, Mở khóa Phase F)

Hồ sơ đầy đủ tại [docs/reviews/design-gate.md](../reviews/design-gate.md) đã qua kiểm định kỹ thuật độc lập của **Reviewer Agent (`d8ca24c8`)** (`APPROVED`, `273/273` links hợp lệ, `0` code/DB trước `G02`) và được **Chủ dự án chính thức phê duyệt ngày `2026-12-18`**, mở khóa **Phase F (`F01`–`F04`)**:

### 8.1 Xác nhận `Accepted Scope` & Nhánh Triển khai Database MVP
- **MVP Core (`P0`):** `FR-01`–`FR-06`, `FR-12` (Light Mode), `SCR-00`–`SCR-07`, `/api/v1/calendar/*` same-origin (`10` paths OpenAPI 3.0.3 gồm `/healthz`), Next.js Full-stack (Modular Monolith) + TypeScript strict + Pure TS `packages/calendar-engine`, Docker-first, tuần Thứ Hai, `Asia/Ho_Chi_Minh` (`UTC+7`), cấm `month = 13`, dải mục tiêu `1901–2100` (chỉ công bố `verifiedSolarRange` đã kiểm chứng 3 lớp), SEO chọn lọc 6 tầng, Design System v1.0 (`Modern Vietnamese Calendar`, `Be Vietnam Pro` self-hosted, logo `AST-BRAND-01`).
- **Có điều kiện (`P0*` — `FR-07`):** `ADR-016` Phương án A + `ADR-008` (Can Chi Hệ A `vn-canchi-tet-lunar-v1`, 24 Tiết khí `UTC+7`, 12 Giờ Hoàng đạo `H1` `13` segments) — mặc định **`unavailable`** tới khi từng thành phần pass fixture độc lập (`C07`–`C09`) và được Chủ dự án duyệt bật cờ (`C12`/`Q09`).
- **Nhánh Database MVP (`ADR-DB-001` — Chế độ B đã duyệt tại `S08`/`S15`):** Triển khai **MySQL 8.x + Prisma ORM cho 7 bảng `DATA-REF`** ngay trong nhánh `F01`/`F03` (Docker-first, `lichviet_ro` chỉ `SELECT` vs `lichviet_migrator`, nguồn JSON versioned `apps/web/data/calendar/` + fallback `RULE_REPO_MODE=file`, không lưu 73k ngày); **7 bảng `P1`/`P2` giữ nguyên ở thiết kế tương lai** (không tạo migration ở MVP).
- **Out-of-Scope MVP (`P1`/`P2`/`P3` / `X01`–`X11`):** Việc nên làm/kiêng kỵ, xem ngày tốt, đếm ngược, văn khấn, phong tục mở rộng, Dark Mode/cỡ chữ, user/auth/CMS/reminder, Redis/queue, native mobile, public 3rd-party API, AI chatbot, todo/meeting/habit.

### 8.2 Kết quả Phê duyệt Các Hạng mục `Blocking` tại `G02` (`BLK-G02-01`..`04`)

| Mã Blocker | Nội dung Đã Phê duyệt | Trạng thái |
|---|---|---|
| **`BLK-G02-01`** | Phê duyệt Test Plan & Ma trận Nghiệm thu (`G01`: [04-testing-and-release.md](../04-testing-and-release.md), [test/traceability.md](../test/traceability.md)) cùng 8 Quality Gates (`C03`–`C09`, `C12`, `Q01`–`Q09`, `R03`, `R05`). | **`Approved at G02` (`2026-12-18`)** |
| **`BLK-G02-02`** | Xác nhận cuối cùng `Accepted Scope` & Nhánh triển khai DB MVP (**`ADR-DB-001` Chế độ B** — 7 bảng `DATA-REF` trên MySQL 8.x + Prisma Docker-first trong `F01`/`F03`; giữ 7 bảng `P1`/`P2` ở future). | **`Approved at G02` (`2026-12-18`)** |
| **`BLK-G02-03`** | Xác nhận `Blocked / Deferred Register` (`DEF-G02-01`..`08`) ở §8.3. | **`Approved at G02` (`2026-12-18`)** |
| **`BLK-G02-04`** | Cấp lệnh phê duyệt chính thức **Design Gate `G02`** mở khóa **Phase F (`F01`–`F04`)** (khởi tạo repo, Docker local, Next.js + TS strict, Prisma schema/migration & seed — vẫn giữ nguyên các Gate phía sau `C12`/`Q01`, `Q09`, `R01`, `R03`, `R05`). | **`Approved at G02` (`2026-12-18`)** |

### 8.3 Danh sách `Blocked / Deferred Register` Chuyển tiếp Sau `G02` (`DEF-G02-01`..`08`)

| Mã Deferred | Nội dung | Owner | Mốc Bắt buộc |
|---|---|---|---|
| **`DEF-G02-01`** | Pin version thư viện & runtime (`TBD-10`: Next.js, React, MySQL 8.x, Prisma, Tailwind, shadcn/ui, Zod, Vitest, Playwright, `pnpm`, `lucide-react`, `astronomy-engine` + license `MIT`). | Developer + Reviewer | `F01`, `C01` |
| **`DEF-G02-02`** | Khóa danh mục `15–25` mốc văn hóa (`ADR-014`), nguồn văn bản `HolidayOverride` & 2 JSON Schemas còn lại (`holiday-override`, `cultural-rules`). | Developer (+ Chủ dự án) | `F03` |
| **`DEF-G02-03`** | Kiểm chứng độc lập 3 lớp & khóa `verifiedSolarRange` thực tế (mục tiêu `1901–2100`, hồi tố `UTC+7` tính toán). | Developer + Reviewer + Chủ dự án | `C03`–`C05`, `C12`, `Q01` |
| **`DEF-G02-04`** | Cổng kiểm chứng độc lập `FR-07` (`C07` Can Chi Hệ A, `C08` 24 Tiết khí `UTC+7`, `C09` 12 Giờ Hoàng đạo `H1` `13` segments) — mặc định `unavailable` tới khi pass gate & duyệt bật cờ. | Developer + Reviewer + Chủ dự án | `C07`–`C09`, `C12`, `Q09` |
| **`DEF-G02-05`** | Đồng bộ các minor notes triển khai (`DEF-U13-03` & `DEF-S15-06`: `MonthGrid` `6` hàng/`42` ô tại `C11`/`W08`, `18` CSS tokens tại `W01`, `notFound()` `404` & `invalidDayQuery` tại `W02`, badge `annotate-swap` tại `W07`, anchor TOC `/chinh-sach` tại `W13`, đánh giá CSP static vs nonce tại `W15`). | Developer | `C11`, `W01`, `W02`, `W07`, `W08`, `W13`, `W15` |
| **`DEF-G02-06`** | Địa chỉ email hỗ trợ chính thức (`TBD-09` / `SUPPORT_EMAIL`) cho Footer & `SCR-07`. | Chủ dự án | Trước `W13` / `R01` |
| **`DEF-G02-07`** | Domain chính thức (`SITE_URL` / `TBD-01`) & cấu hình VPS / ngân sách / CI/CD thực tế (`ADR-013`). | Chủ dự án + DevOps | `R01`, `R03`, `R05` |
| **`DEF-G02-08`** | Kiểm thử tự động Playwright Responsive (`360–1440px`, `200%` zoom), `@axe-core/playwright` (WCAG 2.2 AA), SEO, Performance Baseline & Security trên build Next.js + MySQL Docker thật. | QA / Developer + Reviewer | `Q05`–`Q08` |

---

## 9. Kết quả Phê duyệt Exit Gate `C12` (`APPROVED` — `2026-12-21`, Mở khóa Phase W)

Chủ dự án đã chính thức phê duyệt **Exit Gate `C12`** sau báo cáo kiểm định kỹ thuật [engine-review.md](../reviews/engine-review.md) và nghiệm thu độc lập từ Reviewer Agent (`fa0286b4`):

1. **Chốt `verifiedSolarRange` (`DEF-G02-03` / `ADR-006`):** Công bố dải **`1901–2100`** (`{ "minSolarYear": 1901, "maxSolarYear": 2100 }`) trên phiên bản phát hành mới **`v2026.2`** ([manifest.json](../../apps/web/data/calendar/manifest.json)), giữ nguyên `v2026.1` (`verifiedSolarRange: null`) phục vụ kiểm toán/rollback bất biến.
2. **Chốt bật cờ `FR-07` (`DEF-G02-04` / `ADR-008` / `ADR-016` Phương án A):** Bật toàn bộ 3 thành phần đã vượt qua kiểm chứng độc lập `C07`–`C09` trên **`v2026.2`** ([cultural-rules.json](../../apps/web/data/calendar/v2026.2/cultural-rules.json)) kèm `10` nguồn `published` trong [sources.json](../../apps/web/data/calendar/v2026.2/sources.json) (`canChi`: `vn-canchi-tet-lunar-v1`, `solarTerm`: `astronomy-engine-2.1.19`, `auspiciousHours`: `H1-civil-day` + `CULTURAL_DISCLAIMER_VI`).
3. **Đồng bộ kiểm chứng thực tế trên Docker & MySQL 8.4:** Đã chạy `calendar:validate`, `calendar:import --publish` (`v2026.2`), `test:db` (`7/7` pass `T-DB-01`..`T-DB-07` với 100% parity `FileRuleRepository` ↔ `PrismaMySqlRuleRepository`), và `pnpm check` exit `0`.
4. **Mở khóa Phase W (`W01`–`W15`):** Đóng `C12` → `DONE` và khởi chạy **Phase W — Web Implementation (`W01` — Implement design tokens, typography và App Shell)**.
