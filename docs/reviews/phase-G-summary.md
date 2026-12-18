# Báo cáo Tổng hợp Phase G — Design Gate & Test Plan

- **Ngày lập:** `2026-12-18`
- **Mục tiêu Phase G:** Hoàn thiện Kế hoạch Kiểm thử Tổng thể & Ma trận Truy vết Nghiệm thu (`G01`), đối chiếu 100% Design Gate Checklist (`MASTER_DESIGN.md` §23), chốt phạm vi / nhánh DB / ADR / `Blocked & Deferred Register`, và trình Chủ dự án phê duyệt Design Gate `G02` trước khi viết production code (`F01`+).
- **Trạng thái Phase G:** **`IN_REVIEW` (`G01` đã `DONE` sau kiểm định độc lập Reviewer `3d22a429`; `G02` đã đạt Reviewer Agent `d8ca24c8` `APPROVED` kỹ thuật vòng 1/3 và đang chờ Chủ dự án phê duyệt tường minh Design Gate `G02` — `BLK-G02-01`..`04`).**
- **Ràng buộc Pre-`G02`:** **0** source code production (`apps/`, `packages/`), **0** `prisma/schema.prisma`, **0** `Dockerfile`, **0** `docker-compose.yml`, **0** `package.json`, **0** `.env` và **0** database thật được tạo. Không khởi chạy `F01` cho tới khi `G02` được Chủ dự án phê duyệt chính thức.

---

## 1. Tổng hợp Tiến độ 2 Task trong Phase G

| Task ID | Tiêu đề | Trạng thái | Reviewer Agent & Gate | Tài liệu Đầu ra Chính |
|---|---|---|---|---|
| `G01` | Thiết kế test plan và ma trận nghiệm thu | **`DONE`** | Reviewer `3d22a429` (`APPROVED` vòng 1/3, 0 findings; trình Chủ dự án duyệt kèm gói `G02` tại `BLK-G02-01`) | [docs/04-testing-and-release.md](../04-testing-and-release.md), [docs/test/traceability.md](../test/traceability.md), [TASK/G01... (done).md](../../TASK/G01%20Thi%E1%BA%BFt%20k%E1%BA%BF%20test%20plan%20v%C3%A0%20ma%20tr%E1%BA%ADn%20nghi%E1%BB%87m%20thu%20%28done%29.md) |
| `G02` | Design Gate – phê duyệt trước code *(Exit Gate toàn bộ Giai đoạn Thiết kế)* | **`IN_REVIEW`** *(Chờ Chủ dự án duyệt)* | Reviewer `d8ca24c8` (`APPROVED` kỹ thuật 1/3, `273/273` links hợp lệ, `0` code/DB trước `G02`); đang chờ **Chủ dự án phê duyệt `BLK-G02-01`..`04`** | [docs/reviews/design-gate.md](./design-gate.md), [docs/project/decision-log.md](../project/decision-log.md), [docs/reviews/phase-G-summary.md](./phase-G-summary.md), [TASK/G02...md](../../TASK/G02%20Design%20Gate%20%E2%80%93%20ph%C3%AA%20duy%E1%BB%87t%20tr%C6%B0%E1%BB%9Bc%20code.md) |

---

## 2. Kết quả & Bằng chứng Kiểm định của Phase G

1. **Test Plan & Ma trận Truy vết Nghiệm thu (`G01` — `DONE`):**
   - Chiến lược kiểm thử **9 lớp Docker-first** cho kiến trúc Next.js Full-stack + TypeScript strict + MySQL 8.x (Prisma), 4 môi trường (`Local → CI → Staging → Production`), 5 breakpoint (`360/390/768/1024/1440px`) + `200%` zoom, 4 timezone browser, và 8 Quality Gates xuyên suốt (`G02` → `F02`/`F03` → `C03` → `C12` → `Q01` → `Q09` → `R03` → `R05`).
   - Ánh xạ **100%** phạm vi kiểm thử: `FR-01`–`FR-07`/`FR-12`, `29/29` sub-AC, `14/14` NFR, `8/8` SCR, `8/8` UX-F, `23/23` TC (`TC-001`–`TC-023`), `13` nhóm Engine, `7/7` `T-DB`, `12/12` `CT-API`, `14/14` `SEC`, `3` negative scope guards (`NEG-SCOPE-01..03`) và `10` bộ fixture độc lập (không self-oracle, không `month = 13`, giữ `FR-07` mặc định `unavailable` tới khi pass `C07`–`C09`).
   - Reviewer Agent `3d22a429` xác nhận `APPROVED` (`4/4` AC pass, `208/208` links hợp lệ, `0` code/DB trước `G02`).
2. **Hồ sơ Design Gate Trước Code (`G02` — `IN_REVIEW`):**
   - Tổng hợp đầy đủ **`33/33` task thiết kế tiền đề đã `DONE`** (`A01`–`A04`, `S01`–`S15`, `U01`–`U13`, `G01`) kèm dẫn chiếu báo cáo review & các mốc phê duyệt Chủ dự án (`A01`, `A04`, `S08`, `S15`, `U02`–`U10`, `U13`).
   - Đối chiếu **100% Design Gate Checklist (`18/18` mục tại [MASTER_DESIGN.md §23](../MASTER_DESIGN.md#23-design-gate-checklist))**: `17/18` mục đã hoàn tất sẵn sàng với bằng chứng cụ thể; mục cuối cùng (`H-04`: *"Chủ dự án duyệt Design Gate và cho phép phát triển"*) chờ Chủ dự án ký duyệt tại `G02`.
   - Khẳng định minh bạch **`Accepted Scope`**, nhánh **Database MVP (`ADR-DB-001` Chế độ B — MySQL 8.x + Prisma cho 7 bảng `DATA-REF` trong `F01`/`F03`, giữ 7 bảng `P1`/`P2` ở future)**, trạng thái **`18/18` ADR** (`0` ADR cốt lõi ẩn/tự duyệt), và **`Blocked / Deferred Register`** (`DEF-G02-01`..`08`).
   - Xác minh thực tế trên repo: **`0` production code**, **`0` DB thật**, **`0` secrets**, **`0` broken Markdown links**.

---

## 3. Các Điểm `Blocking` Cần Chủ Dự Án Phê duyệt để Đóng Phase G (`G02`) & Mở khóa Phase F (`F01`–`F04`)

Chi tiết đầy đủ xem tại [docs/reviews/design-gate.md §5](./design-gate.md#5-danh-sách-blocking-tại-design-gate-g02--blocked--deferred-register):

1. **`BLK-G02-01`:** Phê duyệt Test Plan & Ma trận Nghiệm thu (`G01`: [04-testing-and-release.md](../04-testing-and-release.md), [test/traceability.md](../test/traceability.md)) cùng 8 Quality Gates (`C03`–`C09`, `C12`, `Q01`–`Q09`, `R03`, `R05`).
2. **`BLK-G02-02`:** Xác nhận cuối cùng **`Accepted Scope`** (`P0`, `P0*` `FR-07`, Out-of-scope `P1`–`P3`) và **Nhánh triển khai DB MVP (`ADR-DB-001` Chế độ B — 7 bảng `DATA-REF` trên MySQL 8.x + Prisma Docker-first trong `F01`/`F03`, 7 bảng `P1`/`P2` giữ ở future)**.
3. **`BLK-G02-03`:** Xác nhận **`Blocked / Deferred Register`** (`DEF-G02-01`..`08`: pin version `F01`/`C01`, danh mục lễ & 2 schemas `F03`, kiểm chứng độc lập & `verifiedSolarRange` `C03`–`C05`/`Q01`, cổng `FR-07` `C07`–`C09`, đồng bộ minor notes `DEF-U13-03`/`DEF-S15-06`, email hỗ trợ `TBD-09`, domain `SITE_URL` & VPS/ngân sách `R01`/`R05`, Playwright/axe-core/Perf `Q05`–`Q08`).
4. **`BLK-G02-04`:** Cấp lệnh phê duyệt chính thức **Design Gate `G02`** mở khóa **Phase F (`F01`–`F04`)** (vẫn bảo toàn các Gate kiểm soát phía sau: `C12`/`Q01`, `Q09`, `R01`, `R03`, `R05`).

> **Bước tiếp theo theo quy trình ([workflow.md](../project/workflow.md)):**
> 1. **Reviewer Agent** kiểm định kỹ thuật độc lập toàn bộ hồ sơ `G02` (`design-gate.md`, `decision-log.md`, `phase-G-summary.md`, `TASK/G02...md`) và kiểm tra ranh giới Pre-`G02`.
> 2. Sau khi Reviewer trả `APPROVED`, Coordinator trình **Chủ dự án phê duyệt tường minh `BLK-G02-01`..`04`**.
> 3. Chỉ sau khi có lệnh phê duyệt chính thức của Chủ dự án, Coordinator mới chuyển `G02` → `DONE`, đóng Phase G và khởi chạy **`F01` — Khởi tạo repository và workspace**.
