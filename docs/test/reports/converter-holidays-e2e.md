# Báo cáo Kiểm thử E2E Đổi ngày & Ngày lễ (`Q03`) — Lịch Việt

- **Task ID:** `Q03` — Viết/chạy E2E đổi ngày và ngày lễ
- **Ngày thực thi:** `2026-12-23`
- **Trạng thái bàn giao:** `IN_REVIEW` *(chờ Reviewer Agent kiểm định độc lập)*
- **Môi trường Docker-first:**
  - Container `app`: `node:22-alpine`, `pnpm@10.11.0`, Next.js `16.5.3` (`localhost:3000` dev server & production `next build`), Chromium `159.0.8154.58` (`/usr/bin/chromium`, `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium`, `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` — chỉ cài tại stage `dev` của `Dockerfile`, giữ sạch stage `runner` production).
  - Container `mysql`: `mysql:8.4` (`TZ=UTC`, `utf8mb4_0900_ai_ci`), dữ liệu quy tắc lịch active: `v2026.2` (`verifiedSolarRange: 1901–2100`, `FR-07` `canChi`/`solarTerm`/`auspiciousHours` ở trạng thái `verified` theo kết quả Gate `C12`/`Q01`).
- **Tệp test & tài liệu tham chiếu:**
  - [apps/web/tests/e2e/converter-holidays.spec.ts](../../../apps/web/tests/e2e/converter-holidays.spec.ts)
  - [apps/web/tests/e2e/navigation.spec.ts](../../../apps/web/tests/e2e/navigation.spec.ts)
  - [apps/web/tests/e2e/foundation.spec.ts](../../../apps/web/tests/e2e/foundation.spec.ts)
  - [apps/web/playwright.config.ts](../../../apps/web/playwright.config.ts)
  - [docs/04-testing-and-release.md](../../04-testing-and-release.md) · [docs/test/traceability.md](../traceability.md)

---

## 1. Phạm vi Viewport & Kết quả Thực thi Playwright Docker-first

Playwright (`@playwright/test` `1.52.0`) chạy thật trong container `app` trên đủ **5 project viewport** cấu hình trong [apps/web/playwright.config.ts](../../../apps/web/playwright.config.ts):

| Project | Viewport | Ngữ cảnh | Kết quả `converter-holidays.spec.ts` | Kết quả Trọn bộ `pnpm test:e2e` |
|---|---|---|---|---|
| `desktop-1440` | `1440×900` | Desktop Chrome | `5/5` passed (`TC-008`–`TC-012`) | `17/17` passed (`2` foundation + `10` Q02 + `5` Q03) |
| `desktop-1024` | `1024×768` | Desktop Chrome | `5/5` passed (`TC-008`–`TC-012`) | `17/17` passed (`2` foundation + `10` Q02 + `5` Q03) |
| `tablet-768` | `768×1024` | Desktop Chrome | `5/5` passed (`TC-008`–`TC-012`) | `17/17` passed (`2` foundation + `10` Q02 + `5` Q03) |
| `mobile-390` | `390×844` | Mobile (`isMobile: true`, `hasTouch: true`) | `5/5` passed (`TC-008`–`TC-012`) | `17/17` passed (`2` foundation + `10` Q02 + `5` Q03) |
| `mobile-360` | `360×800` | Mobile (`isMobile: true`, `hasTouch: true`) | `5/5` passed (`TC-008`–`TC-012`) | `17/17` passed (`2` foundation + `10` Q02 + `5` Q03) |

- **Tổng kết riêng `Q03`:** **`25/25` E2E tests passed** (`0` failed, `0` skipped, `0` flaky).
- **Tổng kết hồi quy toàn bộ E2E (`pnpm test:e2e`):** **`85/85` E2E tests passed** (`0` regression với `foundation.spec.ts` và `navigation.spec.ts`).

---

## 2. Danh mục Fixtures Độc lập Đã Đối chiếu (`Zero Self-Oracle`)

Toàn bộ `expected` trong [converter-holidays.spec.ts](../../../apps/web/tests/e2e/converter-holidays.spec.ts) được nạp trực tiếp từ các tệp JSON fixture độc lập trong `packages/calendar-engine/tests/fixtures/` (không hardcode bịa dữ liệu, không tự điều chỉnh `expected`):

| Tệp Fixture Nguồn | Fixture Case IDs Sử dụng Trực tiếp | Phạm vi Kiểm chứng |
|---|---|---|
| [solar-boundary.json](../../../packages/calendar-engine/tests/fixtures/solar-boundary.json) | `FIX-SOL-INV-FEB31`, `FIX-SOL-LEAP-1900`, `FIX-SOL-RNG-BELOW`, `FIX-SOL-RNG-ABOVE` | Validation `31/02/2026`, `29/02/1900` (cấm silent normalization), ngoài phạm vi sát biên `1900-12-31` và `2101-01-01` (`TC-010`). |
| [lunar-boundary.json](../../../packages/calendar-engine/tests/fixtures/lunar-boundary.json) | `FIX-LUN-BND-SOLMIN`, `FIX-LUN-BND-SOLMAX`, `FIX-LUN-BND-OOR-YEAR-LOW`, `FIX-LUN-BND-OOR-YEAR-HIGH` | Biên dưới `1901-01-01` (`11/11/1900` âm) và biên trên `2100-12-31` (`01/12/2100` âm) (`TC-008`), cùng mã lỗi `OUT_OF_SUPPORTED_RANGE` (`TC-010`). |
| [lunar-vn-vs-cn.json](../../../packages/calendar-engine/tests/fixtures/lunar-vn-vs-cn.json) | `FIX-VNCN-1985-TET`, `FIX-VNCN-2007-TET` | Mốc lệch múi giờ VN–TQ (`1985-01-21` = `01/01/1985` âm, `2007-02-17` = `01/01/2007` âm) (`TC-008`, `TC-011`, `TC-012`). |
| [lunar-leap-months.json](../../../packages/calendar-engine/tests/fixtures/lunar-leap-months.json) | `FIX-LEAP-2033-M11-REG-START`, `FIX-LEAP-2033-M11-LEAP-START`, `FIX-LEAP-2033-M11-LEAP-START-REV`, `FIX-LEAP-2033-M11-LEAP-DAY30-INV`, `FIX-LEAP-2023-M02-REG`, `FIX-LEAP-2023-M02-LEAP`, `FIX-LEAP-2025-M06-REG`, `FIX-LEAP-2025-M06-LEAP` | Phân biệt tháng thường vs tháng nhuận (`2033-11`, `2023-02`, `2025-06`), ngày `30` ở tháng âm thiếu `29` ngày (`30/11 nhuận 2033` → `INVALID_LUNAR_DAY`) (`TC-008`, `TC-009`, `TC-010`). |
| [fr07-unavailable.json](../../../packages/calendar-engine/tests/fixtures/fr07-unavailable.json) | `FIX-FR07-UNAVAIL-DEFAULT` | Hợp đồng `FR-07` `unavailable` giữ nguyên `DATA-CORE` (`2026-02-17` = `01/01/2026` âm, Thứ Ba) (`TC-012`). |
| [qa-regression-q01.json](../../../packages/calendar-engine/tests/fixtures/qa-regression-q01.json) | `QA-LEAP-INV-2026-M06`, `QA-LEAP-REJECT-MONTH13`, `QA-HOL-TET-2026-9441`, `QA-HOL-SWAP-2026-08-22`, `QA-HOL-GIOTO-2007-LAW`, `QA-HOL-NO-OVR-2030`, `QA-FR07-V2026-1-UNAVAILABLE`, `QA-FR07-V2026-2-TET-2026` | Từ chối `isLeapMonth=1` năm không nhuận & `month=13` (`TC-010`); lịch nghỉ `2026` (`9441/TB-BNV`), hoán đổi `22/08/2026` (`isOfficialDayOff: false`), Giỗ Tổ `2007` vs `1995`, năm `2030` không override (`TC-011`); `FR-07` `verified` trên `v2026.2` vs `unavailable` trên `v2026.1` (`TC-012`). |

---

## 3. Kết quả Chi tiết Theo Từng Test Case (`TC-008`–`TC-012`)

| TC ID | Phạm vi Kiểm tra Thực tế trong `converter-holidays.spec.ts` | Kết quả trên 5 Viewport | Bằng chứng Chính |
|---|---|---|---|
| **`TC-008`** | Tab **Dương → Âm** trên `/doi-ngay-am-duong`: đối chiếu `5` mốc từ fixtures độc lập (`1901-01-01` biên dưới, `1985-01-21` & `2007-02-17` lệch VN–TQ, `2100-12-31` biên trên, `2033-12-22` tháng `11 nhuận`); xác nhận API `GET /api/v1/calendar/convert/solar-to-lunar` trả `200` khớp `data.lunar` và `dayDetailPath`, nhãn `Tháng nhuận` chỉ hiện đúng khi `isLeapMonth: true`; xác minh nút `Sao chép kết quả` cả đường `COPY-01` (clipboard) và `COPY-02` (fallback khi `clipboard.writeText` reject), nút CTA `Xem lịch ngày` dẫn đúng `/lich-ngay/2033-12-22`; `0` overflow ngang, `0` lỗi hydration/console/page. | **PASS** (`5/5`) | `desktop-1440`, `desktop-1024`, `tablet-768`, `mobile-390`, `mobile-360` |
| **`TC-009`** | Tab **Âm → Dương** trên `/doi-ngay-am-duong`: nạp động `GET /api/v1/calendar/lunar-months/2033` (cùng `2023`, `2025`), khẳng định API và dropdown **không bao giờ chứa `month = 13` / `"Tháng 13"`**, hiển thị rõ `"Tháng 11"` (`isLeapMonth=0`) vs `"Tháng 11 nhuận"` (`isLeapMonth=1`); chuyển đổi cho ra 2 ngày dương khác nhau đúng fixture trên cả 3 năm nhuận (`2033-11` → `2033-11-22` vs `2033-12-22`, `2023-02` → `2023-02-20` vs `2023-03-22`, `2025-06` → `2025-06-25` vs `2025-07-25`); kiểm tra CTA `Xem lịch ngày`, badge `Tháng nhuận`, `0` overflow ngang và `0` lỗi runtime. | **PASS** (`5/5`) | `5/5` projects |
| **`TC-010`** | **Validation, Lỗi `422`, Focus & Khôi phục, Xóa Stale Result, Race & `503`:** (1) Kiểm tra trực tiếp `9` ca API `422` (`2026-02-31` cấm normalize sang `2026-03-03`, `1900-02-29`, `1900-12-31`, `2101-01-01`, `1850-01-15`, `30/11 nhuận/2033` `INVALID_LUNAR_DAY`, `01/06 nhuận/2026` `INVALID_LEAP_MONTH`, thiếu `isLeapMonth` `INVALID_LEAP_MONTH`, `month=13` `INVALID_DATE`); (2) Trên UI: nhập `31/02/2026`, `29/02/1900`, `31/12/1900`, `01/01/2101` giữ nguyên input, đặt `aria-invalid="true"`, auto-`focus()` đúng trường lỗi; (3) Sửa input / đổi tab / bấm `Đặt lại` lập tức xóa kết quả cũ (`data-lv-converter-result="empty"`) và disable nút hành động; (4) Âm → Dương `30/11 nhuận/2033` báo lỗi tháng `29` ngày & focus `day`; đổi năm `2033 → 2026` gỡ chọn tháng nhuận, disable radio nhuận và từ chối submit cho tới khi chọn lại loại tháng; (5) Lỗi `503` giữ nguyên input + nút `Thử lại` khôi phục thành công; (6) Race guard đảm bảo request chậm không ghi đè kết quả request mới hơn. | **PASS** (`5/5`) | `5/5` projects |
| **`TC-011`** | **Trang `/ngay-le/[year]`:** (1) `/ngay-le/2026`: banner `official-overrides`, 5 ngày nghỉ Tết `16–20/02/2026` theo `Thông báo 9441/TB-BNV`, Quốc khánh `02/09/2026`, ngày làm việc hoán đổi `22/08/2026` mang badge `Ngày làm việc (Hoán đổi)` (`annotate-swap`, `isOfficialDayOff: false`, không có badge `official-day-off`); (2) Đủ 4 pill lọc (`all`, `public-holiday`, `commemoration`, `tradition`) + toggle `?includeMonthly=1` (`monthly-observance`) đồng bộ URL & giữ nguyên sau `reload()`, bấm thẻ sự kiện mở đúng `/lich-ngay/2026-08-22`; (3) `/ngay-le/1995`: có banner thiếu override `no-official-overrides` và không gán Giỗ Tổ Hùng Vương (`effectiveFromYear: 2007`); (4) `/ngay-le/2007`: Tết VN `17/02/2007` và Giỗ Tổ `26/04/2007` mang `official-day-off`; (5) `/ngay-le/2030`: banner cảnh báo thiếu override `no-official-overrides`, `0` `annotate-swap`, `0` `9441/TB-BNV`; (6) `?category=invalid` trả `200` + banner fallback `all`; (7) Empty state hiện thông báo & nút `Xem tất cả sự kiện` khôi phục đầy đủ. | **PASS** (`5/5`) | `5/5` projects |
| **`TC-012`** | **Trạng thái `FR-07` (`verified` trên `v2026.2` & `unavailable` / `partial` cô lập):** (1) SSR thật `/lich-ngay/2026-02-17` trên `v2026.2` khớp `QA-FR07-V2026-2-TET-2026`: `17/02/2026`, `Ngày 01 tháng 01 năm 2026`, Can Chi `Bính Ngọ` / `Canh Dần` / `Nhâm Tuất`, Tiết `Lập xuân` (`04/02/2026`), `13` phân đoạn giờ `H1` tách 2 đoạn Tý `00:00–01:00` & `23:00–24:00`, `SourceNote` chứa `v2026.2` + nguồn kiểm duyệt + nguyên văn disclaimer văn hóa dân gian, `0` nội dung `P1` (`Việc nên làm`, `Việc kiêng kỵ`); (2) Cô lập trạng thái `All Unavailable` (`v2026.1`, khớp `FIX-FR07-UNAVAIL-DEFAULT`) và `Partial Verified` trên `/lich-thang/2026/02`: `DATA-CORE` (`17/02/2026`, `Thứ Ba`, `Ngày 01 tháng 01 năm 2026`, lễ Tết) giữ nguyên `200 OK`, khối `unavailable` hiển thị trung lập `"Chưa xác minh"` / `"Thông tin này đang được xác minh."` kèm link hoạt động tới `/gioi-thieu#van-hoa`, không sinh Can Chi/Tiết khí giả; (3) Trên `/doi-ngay-am-duong` khi `canChi` `unavailable`, kết quả đổi ngày `01/01/1985` và link `/lich-ngay/1985-01-21` vẫn hoạt động bình thường kèm thông báo xác minh. | **PASS** (`5/5`) | `5/5` projects |

---

## 4. Vấn đề Môi trường & Quan sát Trong Quá trình Thực thi

1. **Không phát hiện bug chức năng hay sai lệch lịch trên ứng dụng (`0` app defects, `0` thay đổi `expected`):**
   - Toàn bộ hành vi đổi ngày 2 chiều (`SCR-05`), validation `422`/focus/stale-clear/race, danh sách ngày lễ (`SCR-06`), và phân tách `FR-07` `verified`/`unavailable` khớp 100% với fixtures độc lập và đặc tả `G01`/`U11`/`S11`.
2. **Đồng bộ môi trường Docker cục bộ sau restart máy chủ:**
   - Container `calender-vn-app-1` khởi tạo từ image cũ chưa có bản rebuild `dev` stage chứa Chromium (`Dockerfile` cập nhật ở `Q02`), và dữ liệu active trong MySQL local khi mới khởi động đang ở `v2026.1`.
   - Đã chạy `COMPOSE_BAKE=false docker compose up -d --build app` (cài Chromium `159.0.8154.58` trong stage `dev`) và `docker compose exec -T app pnpm calendar:import --publish` để kích hoạt `v2026.2` khớp [manifest.json](../../../apps/web/data/calendar/manifest.json); xác minh `/healthz` trả `"status":"ok","rulesVersion":"v2026.2"` cả trước và sau `test:db`.

---

## 5. Tổng hợp Lệnh Kiểm tra Thực tế Trong Docker

| Lệnh kiểm tra | Phạm vi | Kết quả |
|---|---|---|
| `sg docker -c "COMPOSE_BAKE=false docker compose up -d --build app"` | Build lại `dev` stage có Chromium `159.0.8154.58` và khởi động `app` healthy | Exit `0` |
| `sg docker -c "docker compose exec -T app pnpm calendar:import --publish"` | Import & publish phiên bản active `v2026.2` vào MySQL 8.4 (`10` sources, `26` holidayRules, `9` overrides) | Exit `0` |
| `sg docker -c "docker compose exec -T app pnpm --filter @lich-viet/web exec playwright test tests/e2e/converter-holidays.spec.ts"` | Chạy riêng `Q03` (`TC-008`–`TC-012`) trên 5 viewports: **`25/25` passed** | Exit `0` |
| `sg docker -c "docker compose exec -T app pnpm test:e2e"` | Chạy trọn bộ E2E (`foundation.spec.ts` + `navigation.spec.ts` + `converter-holidays.spec.ts`) trên 5 viewports: **`85/85` passed** | Exit `0` |
| `sg docker -c "docker compose exec -T app pnpm calendar:validate"` | Kiểm định 5 JSON Schema Draft 2020-12 + SHA-256 `manifest.json` (`v2026.1`, `v2026.2`) | Exit `0` |
| `sg docker -c "docker compose exec -T -e NODE_ENV=production app pnpm check"` | `eslint .` + `prettier --check .` + `pnpm -r typecheck` + `pnpm -r test:coverage` (`18` files / `336` tests engine `99.7%` lines / `99.63%` branches; `20` files / `224` tests web) + `next build` (`NODE_ENV=production`) | Exit `0` |
| `sg docker -c "docker compose exec -T app pnpm --filter @lich-viet/web test:db"` | Integration tests MySQL 8.4 + Prisma 7 (`T-DB-01`..`T-DB-07`): **`7/7` passed** | Exit `0` |
