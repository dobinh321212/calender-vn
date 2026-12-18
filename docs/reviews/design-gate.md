# Hồ sơ Nghiệm thu Design Gate Trước Code (`G02`) — Lịch Việt

- **Task ID:** `G02` — Design Gate – phê duyệt trước code *(Exit Gate toàn bộ Giai đoạn Thiết kế `Phase A + S + U + G`)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`IN_REVIEW` — Chờ Reviewer Agent kiểm định kỹ thuật độc lập và Chủ dự án phê duyệt tường minh Design Gate `G02` trước khi mở khóa `F01`**
- **Ràng buộc Bắt buộc Pre-`G02`:**
  - Tuyệt đối **KHÔNG** khởi tạo source code production (`apps/`, `packages/`), **KHÔNG** tạo `prisma/schema.prisma`, `Dockerfile`, `docker-compose.yml`, `package.json`, hay database thật cho đến khi Chủ dự án phê duyệt chính thức `G02` (`BLK-G02-01`..`04`).
  - **Không tự duyệt `DONE`:** Developer Agent chỉ tổng hợp hồ sơ nghiệm thu và bàn giao `IN_REVIEW`; Reviewer Agent kiểm định độc lập; Chủ dự án ký duyệt Design Gate `G02` trước khi Coordinator đánh dấu `DONE` và khởi chạy `F01`.
  - **Toàn vẹn dữ liệu lịch:** Không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` (luôn dùng `isLeapMonth: boolean`); giữ `FR-07` ở trạng thái mặc định `unavailable` cho tới khi từng phần pass gate fixture độc lập `C07`–`C09`.
- **Tài liệu nguồn & tham chiếu cốt lõi:**
  - [AGENTS.md](../../AGENTS.md) · [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2, §16–§19, §23 *Design Gate Checklist*) · [PLAN TASK.md](../PLAN%20TASK.md)
  - [00-product-brief.md](../00-product-brief.md) (`A01`) · [requirements/traceability.md](../requirements/traceability.md) (`A03`) · [project/workflow.md](../project/workflow.md) (`A02`)
  - [project/decision-log.md](../project/decision-log.md) · [project/task-log.md](../project/task-log.md) · [adr/index.md](../adr/index.md) (`18` ADR & `48` quyết định con `D-S*`)
  - [adr/ADR-DB-001.md](../adr/ADR-DB-001.md) (`S08`) · [design/database-erd.md](../design/database-erd.md) (`S09`) · [design/database-physical-design.md](../design/database-physical-design.md) (`S10`)
  - [reviews/phase-A-summary.md](./phase-A-summary.md) · [reviews/phase-S-summary.md](./phase-S-summary.md) · [reviews/phase-U-summary.md](./phase-U-summary.md) · [reviews/phase-G-summary.md](./phase-G-summary.md)
  - [reviews/system-design-review.md](./system-design-review.md) (`S15`) · [reviews/ui-ux-review.md](./ui-ux-review.md) (`U13`)
  - [04-testing-and-release.md](../04-testing-and-release.md) & [test/traceability.md](../test/traceability.md) (`G01`)

---

## 1. Tổng hợp Hoàn thành 33/33 Task Tiền đề Qua 4 Giai đoạn Thiết kế (`A`, `S`, `U`, `G01`)

Toàn bộ **`33/33` task thiết kế tiền đề** — bao gồm đầy đủ **`4/4` dependencies trực tiếp của `G02` (`A04`, `S15`, `U13`, `G01`)** — đã hoàn tất kiểm định độc lập bởi Reviewer Agent và đạt trạng thái `DONE` (đối chiếu [docs/project/task-log.md](../project/task-log.md)):

| Giai đoạn | Phạm vi Task | Tiến độ | Báo cáo Tổng hợp / Review Gate | Mốc Phê duyệt Chủ dự án Đã Hoàn tất |
|---|---|---:|---|---|
| **Phase A** — Khởi động & Requirement | `A01`–`A04` | **`4/4 DONE`** | [phase-A-summary.md](./phase-A-summary.md) | • **`A01`** (`2026-12-17`): Duyệt Product Brief & Scope MVP (`11` điều chỉnh).<br>• **`A04`** (`2026-12-17`): Duyệt Exit Gate `A04` (`ADR-016` Phương án A, tách `DATA-CORE`/`DATA-CULT`, SEO chọn lọc, Docker-first + VPS/Nginx, kênh email hỗ trợ). |
| **Phase S** — System Design, Calendar Rules & Database | `S01`–`S15` | **`15/15 DONE`** | [phase-S-summary.md](./phase-S-summary.md) · [system-design-review.md](./system-design-review.md) | • **`S08`** (`2026-12-18`): Duyệt **`ADR-DB-001` Chế độ B** (MySQL 8.x + Prisma cho 7 bảng `DATA-REF` ngay từ MVP, Docker-first).<br>• **`S15`** (`2026-12-18`): Duyệt Exit Gate `S15` (`BLK-S15-01`..`07`, `DEF-S15-01`..`08`: dải `1901–2100` A, hồi tố `UTC+7` tính toán, `astronomy-engine` `4B`, Can Chi Hệ A, Giờ Tý `H1` `13` segments, `HolidayOverride`/`monthly-observance`/`annotate-swap`, `apps/web/data/calendar/`, OpenAPI 3.0.3, SEO 6 tầng, LKG `15 phút`). |
| **Phase U** — UI/UX Design, Mockups, A11y & Prototype | `U01`–`U13` | **`13/13 DONE`** | [phase-U-summary.md](./phase-U-summary.md) · [ui-ux-review.md](./ui-ux-review.md) | • **`U02`–`U10`** (`2026-12-18`): Duyệt concept `Modern Vietnamese Calendar` + toàn bộ `18/18` ảnh moodboard & mockup Desktop/Mobile (`AST-U02-01`..`AST-U10-02`).<br>• **`U13`** (`2026-12-18`): Duyệt Exit Gate `U13` (`BLK-U13-01`..`03`: Prototype `preview.html`, `selectedDay = 1` + `router.replace ?day=DD` theo `ADR-011`, khóa Design System v1.0 & Asset Manifest `ADR-009`). |
| **Phase G** — Test Plan & Design Gate *(phần tiền đề `G01`)* | `G01` | **`1/1 DONE`** | [phase-G-summary.md](./phase-G-summary.md) · [04-testing-and-release.md](../04-testing-and-release.md) · [test/traceability.md](../test/traceability.md) | • **`G01`** (`2026-12-18`): Reviewer Agent `3d22a429` kiểm định độc lập vòng 1/3 `APPROVED` (`4/4` AC, `29/29` sub-AC, `14/14` NFR, `23/23` TC, `7/7` `T-DB`, `12/12` `CT-API`, `14/14` `SEC`, `208/208` links hợp lệ) — trình Chủ dự án phê duyệt chính thức tại `BLK-G02-01`. |
| **Tổng cộng Tiền đề `G02`** | **`A01`–`G01`** | **`33/33 DONE`** | **Tất cả 4 Dependency `A04`, `S15`, `U13`, `G01` đều `DONE`** | Đủ điều kiện trình duyệt Design Gate `G02` (`BLK-G02-01`..`04`). |

---

## 2. Đối chiếu 100% Design Gate Checklist (`MASTER_DESIGN.md` §23)

Đối chiếu đầy đủ **`18/18` hạng mục** thuộc 4 nhóm của [MASTER_DESIGN.md §23](../MASTER_DESIGN.md#23-design-gate-checklist) kèm bằng chứng tài liệu cụ thể:

### 2.1 Nhóm Product (`3/3` hạng mục sẵn sàng)

| # | Hạng mục Checklist (`MASTER_DESIGN.md` §23) | Bằng chứng Tài liệu & Phê duyệt Cụ thể | Trạng thái |
|---|---|---|---|
| **P-01** | Tên tạm/chính thức, mục tiêu và đối tượng người dùng đã duyệt. | Tên chính thức **Lịch Việt** (`ADR-015`), 5 nhóm Persona, mục tiêu sản phẩm thuần Lịch Vạn Niên Việt Nam đã được Chủ dự án duyệt tại `A01` ([00-product-brief.md §1–§2](../00-product-brief.md)), nhận diện `Modern Vietnamese Calendar` & logo `AST-BRAND-01` duyệt tại `U02`/`U13` ([ADR-009.md](../adr/ADR-009.md)). *(Domain chính thức `SITE_URL` theo dõi minh bạch tại `DEF-G02-07` / `TBD-01` trước `R01`.)* | **`Đạt (Approved A01/U13)`** |
| **P-02** | Phạm vi `P0`/`P1` rõ; native mobile deferred, Next.js full-stack + TypeScript + MySQL đã chọn. DB decision được duyệt. | Phân tầng `P0`/`P0*`/`P1`/`P2`/`P3` & loại trừ Native Mobile (`ADR-001`), Todo/Meeting/Habit (`ADR-002`) đã chốt tại `A01` ([00-product-brief.md §3](../00-product-brief.md)) và `A04` ([decision-log.md §3–§4](../project/decision-log.md)); Stack **Next.js Full-stack + TypeScript strict + MySQL + Docker-first** chốt tại `A01`/`A04`/`S15`; **DB Decision (`ADR-DB-001` Chế độ B — MySQL 8.x + Prisma cho 7 bảng `DATA-REF` ngay từ MVP)** đã duyệt tại Gate `S08` ([ADR-DB-001.md §3.2](../adr/ADR-DB-001.md)) và tái xác nhận cuối tại `BLK-G02-02`. | **`Đạt (Approved A01/S08/S15)`** |
| **P-03** | `FR`/`AC` và chính sách `FR-07` nếu thiếu nguồn được duyệt. | Chuẩn hóa `FR-01`–`FR-16`, `AC-01.1`–`AC-12.2` & `FR-07 Data Source Gate` tại [requirements/traceability.md](../requirements/traceability.md) (`A03`); chính sách **`ADR-016` Phương án A** (phát hành lõi MVP khi pass fixture; thành phần `FR-07` thiếu xác minh trả `unavailable`, không bịa dữ liệu) đã được Chủ dự án duyệt tại `A04` ([ADR-001-002-016.md §3](../adr/ADR-001-002-016.md)) và chi tiết hóa tại `S15`. | **`Đạt (Approved A04/S15)`** |

### 2.2 Nhóm System Design (`5/5` hạng mục sẵn sàng)

| # | Hạng mục Checklist (`MASTER_DESIGN.md` §23) | Bằng chứng Tài liệu & Phê duyệt Cụ thể | Trạng thái |
|---|---|---|---|
| **S-01** | Architecture/module diagram, routes, interfaces, state/data/cache contracts được duyệt. | Hoàn thiện trọn bộ `S03`, `S06`–`S13` kèm **`22` sơ đồ Mermaid**: [01-system-design.md](../01-system-design.md), [calendar-engine.md](../design/calendar-engine.md), [data-model.md](../design/data-model.md), [data-dictionary.md](../design/data-dictionary.md), [database-erd.md](../design/database-erd.md), [database-physical-design.md](../design/database-physical-design.md), [interfaces.md](../design/interfaces.md), [calendar-v1.yaml](../../contracts/openapi/calendar-v1.yaml) (OpenAPI 3.0.3: `10` paths, `41` schemas), [routing-seo.md](../design/routing-seo.md), [render-cache.md](../design/render-cache.md). Toàn bộ đã được Chủ dự án duyệt tại `S15` ([system-design-review.md](./system-design-review.md)). | **`Đạt (Approved S15)`** |
| **S-02** | Nguồn lịch, license, phương pháp, phạm vi năm và fixture độc lập được xác nhận. | Chốt tại `S15`: dải mục tiêu **Phương án A `1901–2100`** (`ADR-006`) + `Solar-Bounded ±2`, nhân thiên văn **`astronomy-engine` (`MIT`, Phương án `4B`)** qua `AstronomyProvider` (`ADR-007`), chiến lược đối chiếu độc lập 3 lớp (NASA `UT+7h`, HKO + *Lê Thành Lân* / *Hoàng Xuân Hãn*, Golden + Property `P1`–`P5`) trong [lunar-calendar-sources.md](../research/lunar-calendar-sources.md), [03-calendar-rules.md](../03-calendar-rules.md), [fixture-manifest.md](../research/fixture-manifest.md). Nguyên tắc bất biến: **chỉ công bố `verifiedSolarRange` đã kiểm chứng thực tế** (`C03`–`C05`/`Q01`, `DEF-G02-03`). | **`Đạt (Policy Approved S15; Verify C03–C05/Q01)`** |
| **S-03** | Quy ước timezone, Can Chi, tiết khí, giờ tốt, ngày lễ đã ghi rõ. | Chốt tại `S15`: `Asia/Ho_Chi_Minh` (`UTC+7`), tuần Thứ Hai, hồi tố `UTC+7` tính toán trước `1975` kèm giải thích (`ADR-005`), cấm `month = 13`; Can Chi **Hệ A (`vn-canchi-tet-lunar-v1`)**, 24 Tiết khí `UTC+7`, 12 Giờ Hoàng đạo **`H1` (`13` segments)** trong [cultural-rules.md](../design/cultural-rules.md) & [ADR-008.md](../adr/ADR-008.md) (mặc định `unavailable` tới khi pass `C07`–`C09`); Ngày lễ `HolidayRule` + `HolidayOverride` `chinhphu.vn` + `monthly-observance` + `annotate-swap` trong [holiday-rules.md](../design/holiday-rules.md) & [ADR-014.md](../adr/ADR-014.md). | **`Đạt (Approved S15; Gate F03/C07–C09)`** |
| **S-04** | Security/privacy/SEO/performance/observability/release strategy có phương án test. | Đặc tả đầy đủ tại [routing-seo.md](../design/routing-seo.md) (SEO chọn lọc 6 tầng), [render-cache.md](../design/render-cache.md) (Clock VN, Cache 3 tầng, LKG `15 phút`), [security-operations.md](../design/security-operations.md) (`TH-01`..`TH-10`, `RSK-01`..`RSK-14`, Rate Limit 2 tầng, `lichviet_ro`/`lichviet_migrator`, `/healthz`, Staging 4 lớp `noindex` + Edge Auth) và ánh xạ 100% thành test case (`TC-001`–`TC-023`, `SEC-01`–`SEC-14`, `T-DB-01`–`T-DB-07`) tại [04-testing-and-release.md](../04-testing-and-release.md) & [test/traceability.md](../test/traceability.md) (`G01`). | **`Đạt (Approved S15; Test Plan G01)`** |
| **S-05** | ADR accepted được ghi rõ, TBD không ẩn. | Đầy đủ **`18/18` ADR** và **`48/48` quyết định con (`D-S02-01`..`D-S14-05`)** được lập chỉ mục tại [docs/adr/index.md](../adr/index.md), [decision-log.md](../project/decision-log.md) và §4 bên dưới; mọi `TBD`/`Deferred` gắn Owner & mốc xử lý rõ (`DEF-G02-01`..`08`), **0** điểm ẩn hoặc tự duyệt ngầm. | **`Đạt`** |

### 2.3 Nhóm UI/UX Design (`6/6` hạng mục sẵn sàng)

| # | Hạng mục Checklist (`MASTER_DESIGN.md` §23) | Bằng chứng Tài liệu & Phê duyệt Cụ thể | Trạng thái |
|---|---|---|---|
| **U-01** | Wireframe và hifi mockup `SCR-01`–`07`, desktop + mobile web. | Đầy đủ Screen Specs `SCR-00`–`SCR-07` ([SCR-00](../design/screens/SCR-00-shell.md), [SCR-01](../design/screens/SCR-01-home.md), [SCR-02](../design/screens/SCR-02-day.md), [SCR-03](../design/screens/SCR-03-month.md), [SCR-04](../design/screens/SCR-04-year.md), [SCR-05](../design/screens/SCR-05-converter.md), [SCR-06](../design/screens/SCR-06-holidays.md), [SCR-07](../design/screens/SCR-07-support.md)) kèm **`18/18` ảnh moodboard & hifi mockup Desktop + Mobile** (`AST-U02-01`..`AST-U10-02`) đã được Chủ dự án phê duyệt từng task (`U02`–`U10`) và nghiệm thu tổng thể tại `U13` ([ui-ux-review.md](./ui-ux-review.md)). | **`Đạt (Approved U02–U10 & U13)`** |
| **U-02** | Navigation và flows hoàn chỉnh, không link/nút rỗng. | [02-ui-ux-design.md](../02-ui-ux-design.md) & [flows.md](../design/flows.md) (`U01`, `UX-F01`–`UX-F08`); Interactive Prototype ([index.html](../design/prototype/index.html) / [preview.html](../design/prototype/preview.html), [prototype-guide.md](../design/prototype-guide.md)) smoke-tested trên `30/30` route với `171` href hợp lệ, **`0` `href="#"`**, **`0` menu `P1`–`P3`**; đã được Chủ dự án duyệt tại `U13` (`BLK-U13-01`, `BLK-U13-02`). | **`Đạt (Approved U13)`** |
| **U-03** | Tokens, typography tiếng Việt, component variants và state matrix. | [design-system.md](../design/design-system.md) (Design System v1.0, `#A52B33`/`#F8F5EF`/`#7B5822`, `Be Vietnam Pro` self-hosted, `50` biến CSS cốt lõi + `18` biến mở rộng ghi nhận tại `DEF-G02-05`), [components.md](../design/components.md) (`20` shared components), [state-matrix.md](../design/state-matrix.md) (`G-01`–`10`, `CELL-01`–`09`, `NAV-01`–`06`, `CULT-01`–`03`, `HOL-01`–`07`, `CONV-01`–`06`, `COPY-01`–`02` & microcopy chuẩn). Khóa v1.0 tại `U13` (`BLK-U13-03`). | **`Đạt (Approved U13)`** |
| **U-04** | Responsive, accessibility, contrast, keyboard, touch được review. | [responsive-a11y.md](../design/responsive-a11y.md) (`U11`) chứng minh toán học `0` horizontal overflow tại `360/390/768/1024/1440px`, touch target `>= 44×44px`, zoom `200%`, `23/23` cặp màu WCAG 2.2 AA (thay `#A77C3A` bằng `#7B5822` cho chữ nhỏ), roving tabindex `SCR-03`, `12` tab stop `SCR-04`, focus trap Mobile Drawer, sửa triệt để toàn bộ lỗi mockup AI. Kiểm định tự động Playwright + axe-core khóa tại `Q05`–`Q06` (`DEF-G02-08`). | **`Đạt (Reviewed U11/U13; Auto QA Q05–Q06)`** |
| **U-05** | Cultural content separation, source/disclaimer và unavailable states. | Tách rạch ròi `DATA-CORE` / `DATA-REF` / `DATA-CULT` trên `SCR-01`–`SCR-03`, `SCR-06`–`SCR-07`; `FR-07` mặc định `unavailable` (*"Thông tin này đang được xác minh."* + `/gioi-thieu#van-hoa`); disclaimer văn hóa dân gian bắt buộc; nhãn `"Minh họa"` rõ trên prototype; `0` `month = 13`; tách `isOfficialDayOff: true` vs `false` (`annotate-swap`, `commemoration`, `tradition`). | **`Đạt (Approved U13)`** |
| **U-06** | Asset license/manifest được duyệt. | [docs/design/assets/manifest.md](../design/assets/manifest.md) đồng bộ `100%` tại `U13`: `18/18` file ảnh khớp kích thước pixel, byte & `SHA-256`; license hợp lệ (`Be Vietnam Pro` `SIL OFL 1.1` self-hosted, `lucide-react` `ISC`, SVG logo `AST-BRAND-01` & motif tự tạo); `0` CDN runtime. Đã duyệt tại `U13` (`BLK-U13-03`). | **`Đạt (Approved U13)`** |

### 2.4 Nhóm Handoff & QA (`3/4` hoàn tất, mục cuối `H-04` chờ Chủ dự án ký duyệt tại `G02`)

| # | Hạng mục Checklist (`MASTER_DESIGN.md` §23) | Bằng chứng Tài liệu & Phê duyệt Cụ thể | Trạng thái |
|---|---|---|---|
| **H-01** | Product, System Design, UI/UX, Calendar Rules và test plan được lưu/version hóa. | Toàn bộ tài liệu gốc đã lưu & version hóa trong Git: [00-product-brief.md](../00-product-brief.md), [01-system-design.md](../01-system-design.md), [02-ui-ux-design.md](../02-ui-ux-design.md), [03-calendar-rules.md](../03-calendar-rules.md), [04-testing-and-release.md](../04-testing-and-release.md), [calendar-v1.yaml](../../contracts/openapi/calendar-v1.yaml), cùng các thư mục `docs/adr/`, `docs/design/`, `docs/research/`, `docs/requirements/`, `docs/test/`, `docs/reviews/`. | **`Đạt`** |
| **H-02** | QA matrix mapping `FR`/`AC`/`NFR`, regression fixtures plan. | [04-testing-and-release.md](../04-testing-and-release.md) (9 lớp kiểm thử Docker-first, 8 Quality Gates `G02`→`R05`, Severity `S1`–`S4`, quy trình 7 bước regression bug lịch) & [test/traceability.md](../test/traceability.md) (ánh xạ 100% `FR-01`–`07`/`FR-12`, `29/29` sub-AC, `14/14` NFR, `8/8` SCR, `8/8` UX-F, `23/23` TC, `13` nhóm Engine, `7/7` `T-DB`, `12/12` `CT-API`, `14/14` `SEC`, `10` bộ fixture độc lập) — Reviewer `3d22a429` đã `APPROVED` (`G01` `DONE`), trình Chủ dự án phê duyệt cùng gói `G02` (`BLK-G02-01`). | **`Đạt (Reviewed G01; Chờ duyệt BLK-G02-01)`** |
| **H-03** | Backlog và Definition of Done, môi trường triển khai được xác định ở mức phù hợp. | [PLAN TASK.md](../PLAN%20TASK.md) (`91` tasks `A01`–`X11` theo dependency + 8 Gates bắt buộc), [AGENTS.md](../../AGENTS.md) & [workflow.md](../project/workflow.md) (Multi-Agent `Developer → Reviewer` độc lập, DoR/DoD, tối đa 3 vòng review), môi trường 4 tầng **Docker-first** (`Local → CI → Staging → Production` trên VPS + Docker + Nginx, [04-testing-and-release.md §3](../04-testing-and-release.md#3-môi-trường-kiểm-thử-docker-first-viewport-timezone--trình-duyệt)). | **`Đạt`** |
| **H-04** | **Chủ dự án duyệt Design Gate và cho phép phát triển.** | **Đang chờ Chủ dự án xem xét và ký duyệt tường minh `BLK-G02-01`..`04`** sau khi Reviewer Agent hoàn tất kiểm định độc lập hồ sơ `G02`. Không chạy `F01` trở đi khi chưa có lệnh phê duyệt này. | **`PENDING — Chờ Chủ dự án duyệt tại G02 (BLK-G02-04)`** |

---

## 3. Xác nhận Phạm vi Đã duyệt (`Accepted Scope`), Kiến trúc & Nhánh Database MVP

### 3.1 Phạm vi `P0` (MVP Core — `Accepted`)
- **Chức năng lõi (`DATA-CORE` & `DATA-REF`):** `FR-01` (Trang chủ Hôm nay `/`), `FR-02` (Lịch ngày `/lich-ngay/YYYY-MM-DD`), `FR-03` (Lịch tháng `/lich-thang/YYYY/MM`), `FR-04` (Lịch năm `/lich-nam/YYYY`), `FR-05` (Đổi ngày âm–dương hai chiều `/doi-ngay-am-duong`), `FR-06` (Ngày lễ & sự kiện `/ngay-le`, `/ngay-le/YYYY`), `FR-12` (Light Mode hoàn chỉnh).
- **Màn hình & Giao diện:** `SCR-00` (App Shell Desktop/Mobile) đến `SCR-07` (`/gioi-thieu`, `/chinh-sach`, `404`/`Out-of-Range`/`500`/`503`) theo Design System v1.0 (`Modern Vietnamese Calendar`, `#A52B33`/`#F8F5EF`/`#7B5822`, `Be Vietnam Pro` self-hosted, logo `AST-BRAND-01`).
- **API & Kiến trúc:** **Next.js Full-stack (Modular Monolith) + TypeScript strict + MySQL 8.x + Prisma**, **Docker-first** (`app` + `mysql`), Pure TS `packages/calendar-engine` độc lập framework, Server Services dùng chung cho SSR và **`/api/v1/calendar/*` same-origin** (`10` paths OpenAPI 3.0.3 gồm `/healthz`), không Laravel, không Redis, không Queue.
- **Quy ước Lịch pháp & SEO:** Múi giờ `Asia/Ho_Chi_Minh` (`UTC+7`), tuần **Thứ Hai**, tháng nhuận `{ month: 1..12, isLeapMonth: boolean }` (**cấm `month = 13`**), dải mục tiêu **`1901–2100` (Phương án A)** + hồi tố `UTC+7` tính toán (chỉ công bố `verifiedSolarRange` đã pass đối chiếu 3 lớp), nhân thiên văn `astronomy-engine` (`4B`) qua `AstronomyProvider`, SEO chọn lọc 6 tầng + `/sitemap.xml` Sitemap Index, LKG tối đa `15 phút` chỉ dùng snapshot hợp lệ.

### 3.2 Phạm vi `P0*` Có Điều kiện (`FR-07` — `Accepted` Chính sách, Bị Gated bởi `C07`–`C09`)
- Theo **`ADR-016` Phương án A** và **`ADR-008`**:
  - Ba thành phần: **`solarTerm`** (`24` Tiết khí `UTC+7`), **`canChi`** (Hệ A `vn-canchi-tet-lunar-v1`), **`auspiciousHours`** (12 Giờ Hoàng đạo/Hắc đạo theo `H1` Civil-day `13` segments).
  - **Trạng thái mặc định:** **`unavailable`** (*"Thông tin này đang được xác minh."*) cho từng thành phần cho tới khi thành phần đó pass **100%** bộ fixture độc lập tương ứng (`C07`–`C09`) và được Chủ dự án xác nhận bật cờ trong `RuleSnapshot` (`C12`/`Q09`).
  - Khi bất kỳ phần dân gian nào ở trạng thái `verified`: bắt buộc hiển thị `sourceIds` và tuyên bố tham khảo văn hóa dân gian; việc thiếu nguồn `FR-07` không được làm hỏng `DATA-CORE` và không được bịa giá trị mẫu.

### 3.3 Xác nhận Quyết định Database (`ADR-DB-001` Chế độ B — Nhánh Triển khai DB MVP)
Khẳng định rõ câu hỏi cốt lõi của `G02` (*"xác nhận DB chỉ future hoặc branch triển khai"*) dựa trên quyết định **`Accepted`** của Chủ dự án tại Gate `S08` ([ADR-DB-001.md §3.2](../adr/ADR-DB-001.md)) và thiết kế vật lý duyệt tại `S15` ([database-physical-design.md](../design/database-physical-design.md)):
1. **Nhánh triển khai đã chốt: CHẾ ĐỘ B — Triển khai MySQL 8.x + Prisma ngay từ MVP** (tích hợp trong nhánh thực thi **`F01` / `F03`**, **không** bỏ qua DB ở MVP).
2. **Phạm vi bảng MVP (`7` bảng `DATA-REF`):** `rule_versions`, `rule_sources`, `rule_version_sources`, `holiday_rules`, `holiday_overrides`, `calendar_rule_sets`, `active_rule_version` (InnoDB, `utf8mb4_0900_ai_ci`, `TZ=UTC`, `CHECK` cấm `month = 13`, tách quyền `lichviet_ro` chỉ `SELECT` vs `lichviet_migrator`).
3. **Nguồn kiểm duyệt & Fallback:** Tệp JSON versioned tại đường dẫn duy nhất **`apps/web/data/calendar/`** là nguồn audit/import (JSON Schema Draft 2020-12 + SHA-256 + CLI idempotent import/publish/rollback) và là chế độ fallback khẩn cấp (`RULE_REPO_MODE=file`); runtime mặc định đọc MySQL qua `PrismaMySqlRuleRepository` sau port `RuleRepository`.
4. **Cấm lưu 73.049 ngày vào SQL:** Toàn bộ `SolarDate`/`LunarDate`/`DayInfo`/`MonthGrid`/`YearOverview` tính động bởi `packages/calendar-engine`.
5. **Phần DB giữ ở Future (`7` bảng `P1`/`P2` — KHÔNG tạo migration ở MVP):** `content_articles`, `users`, `user_settings`, `reminders`, `user_devices`, `notifications`, `audit_logs` chỉ tồn tại ở tài liệu thiết kế `S09`–`S10`, khóa sau các trigger `TRG-DB-01`..`05` và chỉ tạo khi Chủ dự án phê duyệt phase Post-MVP (`X03`/`X05`–`X08`).

### 3.4 Phạm vi Ngoài MVP (`Out-of-Scope` — Loại trừ Nghiêm ngặt trong MVP)
- **`P1` (`X01`–`X04`):** Việc nên làm / kiêng kỵ (`FR-08`), Xem ngày tốt theo mục đích (`FR-08`), Đếm ngược (`FR-09`), Văn khấn (`FR-10`), Phong tục mở rộng (`FR-11`), Dark Mode & Tùy chọn cỡ chữ (`FR-12`).
- **`P2` (`X05`–`X09`):** Thời tiết (`FR-13`), Nhắc lịch âm/dương (`FR-14`), Tài khoản/Đăng nhập/CMS/7 bảng DB mở rộng (`FR-15`), Redis, Message Queue, Background Worker.
- **`P3` & Tuyệt đối cấm (`X10`–`X11`):** Native Mobile App (Android/iOS), Public API cho bên thứ ba (`TRG-API-01..03`), Trợ lý AI Chatbot (`FR-16`), Quảng cáo, và mọi tính năng quản lý công việc/họp/todo/habit.
- **Kiểm soát:** Kiểm tra tự động bằng negative scope guard (`NEG-SCOPE-01..03`): `0` menu/route/nút `P1`–`P3` trên giao diện và `0` bảng `P1`/`P2` trong `SHOW TABLES` sau `F03`.

---

## 4. Tổng hợp Trạng thái 18 ADR (`ADR-001`–`ADR-016`, `ADR-DB-001`, `ADR-API-001`)

Đối chiếu đầy đủ từ [docs/adr/index.md](../adr/index.md) (`48` quyết định con `D-S02-01`..`D-S14-05`) và [docs/project/decision-log.md](../project/decision-log.md) — **không còn ADR cốt lõi nào ở trạng thái `Proposed` ẩn hoặc tự duyệt ngầm**:

| Mã ADR | Chủ đề | Phần Đã Chốt (`Accepted`) & Mốc Duyệt | Phần Còn Gắn Gate Thực thi / Vận hành *(Minh bạch, không ẩn)* |
|---|---|---|---|
| **`ADR-001`** | Web-first Responsive, hoãn Native Mobile | `Accepted` toàn phần (`A01`). | — |
| **`ADR-002`** | Bản chất Lịch Vạn Niên & Scope MVP | `Accepted` toàn phần (`A01`). | — |
| **`ADR-003`** | Next.js Full-stack + TS + MySQL, Modular Monolith, Docker-first | `Accepted` kiến trúc & Hybrid Render (`A01`, `A04`, `S15`). | Pin version thư viện hỗ trợ (`TBD-10` / `DEF-G02-01`) tại `F01`. |
| **`ADR-004`** | Pure TS Calendar Engine & `CalendarService` chung | `Accepted` toàn phần (`S15`). | — |
| **`ADR-005`** | Múi giờ `Asia/Ho_Chi_Minh`, Civil Date, Tuần Thứ Hai, Hồi tố `UTC+7` | `Accepted` toàn phần (`A01`, `S15`). | — |
| **`ADR-006`** | Dải năm mục tiêu `1901–2100` (A) & `Solar-Bounded ±2` | `Accepted` chính sách & nguyên tắc chỉ công bố phần đã verify (`A01`, `S15`). | Khóa `verifiedSolarRange` thực tế sau đối chiếu 3 lớp (`C03`–`C05`/`Q01`, `DEF-G02-03`). |
| **`ADR-007`** | `astronomy-engine` (`4B`) qua `AstronomyProvider` & đối chiếu 3 lớp | `Accepted` kiến trúc & phương án `4B` (`S15`). | Pin version & lưu license (`F01`/`C01`), verify độc lập (`C03`–`C05`/`Q01`, `DEF-G02-01`/`03`). |
| **`ADR-008`** | Can Chi Hệ A, Tiết khí `UTC+7`, Giờ Tý `H1` `13` segments (`FR-07`) | `Accepted` quy ước & lộ trình (`A01`, `S15`). | Giữ `unavailable` tới khi từng phần pass gate `C07`–`C09` (`DEF-G02-04`). |
| **`ADR-009`** | UI Design System v1.0 (`Modern Vietnamese Calendar`), Light Mode `P0`, `Be Vietnam Pro` | `Accepted` toàn phần (`A01`, `S15`, `U02`, `U13`). | Đồng bộ `18` CSS tokens mở rộng khi code `W01` (`DEF-G02-05`). |
| **`ADR-010`** | Canonical URL, Hybrid SSR/ISR, `404` Out-of-Range, TTL nửa đêm VN & LKG `15m` | `Accepted` toàn phần (`A01`, `S15`). | — |
| **`ADR-011`** | Tuần Thứ Hai & `selectedDay = 1` + `router.replace ?day=DD` (`SCR-03`) | `Accepted` toàn phần (`A01`, `U06`, `U13`). | — |
| **`ADR-012`** | Chính sách SEO Index chọn lọc 6 tầng & `/sitemap.xml` Sitemap Index | `Accepted` toàn phần (`A01`, `A04`, `S15`). | — |
| **`ADR-013`** | Hosting VPS + Docker + Nginx, Docker-first & bảo vệ Staging 4 lớp `noindex` | `Accepted` định hướng hạ tầng & cô lập Staging (`A04`, `S15`). | Chọn VPS/ngân sách/domain/CI thực tế trước deploy (`R01`, `R03`, `R05`, `DEF-G02-07`). |
| **`ADR-014`** | Nguồn BLLĐ 2019 + `HolidayOverride` `chinhphu.vn`, `monthly-observance`, `annotate-swap` | `Accepted` mô hình & 4 nguyên tắc pháp lý (`A01`, `S15`). | Chốt danh mục chi tiết `15–25` mốc văn hóa & nguồn văn bản tại `F03` (`DEF-G02-02`). |
| **`ADR-015`** | Tên **Lịch Việt**, logo `AST-BRAND-01` & bộ nhận diện | `Accepted` tên, logo & nhận diện (`A01`, `U02`, `U13`). | Domain chính thức `SITE_URL` (`TBD-01` / `DEF-G02-07`) trước `R01`. *(Ghi chú nhỏ: cần cập nhật dòng `ADR-015` trong `docs/adr/index.md` sau `G02` nếu cần đồng bộ thêm chú thích logo `U13` đã ghi tại `decision-log.md`.)* |
| **`ADR-016`** | Release Policy & Xử lý thiếu dữ liệu `FR-07` (**Phương án A**) | `Accepted` toàn phần (`A04`, `S15`). | Gate kiểm chứng từng phần `C07`–`C09` (`DEF-G02-04`). |
| **`ADR-DB-001`** | **Chế độ B:** MySQL 8.x + Prisma cho 7 bảng `DATA-REF` ngay từ MVP | `Accepted` **Chế độ B** (`S08`) & thiết kế vật lý + `apps/web/data/calendar/` (`S15`). | Pin version MySQL/Prisma tại `F01`; tạo migration & seed tại `F01`/`F03` sau `G02` (`DEF-G02-01`/`02`). |
| **`ADR-API-001`** | OpenAPI 3.0.3 (`10` paths, `41` schemas), `/api/v1` same-origin, Rate Limit 2 tầng, `/healthz` | `Accepted` toàn phần (`A01`, `S15`). | — |

> **Kết luận kiểm tra ADR:** `10/18` ADR đã `Accepted` toàn phần; `8/18` ADR đã `Accepted` đầy đủ kiến trúc/chính sách và chỉ còn các hạng mục thực thi/kiểm chứng/vận hành đã được gắn gate rõ ràng (`F01`, `F03`, `C03`–`C09`, `Q01`, `R01`, `R05`). **`0` ADR cốt lõi bị treo hoặc ẩn.**

---

## 5. Danh sách `Blocking` tại Design Gate `G02` & `Blocked / Deferred Register`

> Theo tiêu chí nghiệm thu `TASK/G02`: phải có **lời duyệt rõ của Chủ dự án**, **accepted scope**, và **blocked/deferred list** minh bạch; **tuyệt đối không chạy task `F01` trở đi nếu chưa được phép**.

### 5.1 Danh sách `Blocking` Cần Chủ Dự án Phê duyệt Tường minh tại `G02` (`BLK-G02-01`..`04`)

| Mã Blocker | Nội dung Cần Chủ Dự án Xác nhận / Phê duyệt | Tài liệu Tham chiếu | Trạng thái Hiện tại | Điều kiện Gỡ Block |
|---|---|---|---|---|
| **`BLK-G02-01`** | **Phê duyệt Test Plan & Ma trận Nghiệm thu (`G01`)** cùng hệ thống **8 Quality Gates** (`G02` → `F02`/`F03` → `C03` → `C12` → `Q01` → `Q09` → `R03` → `R05`), định nghĩa Severity `S1`–`S4` và chính sách kiểm thử `FR-07` (`C07`–`C09`). | [04-testing-and-release.md](../04-testing-and-release.md), [test/traceability.md](../test/traceability.md) | **`Pending PO Approval`** *(Reviewer `3d22a429` đã `APPROVED` kỹ thuật)* | Chủ dự án xác nhận `Approved` cho `G01` và các ngưỡng Quality Gates. |
| **`BLK-G02-02`** | **Xác nhận cuối cùng `Accepted Scope` & Nhánh Triển khai DB MVP (`ADR-DB-001` Chế độ B):** Triển khai **7 bảng `DATA-REF` trên MySQL 8.x + Prisma Docker-first** ngay trong `F01`/`F03` (nguồn JSON `apps/web/data/calendar/`, tách quyền `lichviet_ro`/`lichviet_migrator`, không lưu 73k ngày); giữ **7 bảng `P1`/`P2`** ở thiết kế tương lai; giữ nguyên ranh giới loại trừ `P1`–`P3`. | §3 tài liệu này, [ADR-DB-001.md](../adr/ADR-DB-001.md), [database-physical-design.md](../design/database-physical-design.md) | **`Pending Final Confirmation at G02`** *(Chế độ B đã duyệt tại `S08`/`S15`)* | Chủ dự án tái xác nhận `Accepted Scope` & nhánh DB Chế độ B làm căn cứ khóa cho Phase `F`–`W`. |
| **`BLK-G02-03`** | **Xác nhận `Blocked / Deferred Register` (`DEF-G02-01`..`08`)** tại §5.2 (bao gồm các `TBD` thực thi & vận hành chưa chốt số liệu cụ thể trước `G02`, Owner và mốc bắt buộc giải quyết). | §5.2 tài liệu này, [decision-log.md §2 & §8](../project/decision-log.md) | **`Pending PO Approval`** | Chủ dự án xác nhận danh sách `DEF-G02-01`..`08` và không yêu cầu chốt sớm trước các mốc đã ghi. |
| **`BLK-G02-04`** | **Cấp lệnh phê duyệt chính thức Design Gate `G02` — Mở khóa Phase F (`F01`–`F04`):** Cho phép khởi tạo repository, `Dockerfile`, `docker-compose.yml`, Next.js + TypeScript strict, `packages/calendar-engine`, Prisma schema/migration & seed local Docker (`F01`–`F04`), trong khi **vẫn giữ nguyên các Gate kiểm soát phía sau** (`C12`/`Q01` chốt `verifiedSolarRange` & `FR-07`, `Q09` MVP Acceptance, `R01` duyệt hosting/chi phí, `R03` Staging UAT, `R05` Production Go-Live). | [MASTER_DESIGN.md §23](../MASTER_DESIGN.md#23-design-gate-checklist), [PLAN TASK.md](../PLAN%20TASK.md) (`F01`–`F04`) | **`Pending PO Approval`** *(Chặn cứng toàn bộ `F01`+)* | Lời duyệt tường minh của Chủ dự án cho `G02` (chuyển `G02` → `DONE` và cho phép khởi chạy `F01`). |

### 5.2 Danh sách `Blocked / Deferred Register` Chuyển tiếp Sau `G02` (`DEF-G02-01`..`08`)

Mọi điểm mở còn lại sau thiết kế đều là hạng mục **thực thi, kiểm chứng độc lập hoặc vận hành hạ tầng** (không còn blocker thiết kế bị ẩn) và được gắn mốc chặn cụ thể:

| Mã Deferred | Nguồn Liên kết | Nội dung Chuyển tiếp / Điểm Chặn Phía Sau | Ràng buộc & Điều kiện Giải quyết | Owner | Mốc Bắt buộc |
|---|---|---|---|---|---|
| **`DEF-G02-01`** | `TBD-10`, `ADR-003`, `ADR-007`, `ADR-DB-001`, `DEF-S15-05` | **Pin phiên bản thư viện & runtime:** `Next.js`, `React`, `TypeScript`, `MySQL 8.x`, `Prisma`, `Tailwind CSS`, `shadcn/ui`, `Zod`, `Vitest`, `Playwright`, `pnpm`, `lucide-react`, và **`astronomy-engine` (lưu thông tin license `MIT`)**. | Không cài dependency trước `G02`; kiểm tra tương thích version + license hợp lệ + lockfile khi chạy `F01` & `C01`. | Developer Agent + Reviewer | **`F01`**, **`C01`** |
| **`DEF-G02-02`** | `BLK-04`, `ADR-014`, `DEF-S15-06` | **Khóa danh mục `15–25` mốc lễ văn hóa (`commemoration`/`tradition`), nguồn văn bản pháp lý `HolidayOverride` & 2 JSON Schemas còn lại (`holiday-override`, `cultural-rules`).** | Tuân thủ 4 nguyên tắc pháp lý `S15` (kiểm hiệu lực/năm/đối tượng, không đánh đồng hoán đổi/kỷ niệm/nghỉ lễ, không đoán tương lai hay hồi tố luật); pass `T-DB-01`..`06` & `File ↔ MySQL` parity. | Developer Agent + Chủ dự án (review nguồn nếu cần) | **`F03`** |
| **`DEF-G02-03`** | `BLK-02`, `ADR-006`, `ADR-007` | **Kiểm chứng độc lập 3 lớp & khóa `verifiedSolarRange` thực tế** (mục tiêu `1901–2100`, hồi tố `UTC+7` tính toán). | Đối chiếu NASA `UT+7h` + HKO + *Lê Thành Lân* / *Hoàng Xuân Hãn* + 5 Property tests (`P1`–`P5`) trên tháng nhuận, giao năm, biên nửa đêm `23:50–00:10 UTC+7` & 2 đầu phạm vi; chỉ công bố dải pass 100%. | Developer Agent + Reviewer + **Chủ dự án** (xác nhận range) | **`C03`–`C05`**, **`C12`**, **`Q01`** |
| **`DEF-G02-04`** | `BLK-03`, `ADR-008`, `ADR-016` | **Cổng kiểm chứng độc lập `FR-07` (`P0*`):** `C07` (Can Chi Hệ A), `C08` (24 Tiết khí `UTC+7`), `C09` (12 Giờ Hoàng đạo `H1` `13` segments). | Giữ mặc định **`unavailable`** cho từng thành phần tới khi pass 100% fixture độc lập & Chủ dự án duyệt bật cờ trong `RuleSnapshot` (`C12`/`Q09`). | Developer Agent + Reviewer + **Chủ dự án** | **`C07`–`C09`**, **`C12`**, **`Q09`** |
| **`DEF-G02-05`** | `DEF-U13-03`, `DEF-S15-06` | **Đồng bộ các ghi chú triển khai đã định danh từ `S07`–`U13`:**<br>1) Đủ `6` hàng/`42` ô trong `MonthGrid` (`C11`/`W08`)<br>2) `18` CSS tokens mở rộng vào `apps/web/src/styles/tokens.css` (`W01`)<br>3) Kiểm chứng `notFound()` HTTP `404` cho Out-of-Range & `invalidDayQuery` (`W02`)<br>4) Badge `annotate-swap` theo `dateBasis` & `isOfficialDayOff=false` (`W07`)<br>5) Đồng bộ anchor TOC `/chinh-sach` (`W13`)<br>6) Đánh giá static CSP vs dynamic nonce (`W15`) | Thực hiện trực tiếp theo từng task triển khai đã gán, không làm thay đổi kiến trúc hay contract đã duyệt. | Developer Agent | **`C11`**, **`W01`**, **`W02`**, **`W07`**, **`W08`**, **`W13`**, **`W15`** |
| **`DEF-G02-06`** | `TBD-09`, `DEF-S15-04`, `DEF-U13-02` | **Địa chỉ email hỗ trợ chính thức (`SUPPORT_EMAIL`)** trên Footer & `SCR-07` (`/chinh-sach`, `/gioi-thieu#lien-he`). | Kênh email đã `Accepted` tại `A04`; trước khi có địa chỉ thật hiển thị thông báo kênh hỗ trợ đang cập nhật, không dùng email giả. | **Chủ dự án** | Trước **`W13`** / **`R01`** |
| **`DEF-G02-07`** | `TBD-01`, `ADR-013`, `ADR-015`, `DEF-S15-07` | **Domain chính thức (`SITE_URL` env) & Cấu hình VPS / Ngân sách / CI/CD thực tế.** | Cấm hardcode domain giả (dùng `SITE_URL` env); tuyệt đối không tự mua VPS/domain hay deploy công khai trước phê duyệt `R01`/`R03`/`R05`. | **Chủ dự án** + DevOps | **`R01`**, **`R03`**, **`R05`** |
| **`DEF-G02-08`** | `DEF-U13-04`, `NFR-02`–`14`, `TC-014`–`022` | **Kiểm thử tự động trên build Next.js + MySQL Docker thật:** Playwright Visual (`360–1440px`, `200%` zoom), `@axe-core/playwright` (WCAG 2.2 AA), SEO audit, Performance Baseline (Lighthouse/CWV/TTFB) & Security audit. | Không tuyên bố đạt hiệu năng/A11y khi chưa có báo cáo đo thật từ `Q05`–`Q08` trên production build Docker. | QA / Developer Agent + Reviewer | **`Q05`–`Q08`** |

---

## 6. Kiểm chứng Ranh giới Pre-`G02` & Toàn vẹn Tài liệu (Bằng chứng Thực tế `2026-12-18`)

Các kiểm tra tự động thực thi trực tiếp trên repository trước khi bàn giao `IN_REVIEW`:
1. **Ranh giới Pre-`G02` (Zero Production Code / Zero Real DB / Zero Secrets):**
   - Thư mục gốc chỉ gồm `.agents`, `.git`, `.gitattributes`, `AGENTS.md`, `TASK`, `contracts`, `docs`, `gemini`.
   - **`0`** thư mục `apps/`, **`0`** `packages/`, **`0`** `prisma/` (`schema.prisma`), **`0`** `Dockerfile`, **`0`** `docker-compose.yml`, **`0`** `package.json`, **`0`** `.env` thật.
2. **Đếm & đối chiếu tiến độ `TASK/`:**
   - Đủ **`33/33`** file `(done).md` tương ứng `A01`–`A04`, `S01`–`S15`, `U01`–`U13`, `G01`; duy nhất `G02` đang ở trạng thái thực thi (`IN_REVIEW` sau bàn giao này); **`0`** task Phase `F`/`C`/`W`/`Q`/`R`/`X` bị chạy sớm trước `G02`.
3. **Toàn vẹn liên kết Markdown nội bộ:**
   - Kiểm tra tự động bằng script Python (kiểm tra cả tệp đích lẫn `#anchor` mục lục) trên `docs/reviews/design-gate.md`, `docs/project/decision-log.md`, `docs/reviews/phase-G-summary.md` và `TASK/G02 Design Gate – phê duyệt trước code.md`: **`0` broken links**.

---

## 7. Khung Ghi nhận Quyết định Phê duyệt Design Gate `G02` (Dành cho Chủ Dự án)

> **Lưu ý Quy trình (`workflow.md`):** Developer Agent không tự duyệt mục này. Sau khi **Reviewer Agent** kiểm định độc lập và trả kết quả `APPROVED`, Coordinator trình Chủ dự án xác nhận 4 mục `BLK-G02-01`..`04` dưới đây:

- [ ] **`BLK-G02-01` (`G01` Test Plan & Quality Gates):** Phê duyệt [docs/04-testing-and-release.md](../04-testing-and-release.md), [docs/test/traceability.md](../test/traceability.md) và 8 Quality Gates (`C03`–`C09`, `C12`, `Q01`–`Q09`, `R03`, `R05`).
- [ ] **`BLK-G02-02` (`Accepted Scope` & DB Chế độ B):** Xác nhận cuối cùng phạm vi MVP `P0`/`P0*` và triển khai **MySQL 8.x + Prisma cho 7 bảng `DATA-REF`** ngay trong `F01`/`F03` (Docker-first; giữ 7 bảng `P1`/`P2` ở thiết kế tương lai).
- [ ] **`BLK-G02-03` (`Blocked / Deferred Register`):** Xác nhận danh sách `DEF-G02-01`..`08` với Owner và mốc giải quyết tương ứng.
- [ ] **`BLK-G02-04` (Mở khóa Phase F — `F01`–`F04`):** Phê duyệt chính thức **Design Gate `G02`**, cho phép bắt đầu triển khai mã nguồn và hạ tầng Docker cục bộ từ `F01` trở đi (vẫn giữ nguyên các Gate phía sau `C12`/`Q01`, `Q09`, `R01`, `R03`, `R05`).
