# LỊCH VIỆT — KẾ HOẠCH WORK BREAKDOWN STRUCTURE & TASK BACKLOG

**Phiên bản:** 1.0 — Proposed Plan  
**Ngày lập:** 17/12/2026  
**Đối tượng:** Product Owner, Google Antigravity, Developer, QA, DevOps  
**Tài liệu gốc:** Lich-Viet_Master-Design_v1.0.md (Master Design, 16/12/2026). Khi đưa vào repository, đặt tên chuẩn `docs/MASTER_DESIGN.md`.  
**Mục tiêu:** Antigravity có thể làm từng task độc lập có kiểm soát; người dùng review và duyệt trước khi chuyển tiếp.  
**Phạm vi:** Website Lịch Vạn Niên Việt Nam, web responsive trước; chưa làm native mobile.

> Đây là kế hoạch đề xuất, không phải trạng thái code đã hoàn thành. Tất cả task ở trạng thái TODO tại thời điểm lập. Các quyết định kỹ thuật, dataset lịch, UI và chi phí vẫn phải được duyệt. Tài liệu này chi tiết hóa backlog Master Design, không thay thế yêu cầu gốc; nếu xung đột phải làm rõ và cập nhật ADR được duyệt.

## 1. Tổng quan tiến độ và thứ tự thực hiện

- **91 task** tổng cộng, gồm **80 task P0/MVP (trong đó 3 task dữ liệu văn hóa có điều kiện)** và **11 mục mở rộng P1/P2/P3**.
- Bắt đầu bằng **task A01**, sau đó triển khai theo dependency trong bảng bên dưới.
- **Hiện tại chỉ thực hiện A, S, U, G (Design Phase)**: nghiên cứu, thiết kế, mockup và prototype riêng. Không scaffold production app, tạo DB thật hoặc triển khai production trước G02.
- S và U có thể thực hiện từng nhánh song song sau khi dependency tương ứng hoàn tất; không để UI tự đặt schema/route trái thiết kế.
- Mở từng task trong Antigravity, làm xong, review evidence, cập nhật status rồi mới chuyển task kế tiếp.
- R01 có thể được chuẩn bị sớm sau khi G02/S14 được duyệt (research/decision hosting); các bước triển khai staging/prod vẫn theo dependency tương ứng.

| Phase | Task | Số lượng | Đầu ra chính |
|---|---|---:|---|
| Khởi động & Requirement | A01–A04 | 4 | Chốt phạm vi, quy định AI và các yêu cầu kiểm thử được. |
| System Design, Calendar Rules & Database Design | S01–S15 | 15 | Thiết kế kiến trúc, thuật toán/nguồn, data model, DB và API/route/cache trước code. |
| UI/UX Design từng màn hình | U01–U13 | 13 | Thiết kế riêng từng màn hình, desktop và mobile browser; prototype + component + state matrix. |
| Design Gate & Test Plan | G01–G02 | 2 | Chốt QA plan và phê duyệt thiết kế. |
| Foundation / Project Setup | F01–F04 | 4 | Khởi tạo project, tooling, test, CI và source manifest. |
| Calendar Engine | C01–C12 | 12 | Phát triển và xác minh lõi lịch dương/âm, dữ liệu văn hóa và aggregate. |
| Web Implementation | W01–W15 | 15 | Triển khai UI từng màn hình, shared components, SEO và security. |
| Quality Assurance & UAT Preparation | Q01–Q09 | 9 | Kiểm thử chức năng, dữ liệu, giao diện, accessibility, SEO, bảo mật và regression. |
| Staging, Deploy & Operations | R01–R06 | 6 | Chốt hosting và ngân sách, staging, UAT, release, vận hành. |
| Backlog mở rộng sau MVP | X01–X11 | 11 | Các ý tưởng P1/P2/P3, không chạy tự động sau MVP. |

### 1.1 Sơ đồ workflow (định tính)

```mermaid
flowchart TD
  A[A: Requirement + Rules] --> S[S: System Design + DB Design]
  A --> U[U: UI/UX theo từng màn]
  S --> U
  S --> G[G: Test plan + Design Gate]
  U --> G
  G -->|Chủ dự án duyệt| F[F: Foundation]
  F --> C[C: Calendar Engine]
  F --> W[W: Web Implementation]
  C --> W
  C --> Q[Q: QA + nghiệm thu]
  W --> Q
  G --> R1[R01: Hosting decision]
  R1 --> R2[R02: Staging]
  W --> R2
  Q --> R3[R03–R04: UAT + Runbook]
  R2 --> R3
  R3 -->|Chủ dự án duyệt| R5[R05: Production]
  R5 --> R6[R06: Monitor]
  R6 -. Phê duyệt scope mới .-> X[X: P1/P2/P3]
```

Sơ đồ là overview; dependency trên từng task là chuẩn chi tiết. Task ID cố định để dùng trong Git branch, report, test traceability và history của Antigravity.

## 2. Quy ước thực hiện

### 2.1 Priority, size và trạng thái

| Giá trị | Ý nghĩa |
|---|---|
| P0 | Bắt buộc trong MVP/gate |
| P0* | FR-07 có điều kiện: chỉ công bố nguồn/rule đã xác minh; nếu không có nguồn, chủ dự án duyệt defer và cung cấp unavailable contract + test trước task phụ thuộc |
| P1/P2/P3 | Backlog sau MVP, chỉ bắt đầu khi duyệt phạm vi mới |
| S | Task nhỏ (thường một artifact hoặc một nhóm thay đổi hẹp) |
| M | Task trung bình (một spec, màn hình, module hoặc nhóm test) |
| L | Task phức tạp, cần plan riêng và có thể tách subtasks trước triển khai |

S/M/L là **độ phức tạp tương đối**, không phải số giờ làm việc, deadline hay cam kết thời gian. Sau G02, để Antigravity lập estimate từng task theo version công nghệ, khối lượng tài liệu, nguồn dữ liệu thực tế, tốc độ review và môi trường phát triển. Không ước lượng cả roadmap chỉ theo thời gian AI sinh code.

| Status | Điều kiện |
|---|---|
| TODO | Chưa bắt đầu (`open` trong `TASK/`) |
| IN_PROGRESS | Đã chọn task, dependencies đủ, Developer Agent đang thực hiện (`inprogress` trong `TASK/`) |
| BLOCKED | Thiếu dữ liệu, chưa được Chủ dự án duyệt Gate/scope/chi phí, môi trường lỗi hoặc dependency chưa hoàn tất |
| IN_REVIEW | Developer đã có đầu ra và evidence, chờ Reviewer Agent độc lập kiểm tra (`inprogress` trong `TASK/`) |
| REQUEST_CHANGES | Reviewer Agent phát hiện lỗi/thiếu sót; Developer sửa lại để review vòng tiếp theo (tối đa 3 vòng; quá 3 vòng báo Chủ dự án) |
| APPROVED | Reviewer Agent xác nhận đạt 100% AC qua kiểm tra độc lập; chờ Coordinator cập nhật `DONE` (hoặc chờ Chủ dự án nếu là Gate bắt buộc) |
| DONE | Đạt AC + DoD, đã qua Reviewer `APPROVED` (và Chủ dự án duyệt nếu task là gate/decision); đổi tên file `TASK/<ID> <Tiêu đề> (done).md` |
| DEFERRED_APPROVED | Chỉ dùng khi chủ dự án đồng ý bỏ/hoãn scope, ghi ADR và fallback cần thiết; downstream vẫn phải có contract/test |

Mỗi task có một dòng status trong heading dưới đây và một file tương ứng trong `TASK/`. Luồng chuẩn: `TODO → IN_PROGRESS → IN_REVIEW → APPROVED / REQUEST_CHANGES → DONE` (tối đa 3 vòng review); lưu evidence vào `docs/project/task-log.md`. Dependency được xem là thỏa mãn khi DONE, hoặc DEFERRED_APPROVED có fallback đã duyệt, test được và không xóa yêu cầu của task phụ thuộc.

### 2.2 Definition of Ready (DoR) — trước khi bắt đầu một task

- Đọc Master Design, task này, các ADR đã Accepted và output của task phụ thuộc.
- Dependency DONE; vấn đề mở không được ảnh hưởng đến AC. Các giả định mới ghi Proposed; không tự coi là quyết định cuối.
- Phạm vi, đầu ra, target files và AC rõ; nếu task L thì lập 2–5 subtasks ngắn trước khi code.
- Tạo plan có bước thực hiện, kiểm tra và cách rollback. Không bắt đầu task khác nếu không cần để hoàn thành task hiện tại.
- Chưa có Design Gate G02 được duyệt: chỉ làm tài liệu/mockup/prototype tách biệt, không code production hoặc khởi tạo infrastructure.

### 2.3 Definition of Done (DoD) — sau mỗi task

- Hoàn thành tất cả acceptance criteria riêng; không bỏ test, không hạ expected để che lỗi, không thêm fake data production.
- Với task thiết kế: artifact đúng đường dẫn (hoặc ghi path thực tế), sơ đồ/contract/decision/edge cases/source rõ, review được. Với UI design: kèm desktop và mobile web khi phù hợp, các trạng thái và bằng chứng review; ảnh mockup chỉ là tham chiếu, không phải code hoàn chỉnh.
- Với task code: diff gọn đúng scope, strict type, lint/typecheck/test/build phù hợp, chạy thật và ghi kết quả. Với task UI: mở browser/Playwright, kiểm tra viewport và chụp screenshot; không có nút giả hay lỗi console nghiêm trọng.
- Với API/DB tương lai: migration/rollback/schema/permissions/constraints và kiểm thử data integrity khi áp dụng; tuyệt đối không tự tạo DB production hoặc dùng dữ liệu cá nhân thật.
- Ghi rõ files changed, commands/results, AC đạt/chưa đạt, assumptions, risks, blockers, screenshot/test report paths, đề xuất next task.
- Chuyển `IN_REVIEW` để **Reviewer Agent độc lập** kiểm tra trực tiếp file, `git diff`, tài liệu gốc, AC và chạy kiểm thử độc lập (tối đa 3 vòng `REQUEST_CHANGES`). Developer không tự duyệt `APPROVED` hay tự đánh dấu `DONE`; Reviewer không tự sửa implementation.
- Chỉ khi Reviewer `APPROVED`, Coordinator mới cập nhật `DONE` và `task-log.md`. Các gate, phạm vi MVP, thay đổi kiến trúc, UI Design System, `G02`, release, thao tác phá hủy dữ liệu hoặc phát sinh chi phí phải do chủ dự án phê duyệt. Không tự approve hoặc tự deploy/public/purchase.
- Git commit/PR chỉ khi phù hợp quy trình đã duyệt; không push, merge, force, xóa dữ liệu hoặc tạo dịch vụ trả phí nếu chưa được phép.

## 3. Quyết định thiết kế Database (đặc biệt quan trọng)

**Mục tiêu của S07–S10 là thiết kế data model và database bài bản**, không phải bỏ qua DB. Dự án cần xử lý:
- Data computed: ngày dương/âm, Can Chi, grid; một Calendar Engine chung, không cần lưu mọi ngày.
- Reference data: rule versions, nguồn, ngày lễ, nội dung đã duyệt, schema và versioning.
- Persistent state về sau: tài khoản, CMS, reminder, device, notification, audit. Có thể cần database.

**Đề xuất MVP hiện tại:** Next.js + TypeScript + Calendar Engine + dữ liệu versioned trong repository. Không bắt buộc Laravel, PostgreSQL, Redis, dịch vụ backend riêng. S08 là điểm ra quyết định với Product Owner. ERD/schema vật lý tương lai vẫn được thiết kế ở S09–S10, nhưng không tạo migration/DB thật nếu ADR-DB-001 chọn MVP stateless.

Nếu Product Owner quyết định có DB ngay trong MVP, **dừng sau S08 để cập nhật scope, ADR, dependency và WBS**: thêm một nhánh thực hiện DB (setup local/staging, migrations, seed, repository/transactions, permission, integration, backup/restore) trước các task engine/web phụ thuộc. Không tự giả định DB đã được phê duyệt.

Các bảng dự phòng cần đặc tả trong ERD/schema (tên/fields chỉ là đề xuất, kiểm tra lại ở S09–S10):
- rule_sources, rule_versions, holiday_rules / holiday_overrides (nếu quản trị bằng DB), content_articles.
- users, user_settings, reminders, user_devices, notifications, audit_logs (nếu có tài khoản và CMS/reminder).
- Mỗi entity cần field, type, nullable, default, PK/FK/unique/check, index theo query, cardinality, quyền sở hữu, lifecycle, nguồn và retention.
- Dữ liệu lịch core vẫn do engine tính từ nguồn/quy tắc đã version hóa, không tạo SQL row cho mọi ngày một cách vô cớ.

## 4. Kế hoạch thiết kế từng màn hình

| Màn hình | Design task | Code task | AC gốc | Kiểm thử chính |
|---|---|---|---|---|
| App Shell/chung | U03 | W01/W03 | NFR-06/07 | Q05/Q06 |
| SCR-01 Hôm nay | U04 | W06 | AC-01 | Q02/Q04 |
| SCR-02 Lịch ngày | U05 | W07 | AC-02/07 | Q02/Q04 |
| SCR-03 Lịch tháng | U06 | W08 | AC-03 | Q02/Q05 |
| SCR-04 Lịch năm | U07 | W09 | AC-04 | Q02/Q05 |
| SCR-05 Đổi ngày | U08 | W10/W11 | AC-05 | Q03/Q05 |
| SCR-06 Ngày lễ | U09 | W12 | AC-06 | Q03/Q05 |
| SCR-07 Giới thiệu/nguồn/chính sách/lỗi | U10 | W13 | AC-02 + NFR | Q02/Q07/Q08 |
| Responsive / trạng thái toàn hệ thống | U11 | W01–W15 | NFR-06/07 | Q05/Q06 |
| Clickable prototype | U12 | Không production code | User flows | U13 |

Mỗi screen design task phải tạo một **screen specification** gồm:
1. Mục tiêu, user journey, route, liên kết tới FR/AC.
2. Layout wireframe + high-fidelity (desktop 1440px và mobile browser 390px, kiểm tra thêm 360/768/1024).
3. Data fields, nguồn hiển thị (engine, reviewed rules, content), interaction và states (default, selected, today, holiday, error, unavailable…).
4. Navigation, keyboard, focus/readability, contrast, responsive, component mapping.
5. Mockup image/asset hoặc prototype lưu theo task, có manifest/literal data minh họa hoặc verified fixture.
6. Acceptance checklist và screenshot/prototype evidence.
7. Review với Product Owner trước U13. Nếu dùng công cụ tạo ảnh Antigravity để tạo mockup, ảnh là tham chiếu; không tự coi chữ/ngày lịch trong ảnh là dữ liệu thật.

## 5. Task chi tiết (thực hiện theo thứ tự dependency)

Mỗi task có mã, priority, size, prerequisite, công việc, đầu ra dự kiến và acceptance criteria. Các đường dẫn là **target deliverables**, chưa phải file nằm sẵn trong repository. Nếu cần chỉnh đường dẫn, cập nhật docs/task-log, không tạo duplicate chiếu theo tên khác.

### PHASE A — Khởi động & Requirement (4 task)

**Mục tiêu:** Chốt phạm vi, quy định AI và các yêu cầu kiểm thử được.

**Exit gate:** A04: phạm vi P0, assumptions, quyết định chưa chốt được ghi rõ.

#### A01 — Chốt phạm vi MVP và mục tiêu sản phẩm

- **Status:** DONE | **Priority:** P0 | **Size:** S
- **Depends on:** —
- **Công việc:** Đọc Master Design; đối chiếu FR-01–16, mục tiêu SEO, nhóm người dùng; tách P0/P1/P2; xác nhận web responsive, không native app.
- **Đầu ra:** docs/00-product-brief.md
- **Acceptance Criteria:** Có bảng In/Out of scope, FR/AC liên kết, các giả định đánh dấu Proposed; chủ dự án duyệt P0.

#### A02 — Lập quy ước quản lý dự án và AI

- **Status:** DONE | **Priority:** P0 | **Size:** S
- **Depends on:** A01
- **Công việc:** Tạo hướng dẫn tiếng Việt cho Antigravity theo mô hình Multi-Agent Development (Developer Agent + Reviewer Agent độc lập, vòng review tối đa 3 lần `TODO → IN_PROGRESS → IN_REVIEW → APPROVED/REQUEST_CHANGES → DONE`), đọc docs, lập kế hoạch, chờ duyệt Gate, test/review, bảo mật, Docker-first, Next.js+TS+MySQL; quy ước task ID (`TASK/`), nhánh Git và đề xuất Dynamic Workflow tái sử dụng.
- **Đầu ra:** AGENTS.md; docs/project/workflow.md; .agents/agents/developer.md; .agents/agents/reviewer.md; .agents/workflows/04-multi-agent-review-loop.md; .agents/workflows/scripts/task_review_loop.py
- **Acceptance Criteria:** AI không tự code ngoài scope và không code trước G02; Developer/Reviewer tách context độc lập (Reviewer không sửa file, Developer không tự duyệt); có rule cấm bịa dữ liệu lịch, cấm sửa AC/bỏ test và cấm đánh dấu Done khi chưa có kết quả review độc lập; giữ nguyên task ID/dependency/gate trong PLAN TASK.md.

#### A03 — Phân tích yêu cầu chi tiết và ma trận truy vết

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** A01
- **Công việc:** Chuẩn hóa FR/AC từ Master Design, xác định input/output, trạng thái, edge case, loại yêu cầu dữ liệu; liên kết SCR/TC/NFR; ghi câu hỏi TBD.
- **Đầu ra:** docs/requirements/traceability.md
- **Acceptance Criteria:** Mỗi FR P0 có AC kiểm thử được; FR-07 có gate nguồn dữ liệu; không bỏ sót màn hình.

#### A04 — Chốt release policy và câu hỏi mở

- **Status:** DONE | **Priority:** P0 | **Size:** S
- **Depends on:** A01,A03
- **Công việc:** Xác nhận scope, tên tạm, mốc review, quy tắc xử lý thiếu dữ liệu FR-07, chính sách nội dung dân gian, phạm vi P1/P2.
- **Đầu ra:** docs/adr/ADR-001-002-016.md; docs/project/decision-log.md
- **Acceptance Criteria:** Định rõ phần nào Accepted/Proposed/TBD; không tự mặc định approve; các blockers có owner.

### PHASE S — System Design, Calendar Rules & Database Design (15 task)

**Mục tiêu:** Thiết kế kiến trúc, thuật toán/nguồn, data model, DB và API/route/cache trước code.

**Exit gate:** S15: System Design được review; TBD quan trọng không bị che giấu.

#### S01 — Khảo sát nguồn lịch âm Việt Nam và license

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** A03,A04
- **Công việc:** So sánh thuật toán, thư viện, bảng tra và hybrid; xác minh nguồn, quyền sử dụng, giới hạn dữ liệu, quy ước Việt Nam; lập phương án đối chiếu độc lập.
- **Đầu ra:** docs/research/lunar-calendar-sources.md
- **Acceptance Criteria:** Có link/tài liệu gốc, ngày kiểm tra, license và matrix trade-off; không chọn thư viện chỉ vì tên hay round-trip.

#### S02 — Chốt phạm vi năm, timezone và nguyên tắc ngày dân dụng

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** S01
- **Công việc:** Đề xuất range dương/âm thực tế, quy ước UTC+7/Asia/Ho_Chi_Minh, giờ hiện tại, Gregorian, biên lịch sử, tháng nhuận; ghi phương pháp đã chọn và nguyên nhân.
- **Đầu ra:** docs/adr/ADR-005-006-007.md; docs/03-calendar-rules.md
- **Acceptance Criteria:** Có range phát hành được đề xuất dựa trên dữ liệu, xử lý lunar year lệch biên; ghi rõ quyết định cần duyệt, không tuyên bố 1900–2100 đã đúng.

#### S03 — Đặc tả Calendar Engine và fixture plan

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** S02
- **Công việc:** Tách solar/lunar/astronomy/Can Chi/solar terms/holidays; xác định inputs, outputs, Result/errors, dependency, version quy tắc; thiết kế golden fixtures và property tests.
- **Đầu ra:** docs/design/calendar-engine.md; docs/research/fixture-manifest.md
- **Acceptance Criteria:** API nội bộ, model ngày âm có isLeapMonth rõ; từng ca biên và nguồn expected result độc lập được mô tả.

#### S04 — Đặc tả Can Chi, tiết khí và giờ hoàng đạo

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** S01,S02
- **Công việc:** Xác định quy ước chuyển năm/tháng/ngày và lịch pháp, mô hình thời điểm tiết khí, cách xử lý giờ Tý qua nửa đêm; nguồn và rule version riêng.
- **Đầu ra:** docs/design/cultural-rules.md; docs/adr/ADR-008.md
- **Acceptance Criteria:** Có bộ quy tắc được xác minh hoặc trạng thái TBD/blocked, test plan, disclaimer; nếu chưa đủ thì thiết kế unavailable, chủ dự án duyệt phạm vi FR-07.

#### S05 — Thiết kế nguồn dữ liệu ngày lễ, quy tắc và cập nhật

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** S01,S02
- **Công việc:** Phân nhóm lễ chính thức, kỷ niệm, truyền thống; rule dương/âm, tháng nhuận, override theo năm, sort/dedup; tách ngày kỷ niệm với nghỉ thực tế.
- **Đầu ra:** docs/design/holiday-rules.md; docs/adr/ADR-014.md
- **Acceptance Criteria:** Schema + ví dụ minh họa có nhãn, nguồn/license, lifecycle draft/published, cách sửa và version hóa.

#### S06 — Thiết kế kiến trúc tổng thể

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** A03,S02,S03
- **Công việc:** So sánh Next.js-only, backend riêng, SSG/SSR; vẽ context, component, module boundaries, dependencies, deployment context; chốt tech stack đề xuất.
- **Đầu ra:** docs/01-system-design.md; docs/adr/ADR-003-004.md
- **Acceptance Criteria:** Calendar Engine độc lập với Web; kiến trúc đáp ứng FR/NFR, trade-offs và TBD rõ; không mặc định thêm Laravel/Redis/DB.

#### S07 — Thiết kế data model MVP không cần DB

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** S03,S05,S06
- **Công việc:** Vẽ conceptual model cho SolarDate/LunarDate/DayInfo/MonthGrid/YearOverview/HolidayRule/Occurrence/RuleSource/RuleVersion; thiết kế schema file dữ liệu và provenance.
- **Đầu ra:** docs/design/data-model.md; docs/design/data-dictionary.md
- **Acceptance Criteria:** Có data dictionary field/type/range/required/example/constraint/source; contract không trộn timestamp và civil date; file tĩnh hợp lệ và version hóa được.

#### S08 — Đánh giá và quyết định nhu cầu database

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** S06,S07
- **Công việc:** Phân loại dữ liệu calculated, reference, content, user state; so sánh source-controlled files, SQLite, PostgreSQL; đánh giá chi phí vận hành, SEO, backup, update, mô hình future.
- **Đầu ra:** docs/adr/ADR-DB-001.md
- **Acceptance Criteria:** ADR nêu lựa chọn, điều kiện kích hoạt DB, impact bảo mật, cách chuyển đổi. Default đề xuất MVP stateless; chờ chủ dự án duyệt.

#### S09 — Thiết kế ERD database dự phòng

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** S07,S08
- **Công việc:** Thiết kế logical ERD cho rule_sources, rule_versions, holiday/content rules nếu CMS, articles, users, user_settings, reminders, devices, notifications, audit_logs nếu mở rộng. Chỉ rõ cardinality, PK/FK, ownership, lifecycle và bảng thuộc phase nào.
- **Đầu ra:** docs/design/database-erd.md
- **Acceptance Criteria:** ERD có quan hệ, không lưu tất cả lịch ngày nếu không cần; distinction MVP files vs future DB; không tạo migration.

#### S10 — Thiết kế schema vật lý và phương án migration DB

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** S09
- **Công việc:** Mô tả field/type/null/default/unique/check, index theo truy vấn, timezone, retention, authorization, backup/restore; migration & seed, versioning, rollback và truy vết nguồn. Nếu không DB, ghi thiết kế tham khảo future.
- **Đầu ra:** docs/design/database-physical-design.md
- **Acceptance Criteria:** Có bảng chi tiết, index rationale, constraint ngăn dữ liệu âm lịch sai và plan kiểm thử; không triển khai DB trước ADR accepted.

#### S11 — Thiết kế service interface, error model và API contract

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** S03,S06,S07
- **Công việc:** Định nghĩa method validate/convert/day/month/year/holidays và error codes; web route adapter, DTO/types; phương án REST API v1 dự phòng nếu sau này cần mobile/DB.
- **Đầu ra:** docs/design/interfaces.md
- **Acceptance Criteria:** Request/response minh họa, validation và versioning; không duplicate phép tính; API riêng chỉ đề xuất có điều kiện.

#### S12 — Thiết kế route, điều hướng và SEO

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** S06,S11
- **Công việc:** Chốt URL date/month/year, query day, invalid/noncanonical route, canonical, sitemap index policy, metadata, SSR/SSG/ISR; xác định noindex staging và deep link.
- **Đầu ra:** docs/design/routing-seo.md
- **Acceptance Criteria:** Route matrix đủ mỗi SCR, HTTP status và back/forward/reload; không tạo mass thin pages hoặc dữ liệu giả.

#### S13 — Thiết kế clock, render, state và cache

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** S02,S06,S11,S12
- **Công việc:** Vẽ sequence home/day/month/converter; server/client shared engine, URL state, TTL home đến nửa đêm VN, fixed date cache theo rule version, invalidation, fallback.
- **Đầu ra:** docs/design/render-cache.md
- **Acceptance Criteria:** Có luồng trước/sau nửa đêm, timezone khác, update rule, outage; tránh SSR hydration mismatch và fetch N+1.

#### S14 — Thiết kế bảo mật, privacy và vận hành

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** S06,S08,S12,S13
- **Công việc:** Threat model date/route, resource abuse, XSS, secrets, logs, dependency, stage/prod, rate limit, HTTPS, monitoring, backup/rollback phù hợp kiến trúc.
- **Đầu ra:** docs/design/security-operations.md
- **Acceptance Criteria:** Risk/control/test mapping, không PII không cần thiết; future DB/auth có barrier riêng, deployment không tự ý công khai.

#### S15 — Nghiệm thu System Design

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** S03,S04,S05,S06,S10,S11,S12,S13,S14
- **Công việc:** Tổng hợp system, data, DB, contracts, route, cache, security; kiểm tra sơ đồ và các ADR; review với chủ dự án.
- **Đầu ra:** docs/reviews/system-design-review.md; docs/adr/index.md
- **Acceptance Criteria:** ADR bắt buộc có quyết định/owner; unresolved issues ghi Blocking hoặc Deferred. System Design được duyệt trước Design Gate.

### PHASE U — UI/UX Design từng màn hình (13 task)

**Mục tiêu:** Thiết kế riêng từng màn hình, desktop và mobile browser; prototype + component + state matrix.

**Exit gate:** U13: mockup/prototype và design system được chủ dự án duyệt.

#### U01 — Thiết kế sitemap và user flows

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** A03,A04,S12
- **Công việc:** Vẽ information architecture, header/footer, luồng Hôm nay → tháng → ngày, năm → tháng, converter hai chiều, lễ → ngày, lỗi → recovery.
- **Đầu ra:** docs/02-ui-ux-design.md; docs/design/flows.md
- **Acceptance Criteria:** Mọi FR P0 có đường vào/ra, deep link, keyboard/error recovery; không có menu P1/P2 chưa hoạt động.

#### U02 — Thiết kế nhận diện và design tokens

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** U01
- **Công việc:** Đề xuất 2–3 concept riêng, palette đỏ son/kem hoặc phương án khác, font tiếng Việt, spacing, grid, radius, logo/icon; review license/contrast.
- **Đầu ra:** docs/design/design-system.md; docs/design/assets/manifest.md
- **Acceptance Criteria:** Chủ dự án chọn concept; token semantic và sample UI có thể tái sử dụng; không sao chép giao diện.

#### U03 — Thiết kế App Shell và component shared

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** U02,S11
- **Công việc:** Header desktop, mobile menu, footer, breadcrumbs, DateNavigator, date picker, calendar cells, day hero, info card, result/error; quy tắc aria/focus, trạng thái.
- **Đầu ra:** docs/design/screens/SCR-00-shell.md; docs/design/components.md
- **Acceptance Criteria:** Component matrix rõ props/variants/usage, responsive 360–1440px, touch/keyboard, heading hierarchy; không thêm filler.

#### U04 — Thiết kế SCR-01 Trang chủ Hôm nay

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** U03,S13
- **Công việc:** Wireframe + high-fidelity desktop/mobile: hero ngày dương/âm, thứ, nguồn, tháng rút gọn, navigation, lễ; nội dung cập nhật lúc đổi ngày; trạng thái unavailable.
- **Đầu ra:** docs/design/screens/SCR-01-home.md; docs/design/mockups/SCR-01/
- **Acceptance Criteria:** Ngày âm/dương nổi bật, đúng thứ tự đọc, flow chọn ngày/CTA, 360/390/768/1024/1440 không tràn; mock data ghi rõ minh họa.

#### U05 — Thiết kế SCR-02 Lịch ngày

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** U03,S03,S04
- **Công việc:** Wireframe + hifi: hero, ngày trước/sau, date picker, copy link, Can Chi/tiết khí/giờ tốt, lễ, disclaimer, nút biên range, unavailable/empty.
- **Đầu ra:** docs/design/screens/SCR-02-day.md; docs/design/mockups/SCR-02/
- **Acceptance Criteria:** Mỗi dữ liệu hiển thị có nguồn contract; thông tin dân gian tách rõ; CTA/keyboard/focus/disabled đúng, desktop/mobile được duyệt.

#### U06 — Thiết kế SCR-03 Lịch tháng

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** U03,S03,S12
- **Công việc:** Wireframe + hifi grid 7 cột, day/âm, tháng nhuận, today vs selected, holiday marker, adjacent month, prev/next/picker, detail panel và query state.
- **Đầu ra:** docs/design/screens/SCR-03-month.md; docs/design/mockups/SCR-03/
- **Acceptance Criteria:** Tháng 28–31 ngày, 6 tuần, date boundary, class state dễ phân biệt ngoài màu; mobile giữ đủ 7 cột, panel dưới grid.

#### U07 — Thiết kế SCR-04 Lịch năm

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** U03,S03,S12
- **Công việc:** Wireframe + hifi 12 mini months, năm trước/sau/picker, highlight today/lễ, link tới tháng, responsive 1–4 cột.
- **Đầu ra:** docs/design/screens/SCR-04-year.md; docs/design/mockups/SCR-04/
- **Acceptance Criteria:** Có đủ 12 tháng; số ngày đọc được; không tạo hàng trăm tab stop thừa, điều hướng rõ.

#### U08 — Thiết kế SCR-05 Đổi ngày âm dương

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** U03,S03,S11
- **Công việc:** Wireframe + hifi hai tab/chiều, date inputs, tháng thường/nhuận, validation invalid/range, result/edit/reset/copy, link lịch ngày.
- **Đầu ra:** docs/design/screens/SCR-05-converter.md; docs/design/mockups/SCR-05/
- **Acceptance Criteria:** Không mơ hồ tháng nhuận; error gắn field; result cũ không gây hiểu nhầm; bàn phím/touch sử dụng được; form desktop/mobile approved.

#### U09 — Thiết kế SCR-06 Ngày lễ

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** U03,S05,S12
- **Công việc:** Wireframe + hifi năm, filter, nhóm tháng, card/list ngày, loại lễ, link chi tiết, empty, nguồn/ghi chú lịch nghỉ.
- **Đầu ra:** docs/design/screens/SCR-06-holidays.md; docs/design/mockups/SCR-06/
- **Acceptance Criteria:** Phân biệt lễ/kỷ niệm/truyền thống; không khẳng định lịch nghỉ thiếu nguồn; bộ lọc và mobile layout rõ.

#### U10 — Thiết kế SCR-07 Giới thiệu, nguồn, chính sách và lỗi

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** U03,S12,S14
- **Công việc:** Thiết kế page phương pháp/nguồn, chính sách, 404, invalid date/out-of-range, server error/retry; phiên bản rule, kênh feedback nếu đã chốt.
- **Đầu ra:** docs/design/screens/SCR-07-support.md; docs/design/mockups/SCR-07/
- **Acceptance Criteria:** Các lỗi có hướng hồi phục; không lộ stack; trang nguồn ghi phạm vi hỗ trợ/giới hạn; không logo/text giả.

#### U11 — Thiết kế responsive, accessibility và state matrix

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** U04,U05,U06,U07,U08,U09,U10
- **Công việc:** Review toàn bộ mockup ở 360, 390, 768, 1024, 1440 px; 200% zoom, contrast, keyboard, focus, touch, reduced motion; loading, error, unavailable, empty, selected/today.
- **Đầu ra:** docs/design/responsive-a11y.md; docs/design/state-matrix.md
- **Acceptance Criteria:** Có annotated mockup/evidence theo viewport, không overflow/overlap; trạng thái phức tạp và error có thể hiểu được.

#### U12 — Tạo prototype tương tác UI/UX

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** U04,U05,U06,U07,U08,U09,U10,U11
- **Công việc:** Dùng mockup đã chọn và prototype tách biệt (không production); nối các luồng chính, chuyển ngày, converter, tháng/năm, lỗi; dùng fixture đã verify hoặc nhãn minh họa.
- **Đầu ra:** docs/design/prototype/; docs/design/prototype-guide.md
- **Acceptance Criteria:** Prototype click được, không link chết trong flow mục tiêu; có hướng dẫn demo, có đủ desktop/mobile, ghi rõ giới hạn dữ liệu.

#### U13 — Review chất lượng mockup và duyệt UI/UX

- **Status:** DONE | **Priority:** P0 | **Size:** S
- **Depends on:** U12
- **Công việc:** So sánh prototype với từng SCR/AC; review typography, bố cục, navigation, nguồn/license assets, data mapping; thu feedback và sửa các lỗi.
- **Đầu ra:** docs/reviews/ui-ux-review.md
- **Acceptance Criteria:** Chủ dự án duyệt phiên bản mockup; asset manifest và screen specs đồng bộ, vấn đề chưa duyệt thành blocker rõ.

### PHASE G — Design Gate & Test Plan (2 task)

**Mục tiêu:** Chốt QA plan và phê duyệt thiết kế.

**Exit gate:** G02: nhận phê duyệt rõ ràng để chuyển sang development.

#### G01 — Thiết kế test plan và ma trận nghiệm thu

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** S15,U13
- **Công việc:** Map FR/AC/NFR với fixture, unit/integration/E2E/SEO/QA, môi trường, timezone, viewport và tiêu chí pass; định nghĩa severity và evidence.
- **Đầu ra:** docs/04-testing-and-release.md; docs/test/traceability.md
- **Acceptance Criteria:** Mỗi P0 có test có expected result; fixture nguồn độc lập; trường hợp P0 có điều kiện rõ; test plan được review.

#### G02 — Design Gate – phê duyệt trước code

- **Status:** DONE | **Priority:** P0 | **Size:** S
- **Depends on:** A04,S15,U13,G01
- **Công việc:** Đối chiếu Design Gate checklist trong Master Design, ADR và thiết kế DB; chốt scope/range/nguồn/culture/tech/visuals; xác nhận DB chỉ future hoặc branch triển khai.
- **Đầu ra:** docs/reviews/design-gate.md; docs/project/decision-log.md
- **Acceptance Criteria:** Có lời duyệt rõ của chủ dự án, accepted scope và blocked/deferred list. Không chạy task F trở đi nếu chưa được phép.

### PHASE F — Foundation / Project Setup (4 task)

**Mục tiêu:** Khởi tạo project, tooling, test, CI và source manifest.

**Exit gate:** F04: workspace chạy được, lệnh kiểm tra thật và rules cập nhật.

#### F01 — Khởi tạo repository và workspace

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** G02
- **Công việc:** Thiết lập **Docker-first Development** (`Dockerfile`, `docker-compose.yml` với container `app` port 3000 + `mysql` port nội bộ 3306 + volume, `Makefile` để chạy `make up` / `docker compose up -d`, migration, test, build trong container); chọn version stable theo ADR, workspace Next.js/TS strict, pnpm, `.gitignore`, `.env.example`.
- **Đầu ra:** Dockerfile; docker-compose.yml; Makefile; package.json; pnpm-workspace.yaml; lockfile; apps/web/; packages/calendar-engine/; README.md
- **Acceptance Criteria:** Chạy `make up` hoặc `docker compose up -d` khởi động thành công `app` + `mysql` không cần cài Node/MySQL/pnpm trên máy host; dev/migration/test/build chạy trong container; versions/commands documented; không commit secret.

#### F02 — Thiết lập code quality và test infrastructure

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** F01
- **Công việc:** Cấu hình lint, format, typecheck, unit/integration/E2E runner, coverage, CI build; kiểm tra boundaries package.
- **Đầu ra:** eslint/prettier/tsconfig; test config; scripts; CI quality workflow
- **Acceptance Criteria:** Các lệnh lint/typecheck/test/build chạy thật; CI fail khi lỗi; coverage report có baseline; docs hướng dẫn.

#### F03 — Thiết lập schema và dữ liệu nguồn MVP

- **Status:** DONE | **Priority:** P0 | **Size:** S
- **Depends on:** F01,S07
- **Công việc:** Tạo thư mục versioned JSON/TS/schema (`data/calendar/`), source registry, draft/published policy, validate 6 bước; triển khai nhánh MySQL + Prisma theo `ADR-DB-001` Chế độ B (schema 7 bảng `DATA-REF`, migrations, permissions `lichviet_ro`/`lichviet_migrator`, idempotent seed/import & publish/rollback CLI, integration test trong Docker).
- **Đầu ra:** apps/web/prisma/; apps/web/data/calendar/; packages/calendar-engine/src/data/; schema validator; import/publish/rollback CLI; provenance manifest
- **Acceptance Criteria:** Schema validate (JSON Schema Draft 2020-12 & Prisma migrate); rule_version/source_refs bắt buộc; dữ liệu draft không xuất public; parity File vs MySQL pass; không có mock đưa vào release.

#### F04 — Thiết lập môi trường và rule AI triển khai

- **Status:** DONE | **Priority:** P0 | **Size:** S
- **Depends on:** F01,F02
- **Công việc:** Cập nhật quy ước sau Design Gate, lệnh test thật, code boundaries, branch per task, ghi evidence, cách dùng /plan nếu hỗ trợ; bảo vệ credentials.
- **Đầu ra:** AGENTS.md; docs/project/commands.md; docs/project/task-log.md
- **Acceptance Criteria:** AI đọc đúng docs; mọi task có reporting format; không ghi secret hoặc tự deploy.

### PHASE C — Calendar Engine (12 task)

**Mục tiêu:** Phát triển và xác minh lõi lịch dương/âm, dữ liệu văn hóa và aggregate.

**Exit gate:** C12: độ chính xác đã đối chiếu độc lập, public interface ổn định.

#### C01 — Implement domain types, config và errors

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** F02,S03
- **Công việc:** Implement SolarDate/LunarDate/Result/CalendarConfig; immutable rule version; validation shape, range; no framework dependency.
- **Đầu ra:** packages/calendar-engine/src/domain/; tests/unit/domain/
- **Acceptance Criteria:** Unit tests invalid types, bounds, leap flag, errors; package không import UI/network.

#### C02 — Implement Gregorian date arithmetic

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** C01
- **Công việc:** Tính số ngày/tháng, leap year, weekday, compare/add day, strict validation; dùng civil date deterministic.
- **Đầu ra:** packages/calendar-engine/src/solar/; tests/unit/solar/
- **Acceptance Criteria:** Test 28/29/30/31, century, year/month transitions và range; invalid không normalize.

#### C03 — Xây dựng bộ fixture độc lập đã xác minh

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** C01,F03,S01,S02
- **Công việc:** Thu thập cases từ nguồn chấp thuận (ngày Tết, tháng nhuận, boundary, 29/30, đối chiếu phép tính); ghi expected, provenance, reviewer.
- **Đầu ra:** packages/calendar-engine/tests/fixtures/; fixture manifest
- **Acceptance Criteria:** Không lấy expected trực tiếp từ code cần test; nguồn/license hợp lệ; thiếu oracle thì block C04/C05 release.

#### C04 — Implement chuyển dương sang âm

- **Status:** DONE | **Priority:** P0 | **Size:** L
- **Depends on:** C02,C03,S02
- **Công việc:** Triển khai thuật toán đã duyệt, mô hình tháng nhuận, timezone/rounding theo spec; validate input, errors.
- **Đầu ra:** packages/calendar-engine/src/lunar/solar-to-lunar.ts; tests/unit/lunar/
- **Acceptance Criteria:** Golden fixture đúng, case tháng nhuận/đầu cuối năm/range; không fake result ngoài phạm vi.

#### C05 — Implement chuyển âm sang dương và month options

- **Status:** DONE | **Priority:** P0 | **Size:** L
- **Depends on:** C04,C03
- **Công việc:** Validate năm/tháng/ngày âm, tháng nhuận có thật, month length; chuyển ngược, getLunarMonthOptions; test round-trip.
- **Đầu ra:** packages/calendar-engine/src/lunar/lunar-to-solar.ts; tests/unit/lunar/
- **Acceptance Criteria:** Tháng thường/nhuận khác nhau, ngày 30 tháng thiếu bị reject; fixtures độc lập và round-trip pass.

#### C06 — Implement holidays và versioned content rules

- **Status:** DONE | **Priority:** P0 | **Size:** M
- **Depends on:** C05,F03,S05
- **Công việc:** Resolve ngày dương/âm theo year và regular/leap policy, grouping/sort/dedup, official override từ nguồn; provenance.
- **Đầu ra:** packages/calendar-engine/src/holidays/; tests/unit/holidays/
- **Acceptance Criteria:** Fixture ngày lễ đúng; không nhầm ngày nghỉ chính thức; draft/thiếu nguồn không publish.

#### C07 — Implement Can Chi đã duyệt

- **Status:** DONE | **Priority:** P0* | **Size:** M
- **Depends on:** C02,C05,F03,S04
- **Công việc:** Implement riêng quy ước ngày/tháng/năm; ghi nguồn/rule version, test chuyển biên; nếu thiếu nguồn trả unavailable.
- **Đầu ra:** packages/calendar-engine/src/can-chi/; tests/unit/can-chi/
- **Acceptance Criteria:** Kết quả khớp fixtures; FR-07 scope approved, không tạo fake Can Chi.

#### C08 — Implement tiết khí đã duyệt

- **Status:** DONE | **Priority:** P0* | **Size:** M
- **Depends on:** C02,F03,S04
- **Công việc:** Implement method/lookup, time of transition, civil day mapping theo UTC+7 quy ước; boundary test.
- **Đầu ra:** packages/calendar-engine/src/solar-terms/; tests/unit/solar-terms/
- **Acceptance Criteria:** Fixture transition đúng; nguồn rõ, unavailable an toàn nếu chưa có bộ quy tắc.

#### C09 — Implement giờ hoàng đạo/hắc đạo đã duyệt

- **Status:** IN_PROGRESS | **Priority:** P0* | **Size:** M
- **Depends on:** C07,F03,S04
- **Công việc:** Version hóa bảng rule, định nghĩa 12 khoảng giờ và giờ Tý, labels, provenance; xử lý missing rules.
- **Đầu ra:** packages/calendar-engine/src/culture/; tests/unit/culture/
- **Acceptance Criteria:** Test coverage ngày/range/overlap/midnight; output cultural reference; không dùng dự đoán khoa học.

#### C10 — Implement DayInfo aggregate và trạng thái unavailable

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** C02,C05,C06,C07,C08,C09
- **Công việc:** Kết hợp lịch dương/âm/weekday/holiday/cultural result; không fail cả day do phần cultural unverified; format hợp đồng.
- **Đầu ra:** packages/calendar-engine/src/day/; tests/integration/day/
- **Acceptance Criteria:** Result typed, phiên bản nguồn nhất quán; lỗi core không giả data; trạng thái FR-07 riêng rõ.

#### C11 — Implement month grid và year overview

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** C02,C05,C06,C10
- **Công việc:** Tạo grid 7 cột, offset, ngày liền kề, range, summary 12 tháng; year chỉ tính dữ liệu cần thiết, tránh N+1.
- **Đầu ra:** packages/calendar-engine/src/month/; src/year/; tests/
- **Acceptance Criteria:** Test mọi offset, leap year, 28–31 ngày, 12 tháng đủ, không trùng/mất ngày.

#### C12 — Calendar Engine audit và public exports

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** C03,C04,C05,C06,C10,C11
- **Công việc:** Test fixtures toàn phạm vi được hỗ trợ nếu phù hợp, property, strict types, performance baseline, license và boundary imports; fix lỗi có regression.
- **Đầu ra:** packages/calendar-engine/src/index.ts; coverage report; docs/reviews/engine-review.md
- **Acceptance Criteria:** Independent fixtures pass, range được công bố; coverage target theo Master Design hoặc waiver được duyệt; review source version/FR-07.

### PHASE W — Web Implementation (15 task)

**Mục tiêu:** Triển khai UI từng màn hình, shared components, SEO và security.

**Exit gate:** W15: P0 screen features hoàn chỉnh và build sẵn QA.

#### W01 — Implement design tokens, typography và App Shell

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** F02,U02,U03
- **Công việc:** Apply approved colors/font, responsive container, header/footer/mobile menu, skip link, semantic markup, asset/font license.
- **Đầu ra:** apps/web/src/styles/; components/layout/
- **Acceptance Criteria:** Khớp mockup SCR-00, focus/menu keyboard đúng; không overflow 360–1440.

#### W02 — Implement clock adapter, route parser và error boundary

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W01,C12,S12,S13
- **Công việc:** Inject today VN, parse strict ISO paths/month/year, invalid/out-of-range/canonical policy, clock/cache/hydrate behavior.
- **Đầu ra:** apps/web/src/lib/date/; app/error.tsx; not-found.tsx
- **Acceptance Criteria:** Test timezone/midnight, malformed date, redirect/404, no fake value; fixed routes không tự chuyển.

#### W03 — Implement shared DateNavigator và date picker

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W01,W02,C12
- **Công việc:** Previous/next/today, month/year picker, disabled biên, label, keyboard; dùng route + engine date arithmetic.
- **Đầu ra:** apps/web/src/components/calendar/DateNavigator/; tests/
- **Acceptance Criteria:** Tất cả nút làm đúng tác vụ, validate selection; không tràn hoặc mất focus.

#### W04 — Implement DayHero và DayDetail components

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W01,C12
- **Công việc:** Render dương/âm, Can Chi, tiết khí, lễ, hour table, unavailable, disclaimer, sources; component nhận DayInfo.
- **Đầu ra:** apps/web/src/components/calendar/day/
- **Acceptance Criteria:** Đúng mockup, no duplicated rules, culture thiếu không phá core; copy/microcopy rõ.

#### W05 — Implement calendar grid và cell components

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W01,C12,W03
- **Công việc:** Calendar cells đa trạng thái, lunar labels, month leap indicator, adjacent cells, focus/keyboard, legends, compact-year variants.
- **Đầu ra:** apps/web/src/components/calendar/grid/
- **Acceptance Criteria:** Accessibility/state matrix pass; 7 cột không ngang overflow; holiday không chỉ màu.

#### W06 — Implement SCR-01 Homepage

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W02,W03,W04,W05,U04
- **Công việc:** Render Hôm nay VN, hero, mini month, day navigation, upcoming holiday, links; cache policy cho home.
- **Đầu ra:** apps/web/src/app/page.tsx; features/home/
- **Acceptance Criteria:** AC-01 pass; qua nửa đêm cập nhật đúng, URL ngày tra cứu chia sẻ được; desktop/mobile khớp approved mockup.

#### W07 — Implement SCR-02 Day detail route

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W02,W03,W04,U05
- **Công việc:** SSR day, parse date, prev/next/today, copy link, holiday/culture groups, month link, metadata integration.
- **Đầu ra:** apps/web/src/app/lich-ngay/[date]/page.tsx; features/day/
- **Acceptance Criteria:** AC-02/07 pass theo scope; deep link/reload đúng; out-of-range state/404; no fake cultural values.

#### W08 — Implement SCR-03 Month page

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W02,W03,W05,W04,U06
- **Công việc:** Full grid, selected/day preview, query day normalization, month prev/next/pickers, adjacent cells, events list.
- **Đầu ra:** apps/web/src/app/lich-thang/[year]/[month]/page.tsx; features/month/
- **Acceptance Criteria:** AC-03, URL/back/forward/refresh pass; today vs selected rõ; mobile không overflow.

#### W09 — Implement SCR-04 Year page

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W02,W03,W05,U07
- **Công việc:** Render mini grids 12 months, year picker, now, links, highlights; limit calculation work.
- **Đầu ra:** apps/web/src/app/lich-nam/[year]/page.tsx; features/year/
- **Acceptance Criteria:** AC-04 pass; leap year, all 12 months; desktop/mobile readable, links đúng.

#### W10 — Implement converter form và validation

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W02,C12,U08
- **Công việc:** Hai chiều, input ngày/tháng/năm, lunar month options, change invalid field, field errors, keyboard, reset.
- **Đầu ra:** apps/web/src/features/converter/; components/form/
- **Acceptance Criteria:** AC-05 validation; tháng nhuận không ambiguous; invalid days reject, result stale cleared/marked.

#### W11 — Implement SCR-05 Converter result page

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W10,W03
- **Công việc:** Gọi engine cùng contract, render result, copy, link lịch ngày, region announce, methodology note.
- **Đầu ra:** apps/web/src/app/doi-ngay-am-duong/page.tsx; features/converter/result/
- **Acceptance Criteria:** AC-05 round-trip fixtures, links/copy đúng, result không fake; touch/keyboard và responsive pass.

#### W12 — Implement SCR-06 Holidays page

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W02,W03,C12,U09
- **Công việc:** Year path, grouped list/filter, category, dates, source note, empty state, navigation.
- **Đầu ra:** apps/web/src/app/ngay-le/; features/holidays/
- **Acceptance Criteria:** AC-06 pass, dates khớp engine, direct URL và filter usable; không nhầm nghỉ lễ.

#### W13 — Implement SCR-07 support pages và error states

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W01,W02,U10,C12
- **Công việc:** Methodology, supported range, source and methodology, 404/out-of-range, retry/feedback nếu có, source version.
- **Đầu ra:** apps/web/src/app/gioi-thieu/; chinh-sach/; error/not-found; content/
- **Acceptance Criteria:** Static pages, lỗi không lộ stack; recovery links thật; nội dung và nguồn cập nhật theo version.

#### W14 — Implement SEO và URL/caching policy

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W06,W07,W08,W09,W11,W12,W13
- **Công việc:** Canonical, titles, metadata, crawlable SSR HTML, index selector, redirects, sitemap, staging noindex, version cache invalidation.
- **Đầu ra:** apps/web/src/lib/seo/; sitemap.ts; robots.ts; render/cache config
- **Acceptance Criteria:** SEO test đúng URLs/status; HTML ngày chính có mặt; home TTL/refresh đúng; không mass pages hoặc stale metadata.

#### W15 — Implement security, logging và resilience

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W14,S14,F04
- **Công việc:** Validation abuse/range, content escaping, CSP nếu phù hợp, secrets, request/error codes, no PII, performance and deployment readiness.
- **Đầu ra:** security headers/config; error logging; monitoring config; docs/operations.md
- **Acceptance Criteria:** Review dependency/security, no secrets in client/logs, invalid routes graceful; health/monitoring plan thực thi được.

### PHASE Q — Quality Assurance & UAT Preparation (9 task)

**Mục tiêu:** Kiểm thử chức năng, dữ liệu, giao diện, accessibility, SEO, bảo mật và regression.

**Exit gate:** Q09: AC được trace, blocker/high đã xử lý, evidence đầy đủ.

#### Q01 — QA độc lập Calendar Engine và provenance

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** C12,G01
- **Công việc:** Review source, license, expected vs actual, edge/timezone/month leap, exhaustive/property where feasible; lập defects.
- **Đầu ra:** docs/test/reports/engine-qa.md; regression fixtures
- **Acceptance Criteria:** 100% verified fixture pass; không lấy engine làm oracle; lỗi trọng yếu block release và có regression.

#### Q02 — Viết/chạy integration và E2E cho navigation

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W06,W07,W08,W09,W11,W12,W13,G01
- **Công việc:** Test home/day/month/year, prev/next/invalid URL, adjacent month, deep link, query, back/forward/reload, no JS HTML where relevant.
- **Đầu ra:** apps/web/tests/e2e/navigation.spec.ts; report navigation
- **Acceptance Criteria:** TC-001–007, 013, 017–018 pass với evidence; đúng URL và data.

#### Q03 — Viết/chạy E2E đổi ngày và ngày lễ

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W11,W12,C12,G01
- **Công việc:** Hai chiều, regular/leap, invalid, bound, submit/copy/link, holiday filters, source missing.
- **Đầu ra:** apps/web/tests/e2e/converter-holidays.spec.ts; report
- **Acceptance Criteria:** TC-008–012 pass; expected từ fixtures; không tự điều chỉnh expected khi fail.

#### Q04 — Kiểm thử timezone và cache rollover

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W02,W14,G01
- **Công việc:** Simulate before/after 00:00 VN, browser/server tz khác, warm/cold cache, fixed dates, rule-version deployment.
- **Đầu ra:** apps/web/tests/e2e/clock-cache.spec.ts; report
- **Acceptance Criteria:** TC-001/021 pass; today không stale qua nửa đêm, SSR/client không mismatch.

#### Q05 — Visual QA mọi màn hình responsive

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** Q02,Q03,U13
- **Công việc:** Browser screenshots desktop/tablet/mobile; compare approved mockups; inspect 360,390,768,1024,1440, long text, zoom, leap/empty/error.
- **Đầu ra:** docs/test/screenshots/; docs/test/reports/visual-qa.md
- **Acceptance Criteria:** Không overlap/clipping/horizontal scroll ngoài component được thiết kế; defects fixed và re-test có screenshot.

#### Q06 — Accessibility QA

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** Q05
- **Công việc:** Scan + manual keyboard, focus, screen-reader labels, contrast, touch target, semantic, reduced motion, 200% zoom.
- **Đầu ra:** docs/test/reports/a11y.md; automated findings
- **Acceptance Criteria:** TC-014/015/016/022 pass theo scope; các lỗi accessibility nghiêm trọng fixed.

#### Q07 — SEO và hiệu năng QA

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W14,Q02
- **Công việc:** Inspect HTML/metadata/canonical/robots/sitemap/404; đo production build Lighthouse, Web Vitals lab và TTFB cache hit/cold theo profile; tối ưu có đo.
- **Đầu ra:** docs/test/reports/seo-performance.md
- **Acceptance Criteria:** NFR mục tiêu so sánh với số đo thực; ghi môi trường và waiver nếu không đạt; lỗi SEO blocker fix.

#### Q08 — Security/privacy QA và error test

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** W15,Q02,Q03
- **Công việc:** Test route fuzz/out-of-range, injection/content escape, secrets, logs, dependencies, 5xx safe fallback, staging access; không thêm dữ liệu cá nhân.
- **Đầu ra:** docs/test/reports/security.md
- **Acceptance Criteria:** TC-020 pass; không blocker/high, không leak, findings và fix evidence.

#### Q09 — Sửa lỗi, regression và nghiệm thu MVP

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** Q01,Q02,Q03,Q04,Q05,Q06,Q07,Q08
- **Công việc:** Triage blocker/high, sửa từng bug, chạy lại test impacted/full CI, traceability FR/AC/NFR, cập nhật docs.
- **Đầu ra:** docs/reviews/mvp-acceptance.md; bug-log.md; CI evidence
- **Acceptance Criteria:** Mọi P0 hoặc scope waiver được chủ dự án duyệt; không test fail bị bỏ qua; final evidence đầy đủ.

### PHASE R — Staging, Deploy & Operations (6 task)

**Mục tiêu:** Chốt hosting và ngân sách, staging, UAT, release, vận hành.

**Exit gate:** R06: production được duyệt, quan sát thực tế và quy trình sửa lỗi.

#### R01 — Chốt hosting, domain, CI/CD và budget

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** G02,S14
- **Công việc:** So sánh managed hosting/VPS, HTTPS, CDN, build/deploy, chi phí dự kiến cần xác minh; secrets/access, staging/prod, backup/rollback.
- **Đầu ra:** docs/adr/ADR-013.md; docs/deploy/hosting-plan.md
- **Acceptance Criteria:** Chủ dự án chọn; không tạo tài nguyên tính phí hay mua domain tự động; kế hoạch release approved.

#### R02 — Thiết lập deployment artifacts và staging

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** R01,W15,F02
- **Công việc:** Docker nếu đã chọn, env separation, builds repeatable, deploy staging có quyền, noindex, smoke, logs.
- **Đầu ra:** infra/; CI deploy config; docs/deploy/staging.md
- **Acceptance Criteria:** Staging chạy/preview hoặc ghi blocker quyền; không public prod; không secret commit.

#### R03 — UAT trên staging và release checklist

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** R02,Q09
- **Công việc:** Chủ dự án kiểm tra chức năng, visual, dữ liệu, SEO và performance trong staging; test rollback preview, smoke route, uptime/log.
- **Đầu ra:** docs/test/reports/uat-staging.md; docs/deploy/release-checklist.md
- **Acceptance Criteria:** TC-023 pass; UAT explicit approval; release scope/rule version/known issues recorded.

#### R04 — Chuẩn bị tài liệu vận hành và release notes

- **Status:** TODO | **Priority:** P0 | **Size:** S
- **Depends on:** R03
- **Công việc:** Hướng dẫn setup, commands, supported range, source update, rollback, incident, deployment steps, release notes.
- **Đầu ra:** README.md; docs/deploy/runbook.md; CHANGELOG.md
- **Acceptance Criteria:** Người khác làm được theo docs; rollback strategy thử nghiệm; source and rules version traceable.

#### R05 — Phê duyệt và triển khai production

- **Status:** TODO | **Priority:** P0 | **Size:** S
- **Depends on:** R03,R04
- **Công việc:** Xin duyệt thời điểm, domain, chi phí, credentials; deploy artifact version đã UAT; verify HTTPS/canonical, smoke, không staging noindex prod.
- **Đầu ra:** docs/deploy/release-record.md
- **Acceptance Criteria:** Explicit approve trước public deploy; smoke pass; nếu fail theo rollback; ghi release version và timestamp.

#### R06 — Theo dõi sau release và quy trình sửa dữ liệu

- **Status:** TODO | **Priority:** P0 | **Size:** M
- **Depends on:** R05
- **Công việc:** Monitor uptime/5xx/latency/Web Vitals khi có số mẫu, feedback, reconcile rules, regression, version/invalidation, incident/rollback.
- **Đầu ra:** docs/operations/post-release.md; issue backlog
- **Acceptance Criteria:** Có baseline thật hoặc ghi dữ liệu chưa đủ; mỗi lỗi lịch trace tới rule version/fixture; backlog ưu tiên.

### PHASE X — Backlog mở rộng sau MVP (11 task)

**Mục tiêu:** Các ý tưởng P1/P2/P3, không chạy tự động sau MVP.

**Exit gate:** Mỗi mục phải có scope, research, design và phê duyệt riêng.

#### X01 — Thiết kế & lên task cho xem ngày tốt

- **Status:** TODO | **Priority:** P1 | **Size:** M
- **Depends on:** R06,S04
- **Công việc:** Chốt purpose/date range/rules, sources và UX, disclaimer, test fixture, filter/ranking; chia task design/dev/QA riêng trước implement.
- **Đầu ra:** docs/future/good-days-plan.md
- **Acceptance Criteria:** Có data đã duyệt hoặc block; không đưa vào MVP hay cam kết kết quả.

#### X02 — Thiết kế & lên task cho đếm ngược lễ/Tết

- **Status:** TODO | **Priority:** P1 | **Size:** M
- **Depends on:** R06,S05
- **Công việc:** Mốc nguồn, giờ VN, next occurrence, leap policy, countdown UX/SEO, clocks/tests.
- **Đầu ra:** docs/future/countdown-plan.md
- **Acceptance Criteria:** Target date/source đúng và không nhầm lịch nghỉ; review trước code.

#### X03 — Thiết kế & lên task cho văn khấn, phong tục

- **Status:** TODO | **Priority:** P1 | **Size:** M
- **Depends on:** R06
- **Công việc:** Taxonomy, nguồn & quyền văn bản, content lifecycle, listing/detail/search và QA editorial.
- **Đầu ra:** docs/future/content-plan.md
- **Acceptance Criteria:** Nguồn/license review, không copy tài sản độc quyền; chia stories riêng.

#### X04 — Thiết kế & lên task cho Dark Mode/cỡ chữ

- **Status:** TODO | **Priority:** P1 | **Size:** M
- **Depends on:** R06,U02
- **Công việc:** Token dark semantic, preference, UX accessibility, SSR flash và responsive.
- **Đầu ra:** docs/future/theme-plan.md
- **Acceptance Criteria:** Contrast audit, preference behavior, fixture UI; approval trước implement.

#### X05 — Chốt dự án database/API mở rộng

- **Status:** TODO | **Priority:** P2 | **Size:** M
- **Depends on:** R06,S10
- **Công việc:** Đánh giá trigger thật (account/CMS/reminder), cập nhật ERD/DDL/queries, API contract, auth, privacy, cost và rollback; duyệt trước code.
- **Đầu ra:** docs/future/backend-plan.md; updated ADR-DB-001
- **Acceptance Criteria:** ADR accepted với scope/budget; nếu chưa cần DB ghi deferred; tách lại task triển khai.

#### X06 — Database setup/migration khi được duyệt

- **Status:** TODO | **Priority:** P2 | **Size:** L
- **Depends on:** X05
- **Công việc:** Triển khai PostgreSQL hoặc DB đã duyệt; PK/FK/unique/check/index, migration rollback, authorized secrets, backup/restore, fixtures.
- **Đầu ra:** infra/; migrations/; seeds/; db tests (future)
- **Acceptance Criteria:** Chỉ chạy nếu X05 approved; migration/rollback/restore tests pass, không dùng dữ liệu người dùng thật.

#### X07 — Thiết kế & lên task authentication/profile/CMS

- **Status:** TODO | **Priority:** P2 | **Size:** M
- **Depends on:** X06
- **Công việc:** Authorization, session/token, user ownership, admin RBAC/audit, content draft/publish, privacy; tách stories FE/BE/test.
- **Đầu ra:** docs/future/account-cms-plan.md
- **Acceptance Criteria:** Threat model + AC, access controls và PII retention; hiệu quả phụ thuộc backend approved.

#### X08 — Thiết kế & lên task nhắc lịch

- **Status:** TODO | **Priority:** P2 | **Size:** M
- **Depends on:** X07
- **Công việc:** Recurring solar/lunar, month leap policy, timezone, ngày 30 tháng thiếu, schedule/queue, idempotency, notification permissions.
- **Đầu ra:** docs/future/reminder-plan.md
- **Acceptance Criteria:** Rules và privacy approved; tách task DB/API/UI/job/e2e sau discovery.

#### X09 — Thiết kế & lên task thời tiết

- **Status:** TODO | **Priority:** P2 | **Size:** M
- **Depends on:** R06
- **Công việc:** Nguồn API, refresh/cache, approximate location/consent, fallback và cost.
- **Đầu ra:** docs/future/weather-plan.md
- **Acceptance Criteria:** Không cần vị trí chính xác bắt buộc; source/freshness/UX approved.

#### X10 — Nghiên cứu native mobile và API public

- **Status:** TODO | **Priority:** P3 | **Size:** M
- **Depends on:** R06
- **Công việc:** Tái sử dụng engine và API versioning; Android/iOS/offline, distribution, data policy; plan độc lập.
- **Đầu ra:** docs/future/mobile-api-plan.md
- **Acceptance Criteria:** Không làm native trong MVP; duyệt roadmap mới và acceptance riêng.

#### X11 — Nghiên cứu AI assistant và monetization

- **Status:** TODO | **Priority:** P3 | **Size:** M
- **Depends on:** R06
- **Công việc:** AI chỉ đọc engine/source verified, kiểm tra misinformation, quota/privacy, quảng cáo không gây CLS; business case.
- **Đầu ra:** docs/future/ai-monetization-plan.md
- **Acceptance Criteria:** Research only; không đưa AI/ads vào MVP; scope và risk approved trước code.

---

## 6. Cách điều phối Antigravity và review task

### 6.1 Cấu trúc tài liệu đầu vào (không scaffold source code ở bước này)

```text
lich-viet/
├── AGENTS.md                       # A02 tạo
└── docs/
    ├── MASTER_DESIGN.md            # copy tài liệu Master Design
    ├── TASKS.md                    # copy tài liệu Task Plan này
    ├── project/
    │   ├── workflow.md
    │   ├── decision-log.md
    │   └── task-log.md
    ├── 00-product-brief.md
    ├── 01-system-design.md
    ├── 02-ui-ux-design.md
    ├── 03-calendar-rules.md
    ├── 04-testing-and-release.md
    ├── adr/
    ├── design/
    │   ├── database-erd.md
    │   ├── database-physical-design.md
    │   ├── screens/
    │   ├── mockups/
    │   └── prototype/
    ├── research/
    ├── test/
    └── reviews/
```

Chỉ copy hai tài liệu đã có, các thư mục/tài liệu còn lại tạo theo từng task. Không auto-generate toàn bộ repo hoặc file trống.

### 6.2 Prompt điều phối chung — gửi khi bắt đầu mỗi session

```text
Bạn là AI Coordinator / Agent của dự án Lịch Việt (website Lịch Vạn Niên Việt Nam — Next.js Full-stack + TypeScript + MySQL, Docker-first).

Đọc docs/MASTER_DESIGN.md (v1.2), docs/PLAN TASK.md (hoặc docs/TASKS.md), AGENTS.md,
.agents/rules/*.md, docs/project/workflow.md, các ADR Accepted và docs/project/task-log.md.
Không thay đổi scope, không bịa dữ liệu lịch, không bỏ test, không sửa AC để hợp thức hóa lỗi.

Chỉ thực hiện đúng một task được chỉ định bằng Task ID theo quy trình Multi-Agent:
- Coordinator kiểm tra DoR/dependency (phải DONE) và giao cho Developer Agent (context độc lập).
- Developer lập plan (chờ Chủ dự án duyệt với task thiết kế/gate/thay đổi lớn), thực hiện task,
  chuyển IN_REVIEW kèm report + evidence (không tự duyệt DONE).
- Reviewer Agent (context độc lập, không sửa implementation) trực tiếp kiểm tra file,
  git diff, tài liệu gốc, AC và chạy kiểm thử độc lập để ra quyết định APPROVED hoặc REQUEST_CHANGES.
- Vòng lặp REQUEST_CHANGES tối đa 3 lần; nếu vẫn không đạt hoặc BLOCKED thì dừng báo Chủ dự án.
- Chỉ cập nhật DONE, đổi tên file TASK/<ID> <Tiêu đề> (done).md và cập nhật task-log sau khi
  Reviewer APPROVED (và qua Gate của Chủ dự án nếu có).

Không code production trước G02 được duyệt. Mọi thay đổi phạm vi MVP, kiến trúc, UI Design System,
G02, deploy production, thao tác phá hủy dữ liệu hoặc phát sinh chi phí đều phải xin phép Chủ dự án.
```

### 6.3 Prompt chạy task đầu tiên — A01

```text
Thực hiện task A01 trong docs/TASKS.md.

Đọc docs/MASTER_DESIGN.md. Phân tích scope Website Lịch Vạn Niên,
chốt P0/P1/P2, chức năng ngoài MVP, đối tượng người dùng và FR/AC.
Liệt kê giả định và câu hỏi cần tôi xác nhận.
Xuất docs/00-product-brief.md.

Chỉ làm tài liệu phân tích. Chưa khởi tạo project hoặc viết source code.
Dừng tại trạng thái IN_REVIEW và chờ tôi duyệt.
```

### 6.4 Prompt thiết kế DB — khi S07/S08/S09/S10 sẵn sàng

```text
Thực hiện task [TASK_ID: S07 hoặc S08 hoặc S09 hoặc S10] duy nhất
trong docs/TASKS.md, dựa vào System Design và ADR đã có.

Phân biệt calculated data, versioned reference data, persistent data.
Thiết kế artifact tương ứng: Data Dictionary/Storage ADR/ERD/Physical Schema.
Với DB future, mô tả entities, fields, PK/FK, unique/check, indexes,
query patterns, lifecycle, security, migration và rollback theo phạm vi task.
Đánh dấu bảng nào chưa cần MVP. Không tạo DB hoặc migration thực tế
khi chưa được chấp thuận. Kèm AC checklist, vấn đề cần quyết định, review.
```

### 6.5 Prompt thiết kế từng màn hình — ví dụ U06

```text
Thực hiện task U06 — thiết kế Lịch tháng SCR-03.

Đọc Master Design, System Design, design tokens, UI specs/ADR đã duyệt.
Tạo wireframe và 2 phương án high-fidelity desktop 1440px/mobile 390px.
Nếu công cụ tạo ảnh khả dụng, dùng để tạo mockup tham chiếu. Giữ
mỗi ô lịch có ngày dương/âm, chỉ báo tháng nhuận, trạng thái ngày hiện tại,
ngày chọn, ngày lễ, ô lân cận, disabled ngoài phạm vi; có panel ngày,
prev/next, month/year picker, states và URL contract.

Không tự bịa dữ liệu âm lịch thật; ghi rõ Minh họa nếu dùng dữ liệu mock.
Lưu screen spec và mockup vào output của U06, test layout và accessibility
theo task. Chưa implement production; dừng để review.
```

### 6.6 Prompt triển khai code — dùng sau G02

```text
Thực hiện duy nhất task [TASK_ID] trong docs/TASKS.md.
Kiểm tra G02 đã được phê duyệt, dependency DONE, các ADR và mockup.
Lập plan thay đổi file, test cases, acceptance criteria, rollback.
Sau khi plan được chấp thuận, code, chạy lint/typecheck/test/build
phù hợp, browser verification nếu UI; không tự thêm backend hay DB
ngoài quyết định đã duyệt. Kèm evidence test và diff tóm tắt.
Cập nhật task status IN_REVIEW, chờ tôi nghiệm thu.
```

### 6.7 Template task report

```markdown
# Task report: [TASK_ID] — [TITLE]
- Status: IN_REVIEW / BLOCKED / DONE
- Priority / Size:
- Dependency checks:
- Approved scope / ADR:
- Files created/changed:
- Design / implementation summary:

## AC checklist
- [ ] AC item 1 — Evidence path/result
- [ ] AC item 2 — Evidence path/result

## Verification
- Command or review method:
- Actual result:
- Test cases and screenshot/report links:
- Unverified items and reason:

## Risks / assumptions / decisions
- Risk:
- Open decision:
- Scope change request (if any):
- Rollback:

## Next task
- Proposed task ID and readiness:
- Product Owner approval required:
```

## 7. Các mốc nghiệm thu cần người dùng duyệt

| Gate | Điều kiện | Người duyệt |
|---|---|---|
| A04 | Product scope, điều kiện FR-07, câu hỏi mở được ghi rõ | Product Owner |
| S08 | Quyết định storage/DB cho MVP; nếu đổi scope cập nhật backlog | Product Owner + technical review |
| S15 | System Design, Calendar Rules, DB Design, ADR được review | Product Owner + technical review |
| U13 | Thiết kế từng màn, prototype, responsive và design system được duyệt | Product Owner |
| G02 | Design Gate tổng thể; cho phép code MVP | Product Owner |
| C12/Q01 | Engine có fixture độc lập, rule version, range xác minh | Technical review/QA |
| Q09 | FR/AC/NFR evidence; blocker/high fixed; scope exceptions có duyệt | Product Owner/QA |
| R03 | Staging UAT, release checklist, roll back | Product Owner/QA |
| R05 | Explicit production approval, chi phí/credentials/domain được phép | Product Owner |

**Nguyên tắc review:** Antigravity có thể đóng vai architect, designer, developer và tester; Product Owner giữ quyền quyết định. Hạn chế phụ thuộc hoàn toàn vào một báo cáo AI; kiểm tra dữ liệu độc lập, xem nguyên văn file/screenshot, test results và diff. Khi task P0* bị thiếu nguồn, không ghi DONE chỉ vì UI có placeholder: phải có scope waiver và fallback contract rõ hoặc block release.

## 8. Quản lý thay đổi, bug và phạm vi bổ sung

- Nếu thấy một công việc quá lớn (size L), tạo subtask dạng C04.1/C04.2… với phụ thuộc, output, AC, báo Product Owner. Không đổi ID task mẹ; chỉ DONE khi mọi subtask đạt.
- Nếu thiết kế đổi: tạo change request, phân tích impact FR/AC/model/route/màn/test, cập nhật ADR + Master Design + Task Plan cùng phiên bản, không tự thay.
- Bug trong QA: tạo BUG-xxx, severity, repro, expected/actual, impacted task, fixture/regression, owner/status. Blocker sai ngày, mất chức năng, lỗi security phải xử lý trước release.
- Nếu thiếu DB/nguồn API/hosting/chi phí: ghi BLOCKED + câu hỏi rõ. Không tự cài thêm DB, gọi dịch vụ trả phí hoặc public deploy.
- Giữ P1/P2/P3 là backlog discovery, chưa cam kết thực hiện. Sau MVP, mỗi module future được tách thành design/frontend/backend/tests/deploy task mới khi yêu cầu đã chốt.

## 9. Plan thực thi ngay (Design Phase)

1. A01 → A02 → A03 → A04.
2. S01–S15 (đặc biệt S07/S08/S09/S10 về data model và DB).
3. U01–U13 (token + từng màn hình + prototype + approval; bắt đầu các task đủ dependency trong khi System Design tiếp tục nếu phù hợp).
4. G01 → G02. **Dừng lại để duyệt trước khi code.**

Khi đã duyệt G02, triển khai F → C → W → Q/R theo dependency. Nếu chưa xác nhận nguồn/thuật toán lịch, không đưa dữ liệu lịch giả vào sản phẩm. Chỉ release khi UAT/QA đạt và có sự đồng ý của chủ dự án.

**Giới hạn của kế hoạch:** chưa xác minh nguồn lịch và license, chưa quyết định phạm vi năm hay module FR-07 cuối cùng, chưa làm ERD/schema thật/migration hoặc mockup đồ họa, chưa chọn hosting và chưa ước lượng effort theo giờ. Đây là WBS và task specification để giao Antigravity làm từng đầu việc, không phải bằng chứng project đã được thực hiện.

— Kết thúc kế hoạch —
