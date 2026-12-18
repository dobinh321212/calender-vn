# Đặc tả Clock, Chiến lược Render, State & Cache — Lịch Việt

- **Task ID:** `S13`
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`Proposed` (Chờ Reviewer Agent kiểm định độc lập và Chủ dự án phê duyệt tại `S15` / `G02`; đặc tả chi tiết giải pháp cho `TBD-08`, `ADR-005`, `ADR-010`, `ADR-API-001`)**
- **Phạm vi Phase:** Design Phase trước `G02` — đặc tả cơ chế `ClockAdapter` (`Asia/Ho_Chi_Minh`), sequence diagrams cho 4 luồng chính (`Home /`, `Day /lich-ngay/YYYY-MM-DD`, `Month /lich-thang/YYYY/MM`, `Converter /doi-ngay-am-duong`), kiến trúc dùng chung một `CalendarEngine` giữa SSR và `/api/v1` (chống duplicate & N+1), quản lý state chống SSR hydration mismatch, TTL trang chủ đến nửa đêm Việt Nam + đồng bộ client, cache ngày cố định theo `rulesVersion`, cache invalidation khi publish/rollback MySQL (`ADR-DB-001` Chế độ B), và fallback khi DB/Engine/Network outage; **KHÔNG** scaffold source code hay tạo database thật trước Design Gate `G02`.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL, §4.1–§4.5, §5.4, §6.1–§6.4, §7.1–§7.2, §12–§13, §15.2 `TC-001`–`TC-023`)
  - [00-product-brief.md](../00-product-brief.md) (`A01` — `DONE`)
  - [traceability.md](../requirements/traceability.md) (`A03` — `DONE`)
  - [decision-log.md](../project/decision-log.md) (`A04`, `S08` — `DONE`)
  - [03-calendar-rules.md](../03-calendar-rules.md) & [ADR-005-006-007.md](../adr/ADR-005-006-007.md) (`S02` — `DONE`)
  - [01-system-design.md](../01-system-design.md) & [ADR-003-004.md](../adr/ADR-003-004.md) (`S06` — `DONE`)
  - [ADR-DB-001.md](../adr/ADR-DB-001.md) (`S08` — `DONE`, Chế độ B MySQL 8.x + Prisma `Accepted`) & [database-physical-design.md](./database-physical-design.md) (`S10` — `DONE`)
  - [interfaces.md](./interfaces.md) & [calendar-v1.yaml](../../contracts/openapi/calendar-v1.yaml) (`S11` — `DONE`)
  - [routing-seo.md](./routing-seo.md) (`S12` — `DONE`)

---

## 1. Mục tiêu & Nguyên tắc Bất biến

Thiết kế tầng thực thi thời gian, render, trạng thái và bộ nhớ đệm của Lịch Việt trên kiến trúc **Next.js App Router Modular Monolith + Pure TypeScript Calendar Engine + MySQL 8.x (`ADR-DB-001` Chế độ B)** phải bảo đảm đồng thời 5 nguyên tắc bất biến:

1. **Một chuẩn thời gian Việt Nam (`Asia/Ho_Chi_Minh`, `UTC+7`):** Mọi xác định ngày "Hôm nay" (`/` và `/api/v1/calendar/today`) bắt buộc đi qua `ClockAdapter` phía server theo múi giờ `Asia/Ho_Chi_Minh`, không phụ thuộc `process.env.TZ` của container Docker (thường là `UTC`) và không phụ thuộc múi giờ thiết bị người dùng (`AC-01.1`, `TC-001`).
2. **Một Calendar Engine dùng chung, không duplicate logic xuống Browser:** `packages/calendar-engine` chỉ thực thi trên Node.js server runtime thông qua `CalendarService` (dùng chung cho cả Server Components SSR và Route Handlers `/api/v1/calendar/*`). Browser client chỉ tương tác DTO JSON qua `TypedCalendarApiClient` (`S11`), không tự tính âm lịch hay Can Chi bằng JS phía client.
3. **Không SSR Hydration Mismatch (`AC 2`):** Tuyệt đối cấm Client Component tự đọc `new Date()`, `Date.now()`, `Intl.DateTimeFormat()` (múi giờ máy client) hoặc nhánh phụ thuộc `window` trong lần render đầu tiên. Mọi ngày khởi tạo (`todaySolar`, `selectedDay`, `dayInfo`, `rulesVersion`) được Server Component serialize thành plain DTO trước khi hydrate.
4. **Không Fetch N+1 & Không Tính N+1 (`AC 2`):**
   - Server Components gọi trực tiếp `CalendarService` (0 HTTP loopback).
   - Mỗi màn hình gọi tối đa **1 aggregate service call** cho render ban đầu (`getTodayView`, `getDayView`, `getMonthView`, `getYearView`, `getHolidaysByYear`). Nghiêm cấm vòng lặp gọi `getDayInfo()` 30 hoặc 365 lần ở tầng UI hoặc Route Handler.
5. **Tách biệt Dữ liệu Bất biến theo `rulesVersion` với Trạng thái `isToday`:**
   - Các phép tính lịch cố định (`DayInfo`, `MonthGrid`, `YearOverview`, `HolidayOccurrence[]`, `LunarMonthOption[]`) là **100% deterministic theo `(params, rulesVersion)`**.
   - Duy nhất cờ `isToday` / `todaySolar` phụ thuộc `ClockAdapter` tại thời điểm request. Vì vậy, lớp Data Cache lưu cấu trúc bất biến theo `rulesVersion` (không lưu cứng `isToday: true`), còn `CalendarService` gắn `isToday` tại thời điểm phục vụ và chính sách HTTP `Cache-Control` ngăn cache vượt nửa đêm `00:00:00 Asia/Ho_Chi_Minh` đối với trang/endpoint có hiển thị `"Hôm nay"`.

---

## 2. Thiết kế `ClockAdapter` & Đồng bộ Múi giờ `Asia/Ho_Chi_Minh` (`UTC+7`)

### 2.1 Nguyên tắc Cô lập Clock khỏi Engine (`S02`, `S11`)
- `packages/calendar-engine` chỉ nhận/trả **Civil Date** (`SolarDate`, `LunarDate`), cấm gọi `Date.now()` hoặc `new Date()`.
- `SystemClockAdapter` nằm tại `apps/web/src/server/calendar/clock-adapter.ts` là nơi duy nhất đọc thời gian hệ thống (`nowMsProvider: () => number = Date.now`). Việc inject `nowMsProvider` cho phép test unit/integration giả lập chính xác thời điểm `23:59:55` → `00:00:05 Asia/Ho_Chi_Minh` mà không phải đổi giờ OS (`TC-001`, `TC-021`).

### 2.2 Thuật toán Xác định `todaySolar` & `secondsUntilVnMidnight`
Vì Việt Nam sử dụng cố định `UTC+7` (`420` phút, `25_200_000` ms) và không áp dụng DST (`03-calendar-rules.md` §2.3), có thể đối chiếu và triển khai an toàn theo chuẩn IANA `Asia/Ho_Chi_Minh`:

1. **Trích xuất `SolarDate` hiện tại (`getTodaySolar()`):**
   - Sử dụng `Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date(nowMs))`.
   - Lấy các part `year`, `month`, `day` chuyển sang số nguyên → `SolarDate` (`{ year, month, day }`).
   - *Lý do dùng `formatToParts` thay vì ghép string tự do:* Không phụ thuộc `process.env.TZ` (chạy giống hệt nhau trên container Docker `UTC` và máy dev `UTC+7` hoặc `UTC-8`) và không phụ thuộc locale phân tách dấu `/` hay `-`.
2. **Tính `getNowIsoVn()`:**
   - Định dạng `YYYY-MM-DDTHH:mm:ss+07:00` từ các part `year`, `month`, `day`, `hour`, `minute`, `second` của `Intl.DateTimeFormat(..., { timeZone: "Asia/Ho_Chi_Minh" })` để ghi vào metadata/audit log khi cần.
3. **Tính `getSecondsUntilVnMidnight()` (`D-S13-01` `Proposed`):**
   - Tính số giây đã trôi qua trong ngày theo `UTC+7`:
     - `elapsedSeconds = hour * 3600 + minute * 60 + second` (`0 .. 86399`).
     - `rawSecondsRemaining = 86400 - elapsedSeconds` (`1 .. 86400`).
   - **Ngưỡng an toàn chống lệch đồng hồ Edge/CDN (`Clock Skew Safety Margin`):**
     - Đặt `SAFETY_MARGIN_SECONDS = 2` khi tính `s-maxage` cho CDN/Nginx:
       - Nếu `rawSecondsRemaining <= 5`: không cho CDN cache (`s-maxage=0`, chỉ dùng `private, no-store` hoặc `no-cache, must-revalidate`) để tránh sát biên `23:59:58–23:59:59 VN` bị trễ 1–2 giây qua `00:00:00 VN`.
       - Ngược lại: `safeEdgeTtl = Math.min(MAX_TODAY_EDGE_TTL, rawSecondsRemaining - SAFETY_MARGIN_SECONDS)` (với `MAX_TODAY_EDGE_TTL = 300` giây = `5` phút cho `/api/v1/calendar/today` hoặc theo §6.3).
   - **Giá trị `nextVnMidnightUtcMs` gửi xuống client:**
     - `nextVnMidnightUtcMs = nowMs + rawSecondsRemaining * 1000`.
     - Đây là **UTC epoch millisecond tuyệt đối** (đồng nhất toàn cầu, không bị lệch bởi timezone máy client!). Client chỉ tính `delayMs = Math.max(1000, nextVnMidnightUtcMs - Date.now() + 1500)` để đặt timer kiểm tra sau nửa đêm VN `+1.5s`.

---

## 3. Kiến trúc Shared Engine Server/Client & Chống N+1

### 3.1 Phân bổ Trách nhiệm Giữa Server và Client (`S06`, `S11`)

| Thành phần | Chạy ở đâu | Cách tiếp cận `CalendarEngine` / Dữ liệu | Ràng buộc Chống Duplicate & N+1 |
|---|---|---|---|
| **Server Components (`app/**`)** | Node.js Server | Gọi trực tiếp `CalendarService` → `RuleSnapshotResolver` → `CalendarEngine` | **0 HTTP loopback** (`no fetch('/api/v1/...')` trong RSC). Mỗi route gọi đúng **1 aggregate method**. |
| **Route Handlers (`/api/v1/calendar/*`)** | Node.js Server | Validate `Zod` → gọi cùng `CalendarService` → trả `ApiSuccessResponse<T>` | **0 tính toán trực tiếp** trong Route Handler; dùng chung `CalendarDataCache` với SSR. |
| **Browser Interactive Islands (`features/*`)** | Browser | Đọc **initial DTO** từ props SSR; chỉ gọi `TypedCalendarApiClient` (`same-origin /api/v1`) khi user tương tác cần dữ liệu mới | **0 bản sao Engine ở client.** Không bundle `packages/calendar-engine` hay `@prisma/client` vào JS trình duyệt (`F02` ESLint check). |

### 3.2 Chiến lược Chống N+1 ở Cả Server lẫn Client

| Điểm có nguy cơ N+1 | Giải pháp Bắt buộc trong `S13` |
|---|---|
| **`SCR-01` Trang chủ `/`** | `CalendarService.getTodayView()` thực hiện **1 lần** lấy `RuleSnapshot`, tính `getDayInfo(todaySolar)`, `getMonthGrid(todaySolar.year, todaySolar.month)`, `addSolarDays` (`prevDate`/`nextDate`) và lọc `upcomingHolidays` từ `getHolidays` trong **cùng 1 nhịp server execution**; không để component con tự fetch thêm `/today` hay `/holidays` lúc mount. |
| **`SCR-01` Mini-grid đổi tháng trên Home** | Khi người dùng bấm `‹`/`›` trên mini-grid tại `/` (không đổi URL `/`), client gọi đúng **1 request** `GET /api/v1/calendar/months/{year}/{month}` và cache theo `(year, month, rulesVersion)` trong `Map` cục bộ của phiên để bấm qua lại giữa 2 tháng gần nhau không fetch lặp lại. |
| **`SCR-03` Lịch tháng (`/lich-thang/YYYY/MM`)** | `CalendarService.getMonthView(year, month, selectedDay)` trả trọn vẹn `grid` (`28..42` ô đã có đủ `solar`, `lunar`, `holidays`), `todaySolar`, `selectedDayInfo` và `monthHolidays` trong **1 lần SSR**. Khi bấm ô khác trong cùng tháng, client dùng ngay thông tin cơ bản trên cell và gọi tối đa **1 request** `GET /api/v1/calendar/days/{YYYY-MM-DD}` cho `DayDetailPanel` (lưu cache theo `(date, rulesVersion)` trong state phiên để bấm lại ô cũ = `0` request). |
| **`SCR-04` Lịch năm (`/lich-nam/YYYY`)** | `CalendarService.getYearView(year)` gọi `engine.getYearOverview(year)` — tính lưới 12 tháng thuần số học Gregorian (`getWeekday` + `daysInSolarMonth`) kết hợp `engine.getHolidays(year)` **1 lần duy nhất**; **nghiêm cấm** gọi `getDayInfo` `365`/`366` lần (`S11` §3.3). |
| **`SCR-05` Đổi ngày âm – dương** | Chỉ gọi `GET /api/v1/calendar/lunar-months/{year}` **khi đổi sang tab Âm → Dương hoặc thay đổi giá trị `lunarYear`** (giữ cache client theo `(lunarYear, rulesVersion)`), và gọi `convert/*` đúng 1 lần mỗi lần submit hợp lệ. |

---

## 4. Sequence Diagrams cho 4 Luồng Cốt lõi (`Home`, `Day`, `Month`, `Converter`)

### 4.1 Luồng 1 — Trang chủ `/` (`SCR-01`) & Rollover Trước/Sau Nửa đêm VN (`TC-001`, `TC-021`)

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser (Múi giờ bất kỳ, vd UTC-8)
  participant EDGE as Nginx / Edge Proxy
  participant SSR as Next.js RSC (app/page.tsx)
  participant SVC as CalendarService & ClockAdapter
  participant REPO as RuleSnapshotResolver (MySQL/Cache)
  participant ENG as Pure CalendarEngine

  rect rgb(235, 245, 255)
    Note over B,ENG: Giai đoạn A — Initial SSR trước nửa đêm VN (vd: 23:55:00 Asia/Ho_Chi_Minh)
    B->>EDGE: GET / (Cookie không chứa timezone hay auth)
    EDGE->>SSR: Forward GET / (Cache bypass/short TTL <= secondsUntilVnMidnight)
    SSR->>SVC: getTodayView()
    SVC->>SVC: ClockAdapter.getTodaySolar() -> 2026-12-18 (UTC+7)<br/>getSecondsUntilVnMidnight() -> 300s
    SVC->>REPO: getActiveSnapshot() (L1 RAM hoặc MySQL REPEATABLE READ)
    REPO-->>SVC: RuleSnapshot (rulesVersion = vn-cal-2026.1)
    SVC->>ENG: getDayInfo + getMonthGrid + getHolidays (Data Cache theo rulesVersion)
    ENG-->>SVC: TodayViewDto (dayInfo, monthGrid, upcomingHolidays, todaySolar)
    SVC-->>SSR: ServiceResponse<TodayViewDto> + nextVnMidnightUtcMs
    SSR-->>EDGE: HTTP 200 SSR HTML (Cache-Control: private, no-cache, must-revalidate)
    EDGE-->>B: HTML đầy đủ + props serialized (Hydration khớp 100%, 0 dùng new Date())
  end

  rect rgb(255, 246, 232)
    Note over B,ENG: Giai đoạn B — Đồng hồ VN bước qua 00:00:00 (00:00:02 VN) khi tab đang mở hoặc focus lại
    B->>B: Timer (nextVnMidnightUtcMs + 1.5s) hoặc visibilitychange/focus
    B->>EDGE: GET /api/v1/calendar/today (fetch cache: no-store)
    EDGE->>SSR: Route Handler /api/v1/calendar/today
    SSR->>SVC: getTodayDayInfo() -> ClockAdapter -> 2026-12-19 (UTC+7)
    SVC-->>B: HTTP 200 { data: DayInfo(2026-12-19), meta }<br/>(s-maxage <= safeSecondsUntilNextMidnight)
    alt solar nhận về !== initialTodaySolar trên UI
      B->>SSR: router.refresh() (tải lại RSC payload cho /)
      SSR-->>B: Cập nhật đồng nhất Hero + MiniGrid + UpcomingHolidays sang 2026-12-19
    end
  end
```

### 4.2 Luồng 2 — Trang Lịch ngày `/lich-ngay/YYYY-MM-DD` (`SCR-02`) — Fixed Date & Versioned Cache

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser / Crawler
  participant SSR as Next.js RSC (lich-ngay/[date]/page.tsx)
  participant PARSE as WebRouteParser
  participant SVC as CalendarService & ClockAdapter
  participant CACHE as CalendarDataCache (Tag: rules:{ver})
  participant REPO as RuleSnapshotResolver (MySQL)
  participant ENG as Pure CalendarEngine

  B->>SSR: GET /lich-ngay/2007-02-17
  SSR->>PARSE: parseDaySlug("2007-02-17")
  alt Sai định dạng hoặc ngày vô nghĩa (vd: 2026-02-31, 1900-02-29)
    PARSE-->>SSR: { kind: "invalid", code: "INVALID_DATE" }
    SSR-->>B: HTTP 404 + SCR-07 Invalid Date (Cache-Control: no-store, noindex)
  else Ngày Gregorian hợp lệ
    SSR->>SVC: getDayView({ year: 2007, month: 2, day: 17 })
    SVC->>REPO: getActiveSnapshot()
    REPO-->>SVC: RuleSnapshot (rulesVersion = vn-cal-2026.1)
    SVC->>SVC: Kiểm tra range [minSolarYear..maxSolarYear]
    alt Ngoài phạm vi hỗ trợ
      SVC-->>SSR: Result Err OUT_OF_SUPPORTED_RANGE
      SSR-->>B: HTTP 404 + SCR-07 Out-of-Range (noindex, no-store)
    else Trong phạm vi hỗ trợ
      SVC->>CACHE: Lookup key "day-core:2007-02-17:vn-cal-2026.1"
      alt Cache Hit
        CACHE-->>SVC: DayInfoCore + navigation (prevDate, nextDate)
      else Cache Miss
        SVC->>ENG: engine.getDayInfo + engine.addSolarDays(-1/+1)
        ENG-->>SVC: DayInfoCore + navigation
        SVC->>CACHE: Set key (tag: calendar-rules, rules:vn-cal-2026.1, day:2007-02-17)
      end
      SVC->>SVC: Gán động isToday = (compareSolarDates(input, clock.getTodaySolar()) === 0)
      SVC-->>SSR: DayViewDto + rulesVersion
      SSR-->>B: HTTP 200 SSR HTML + canonical /lich-ngay/2007-02-17
    end
  end
  Note over B,SSR: Khi qua 00:00 VN: Reload hoặc giữ tab tại /lich-ngay/2007-02-17 LUÔN giữ nguyên ngày 2007-02-17 (không đổi sang Hôm nay)
```

### 4.3 Luồng 3 — Trang Lịch tháng `/lich-thang/YYYY/MM` (`SCR-03`) — Query `?day=DD` & Single-Fetch Detail

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant UI as MonthClientIsland (SCR-03)
  participant SSR as Next.js RSC (lich-thang/[year]/[month])
  participant SVC as CalendarService
  participant API as Route Handler (/api/v1/calendar/days/{date})

  rect rgb(235, 245, 255)
    Note over B,SVC: Lần tải đầu tiên SSR (vd: /lich-thang/2026/12?day=18)
    B->>SSR: GET /lich-thang/2026/12?day=18
    SSR->>SSR: WebRouteParser.parseMonthParams("2026", "12")<br/>(nếu month="2" -> 308 tới /lich-thang/2026/02)
    SSR->>SSR: parseMonthSelectedDayQuery("18", 2026, 12) -> 18<br/>(nếu ?day=31 ở tháng 30 ngày -> null + invalidDayQuery=true)
    SSR->>SVC: getMonthView(2026, 12, selectedDay=18)
    SVC-->>SSR: MonthViewDto (grid 7 cột + selectedDayInfo(18) + monthHolidays + todaySolar)
    SSR-->>B: HTTP 200 SSR HTML (Canonical bỏ ?day, robots noindex nếu có ?day)
    Note over B,UI: UI hydrate từ đúng selectedDay=18 & grid từ Server -> 0 Hydration Mismatch, 0 N+1 fetch
  end

  rect rgb(242, 250, 242)
    Note over B,API: Tương tác chọn ô ngày khác trong tháng (vd: ngày 22)
    B->>UI: Click ô ngày 22/12/2026
    UI->>UI: Kiểm tra client cache Map["2026-12-22:vn-cal-2026.1"]
    UI->>B: router.replace("/lich-thang/2026/12?day=22", { scroll: false })
    UI->>UI: Cập nhật ngay preview sơ bộ từ MonthCell (dương, âm, lễ)
    alt Chưa có trong client Map
      UI->>API: GET /api/v1/calendar/days/2026-12-22 (1 request duy nhất)
      API->>SVC: getDayInfo(2026-12-22) (dùng chung Data Cache)
      API-->>UI: 200 DayInfo (bổ sung Can Chi / Tiết khí / Giờ tốt nếu verified)
      UI->>UI: Lưu vào client Map theo (date, rulesVersion)
    end
    Note over B,UI: Bấm "Xem chi tiết ngày" -> router.push(/lich-ngay/2026-12-22); bấm Back -> khôi phục ?day=22
  end
```

### 4.4 Luồng 4 — Trang Đổi ngày `/doi-ngay-am-duong` (`SCR-05`) — Two-way Conversion & Stale Clear

```mermaid
sequenceDiagram
  autonumber
  participant U as Người dùng
  participant FORM as ConverterForm (Client Island)
  participant CLIENT as TypedCalendarApiClient (Zod)
  participant RH as Route Handler (/api/v1/calendar/*)
  participant SVC as CalendarService & Engine

  Note over U,FORM: Shell SSR đã nạp sẵn supportedRange & rulesVersion từ CalendarService.getMeta()
  U->>FORM: Chọn tab "Âm -> Dương" & nhập năm âm = 2033
  FORM->>FORM: Clear kết quả cũ & clear lỗi cũ ngay lập tức (AC-05.4)
  FORM->>CLIENT: getLunarMonths(2033) (bỏ qua nếu đã có trong Map theo rulesVersion)
  CLIENT->>RH: GET /api/v1/calendar/lunar-months/2033
  RH->>SVC: getLunarMonthOptions(2033)
  SVC-->>RH: 13 tháng (gồm Tháng 11 & Tháng 11 nhuận, isLeapMonth boolean)
  RH-->>CLIENT: 200 LunarMonthsDto
  CLIENT-->>FORM: Validate Zod -> Populate dropdown tháng rõ "Tháng 11 nhuận"

  U->>FORM: Chọn Tháng 11 nhuận (isLeapMonth=true), Ngày = 1, bấm "Đổi ngày"
  FORM->>FORM: Set loading=true (giữ nguyên input, không dùng fallback math)
  FORM->>CLIENT: convertLunarToSolar({ year: 2033, month: 11, day: 1, isLeapMonth: true })
  CLIENT->>RH: GET /api/v1/calendar/convert/lunar-to-solar?year=2033&month=11&day=1&isLeapMonth=1
  RH->>SVC: convertLunarToSolar(...)
  alt Hợp lệ (vd: 2033-12-22)
    SVC-->>RH: 200 LunarToSolarConversionDto
    RH-->>CLIENT: JSON 200
    CLIENT-->>FORM: Render kết quả + link /lich-ngay/2033-12-22 (aria-live polite)
  else Lỗi (vd: ngày 30 ở tháng 29 ngày, hoặc 2026-02-31 ở tab Dương->Âm)
    SVC-->>RH: 422 { error: { code, message, fields } }
    RH-->>CLIENT: JSON 422
    CLIENT-->>FORM: Gắn lỗi đúng field (fields) & focus tới trường lỗi đầu tiên (AC-05.3)
  end

  U->>FORM: Sửa lại bất kỳ input nào (ngày/tháng/năm/nhuận) hoặc đổi tab
  FORM->>FORM: Xóa ngay kết quả cũ (Stale Result Cleared -> tránh hiểu nhầm)
```

*(Ghi chú đồng nhất cho `SCR-04` `/lich-nam/YYYY` và `SCR-06` `/ngay-le`, `/ngay-le/YYYY`: cả hai đều dùng cùng mẫu SSR qua `CalendarService.getYearView()` / `getHolidaysByYear()`, khóa Data Cache theo `rulesVersion`, và `/ngay-le` không tham số tuân thủ cùng chính sách TTL nửa đêm VN như `/`; chi tiết bộ lọc `?category=` dùng `router.replace` giống `?day=DD` ở `SCR-03`.)*

---

## 5. Quản lý State & Nguyên tắc Chống SSR Hydration Mismatch (`AC 2`)

### 5.1 Ma trận Phân bổ State (`S06`, `S12`, `MASTER_DESIGN.md` §6.3)

| Dữ liệu / Trạng thái | Nơi lưu trữ Chính thức | Cơ chế Cập nhật | Ghi chú Bảo toàn & Đồng bộ |
|---|---|---|---|
| **Ngày/tháng/năm đang xem** (`SCR-02`, `SCR-03`, `SCR-04`, `SCR-06`) | **URL Path** (`/lich-ngay/YYYY-MM-DD`, `/lich-thang/YYYY/MM`, `/lich-nam/YYYY`, `/ngay-le/YYYY`) | `<Link>` hoặc `router.push` | Shareable, SEO canonical, Reload/Back/Forward chuẩn. |
| **Ngày đang chọn trên lưới tháng** (`SCR-03`) | **URL Query `?day=DD`** | `router.replace(..., { scroll: false })` | Phục hồi khi reload hoặc Back từ `/lich-ngay/YYYY-MM-DD`; đổi tháng bằng `‹`/`›` reset về `1` (`D-S12-02`). |
| **Bộ lọc loại ngày lễ** (`SCR-06`) | **URL Query `?category=...`** | `router.replace(..., { scroll: false })` | Giữ bộ lọc khi quay lại từ chi tiết ngày lễ. |
| **Input & kết quả tạm của form Đổi ngày** (`SCR-05`) | **React Local Component State** | `useState` / `useReducer` | Xóa kết quả ngay khi sửa input hoặc đổi tab (`AC-05.4`); Reload trả về form sạch. |
| **Tháng preview trên mini-grid trang chủ** (`SCR-01`) | **React Local Component State** | `useState` khởi tạo từ `todaySolar.year/month` | Không thay đổi URL `/` hay hero "Hôm nay"; hiển thị rõ CTA mở `/lich-thang/YYYY/MM`. |
| **Trạng thái UI tạm (mobile menu, picker popover, copy toast)** | **React Local Component State** | `useState` + đóng khi `pathname` đổi | Kiểm soát focus/Escape theo `U03`/`U11`. |
| **Cache nhẹ trong phiên của client** (`DayInfo`, `MonthGrid`, `LunarMonths`) | **In-memory `Map` theo phiên** (key gắn `rulesVersion`) | Đọc/ghi trong event handler / `useEffect` | Bị vứt bỏ khi reload trang; không dùng `localStorage` làm nguồn sự thật lịch (`MASTER_DESIGN.md` §6.3). |
| **Ngày "Hôm nay" chính thức** | **Server `ClockAdapter` (`Asia/Ho_Chi_Minh`)** | SSR prop `todaySolar` + `/api/v1/calendar/today` | Client không tự tính từ đồng hồ máy. |
| **Bộ quy tắc & nguồn dữ liệu** | **MySQL `active_rule_version` (`RuleSnapshot`)** | Atomic publish CLI + cache invalidation | Một request luôn gắn với đúng một `rulesVersion`. |

### 5.2 Quy tắc Bắt buộc Chống SSR Hydration Mismatch (`6 Guardrails`)

1. **Cấm đọc đồng hồ trình duyệt lúc khởi tạo:** Không bao giờ viết `useState(() => new Date())` hay tính `isToday` ở Client Component trong render pass đầu tiên. Client nhận `todaySolar` và `selectedDay` từ Server Component props.
2. **Mọi giá trị qua ranh giới RSC → Client đều là Plain JSON Serializable:** Chỉ truyền `{ year, month, day }`, `{ year, month, day, isLeapMonth }`, `string` ISO, `number`, `boolean`. Tuyệt đối không truyền instance `Date`, `Map`, `Set`, hay `BigInt`.
3. **Đồng bộ Query Params (`?day=DD`, `?category=...`) từ Server xuống Client:** Server Component đọc `searchParams`, validate qua `WebRouteParser`, và truyền giá trị đã chuẩn hóa (`selectedDay`, `invalidDayQuery`, `activeCategory`) vào `ClientIsland` làm initial state — không chờ `useSearchParams()` trong `useEffect` mới chọn ngày (vừa tránh chớp layout CLS, vừa tránh mismatch HTML).
4. **Hiệu ứng chỉ chạy phía Client (`navigator.clipboard`, `window`, Timer nửa đêm) đặt trong `useEffect` hoặc Event Handler:** Khi render lần đầu (kể cả trên server lẫn client), không rẽ nhánh JSX theo `typeof window !== "undefined"` hay `typeof navigator?.clipboard`.
5. **Locale & Định dạng Chuỗi Nhất quán (`vi-VN`):** Mọi chuỗi hiển thị ngày tháng tiếng Việt (`formatSolarDateVi`, `formatLunarDateVi`, tên thứ `Thứ Hai`..`Chủ nhật`) được tạo sẵn từ helpers thuần của `packages/calendar-engine` / DTO server, không để `Date.prototype.toLocaleDateString()` của trình duyệt tự sinh chuỗi khác nhau giữa Node ICU và Chrome/Safari.
6. **Không đọc `localStorage`/`sessionStorage` trong render pass đầu:** MVP (`FR-12`) chỉ có Light Mode; nếu có state phụ thuộc browser storage trong tương lai, chỉ cập nhật sau mount (`useEffect`) hoặc qua cookie server-readable.

---

## 6. Chiến lược Cache Đa tầng, TTL Nửa đêm VN & Invalidation (`AC 1`)

### 6.1 Kiến trúc Cache 3 Tầng (Không Dùng Redis ở MVP theo `ADR-003` & `S06`)

```mermaid
flowchart LR
  REQ["Request (SSR / API)"] --> NGINX["Tầng 3: HTTP / Nginx Proxy Cache\n(Cache-Control + s-maxage có kiểm soát\ntheo TTL nửa đêm VN)"]
  NGINX --> NEXT["Next.js App Runtime"]
  NEXT --> L2["Tầng 2: Next.js Data Cache (CalendarDataCache)\nKey có rulesVersion | Tag: calendar-rules, rules:{ver}"]
  L2 --> SVC["CalendarService\n(+ ClockAdapter gán động isToday)"]
  SVC --> L1["Tầng 1: Process-level RuleSnapshot Cache\n(active_rule_version probe 30s + invalidation hook)"]
  L1 --> MYSQL[("MySQL 8.x (lichviet_ro)\n7 bảng DATA-REF")]
```

### 6.2 Thiết kế Tầng 1 & Tầng 2 (Server Application Cache)

1. **Tầng 1 — Process-level `RuleSnapshot` Cache (`PrismaMySqlRuleRepository` / `RuleSnapshotResolver`):**
   - Trong môi trường bình thường, 7 bảng `DATA-REF` chỉ có vài chục tới vài trăm dòng và rất ít thay đổi.
   - Cache trong RAM tiến trình Node.js bản `RuleSnapshot` đã load kèm `versionId`, `rulesVersion`, `checksumSha256`, `loadedAtMs`.
   - **Cơ chế chống stale nhẹ (`Version Pointer Probe`):** Đặt `POINTER_PROBE_TTL_MS = 30_000` (`30s`). Trong vòng `30s`, các request dùng lại ngay `RuleSnapshot` trong RAM (0 query MySQL). Quá `30s`, chạy đúng **1 truy vấn cực nhẹ** (`SELECT rule_version_id FROM active_rule_version WHERE singleton_key = 1`).
     - Nếu `rule_version_id === cached.versionId`: cập nhật `lastVerifiedAtMs = now` và tiếp tục dùng snapshot hiện tại (`< 1ms`).
     - Nếu `rule_version_id !== cached.versionId`: mở **1 `REPEATABLE READ` read-only transaction** (`S10` §7.3) nạp toàn bộ snapshot mới (kiểm tra `status === 'published'` và checksum), thay thế nguyên tử `cached` trong RAM (**Zero Version Mixing**).
   - **In-flight Deduplication (Chống Thundering Herd):** Nếu có `100` request đồng thời gặp miss L1 hoặc phát hiện đổi version, sử dụng chung 1 `Promise<Result<RuleSnapshot>>` đang chạy (`singleflight`) để chỉ gửi **1** batch query xuống MySQL.

2. **Tầng 2 — Next.js Data Cache (`CalendarDataCache` theo `rulesVersion`):**
   - Sử dụng cơ chế cache server của Next.js (`unstable_cache` / `'use cache'` tùy phiên bản Next.js được pin ở `F01`) bọc quanh các hàm tính toán thuần từ `CalendarEngine`:
     - `day-core:{YYYY-MM-DD}:{rulesVersion}` (tags: `["calendar-rules", "rules:{rulesVersion}", "day:{YYYY-MM-DD}"]`)
     - `month-grid:{YYYY}-{MM}:{rulesVersion}` (tags: `["calendar-rules", "rules:{rulesVersion}", "month:{YYYY}-{MM}"]`)
     - `year-overview:{YYYY}:{rulesVersion}` (tags: `["calendar-rules", "rules:{rulesVersion}", "year:{YYYY}"]`)
     - `holidays-year:{YYYY}:{rulesVersion}` (tags: `["calendar-rules", "rules:{rulesVersion}", "holidays:{YYYY}"]`)
     - `lunar-months:{lunarYear}:{rulesVersion}` (tags: `["calendar-rules", "rules:{rulesVersion}"]`)
     - `meta:{rulesVersion}` (tags: `["calendar-rules", "rules:{rulesVersion}"]`)
   - **Quy tắc an toàn bắt buộc:**
     - **Chỉ cache khi `Result.ok === true`.** Tuyệt đối không cache `INVALID_DATE`, `OUT_OF_SUPPORTED_RANGE`, `DATA_UNAVAILABLE` hay exception.
     - **Không lưu `isToday` / `todaySolar` trong entry cache cố định.** `CalendarService` luôn so sánh `ClockAdapter.getTodaySolar()` ở tầng service sau khi lấy dữ liệu từ Tầng 2 để trả về `DayViewDto` / `MonthViewDto` / `YearViewDto`. Nhờ vậy, một entry `day-core:2026-12-18:vn-cal-2026.1` không bao giờ hiển thị nhầm badge `"Hôm nay"` sang ngày `2026-12-19`.

### 6.3 Thiết kế Tầng 3 — Ma trận Chính sách Render & HTTP `Cache-Control` Theo Route (`D-S13-03` `Proposed`)

| Route / Endpoint | Chiến lược Render Next.js | Giá trị `Cache-Control` Đề xuất | Lý do & Bảo vệ Biên Nửa đêm VN |
|---|---|---|---|
| **`/`** (`SCR-01`) & **`/ngay-le`** (`SCR-06` alias) | **Dynamic SSR** (`force-dynamic`) | `private, no-cache, must-revalidate` *(hoặc nếu Nginx bật micro-cache: `public, max-age=0, s-maxage=min(60, safeSecondsUntilVnMidnight), must-revalidate` khi `safeSecondsUntilVnMidnight > 5`)* | Đảm bảo **không bao giờ** giữ trang Hôm nay cũ qua `00:00:00 Asia/Ho_Chi_Minh` (`AC-01.3`, `TC-021`). Browser reload luôn nhận ngày VN mới nhất. |
| **`/api/v1/calendar/today`** | Dynamic Route Handler | `public, max-age=0, s-maxage=min(300, safeSecondsUntilVnMidnight), must-revalidate` *(khi `safeSecondsUntilVnMidnight <= 5`: `no-store`)* | Khớp `calendar-v1.yaml`. Client sync qua nửa đêm truyền `cache: "no-store"` ở `fetch()` để bỏ qua mọi cache browser cục bộ. |
| **`/lich-ngay/YYYY-MM-DD`**, **`/lich-thang/YYYY/MM`**, **`/lich-nam/YYYY`**, **`/ngay-le/YYYY`** *(khi là quá khứ `< today` / `< currentMonth` / `< currentYear`)* | **On-demand SSR** + Tầng 2 `CalendarDataCache` | `public, max-age=300, s-maxage=3600, stale-while-revalidate=60` *(kèm `ETag` chứa `rulesVersion`)* | Dữ liệu quá khứ không thể trở thành `"Hôm nay"` nữa; deterministic 100% theo `rulesVersion`. |
| **`/lich-ngay/YYYY-MM-DD`**, **`/lich-thang/YYYY/MM`**, **`/lich-nam/YYYY`**, **`/ngay-le/YYYY`** *(khi là hiện tại hoặc tương lai `>= today`)* | **On-demand SSR** + Tầng 2 `CalendarDataCache` | `public, max-age=0, s-maxage=min(3600, safeSecondsUntilVnMidnight), must-revalidate` *(khi `safeSecondsUntilVnMidnight <= 5`: `no-store`)* | Ngày tương lai sẽ trở thành `"Hôm nay"` lúc `00:00 VN`; giới hạn `s-maxage <= safeSecondsUntilVnMidnight` ngăn giữ HTML không có/có sai badge `"Hôm nay"` qua nửa đêm mà vẫn hit Data Cache Tầng 2 (`< 5ms` SSR). |
| **`/api/v1/calendar/days/{date}`**, **`/months/{y}/{m}`**, **`/years/{y}`**, **`/holidays/{y}`** | Route Handler + Tầng 2 `CalendarDataCache` | Theo quy tắc quá khứ vs hiện tại/tương lai ở 2 dòng trên (`max-age=60, s-maxage <= safeSecondsUntilVnMidnight` cho hiện tại/tương lai; `s-maxage=3600` cho quá khứ) | Nhất quán hoàn toàn giữa SSR và API (`isToday`/`todaySolar`). |
| **`/api/v1/calendar/convert/*`**, **`/lunar-months/{y}`**, **`/meta`** | Route Handler + Tầng 2 `CalendarDataCache` | `public, max-age=300, s-maxage=3600, stale-while-revalidate=60` | Kết quả converter và `lunar-months` không phụ thuộc `todaySolar`. |
| **`/doi-ngay-am-duong`**, **`/gioi-thieu`**, **`/chinh-sach`** | **Static / ISR** gắn `rulesVersion` (`revalidate: 3600` + tag `calendar-rules`) | `public, max-age=300, s-maxage=3600, stale-while-revalidate=60` | Tự cập nhật khi publish `RuleVersion` mới (`supportedRange`, `verifiedRange`, `sources`). |
| **`/_next/static/*`** | Static Assets có content hash | `public, max-age=31536000, immutable` | Tài nguyên bất biến theo build hash (`MASTER_DESIGN.md` §6.4). |
| **`/healthz`**, mọi **`404` / `422` / `429` / `500` / `503`** | Dynamic / Error Boundary | **`no-store, must-revalidate`** | Tuyệt đối không cache lỗi như success (`MASTER_DESIGN.md` §6.4). |

---

## 7. Luồng Cập nhật Rule (`Publish` / `Rollback`) & Cache Invalidation (`AC 1`)

Kết nối trực tiếp với cơ chế **`active_rule_version` singleton pointer** trong MySQL 8.x đã đặc tả ở [database-physical-design.md §7.3](./database-physical-design.md) (`S10`):

```mermaid
sequenceDiagram
  autonumber
  participant OP as Release Maintainer / CLI
  participant DB as MySQL 8.x (lichviet_migrator)
  participant HOOK as Internal Endpoint<br/>(/api/internal/cache/invalidate)
  participant L1 as Process RuleSnapshot Cache
  participant L2 as Next.js Data Cache (revalidateTag)
  participant BROWSER as Traffic Mới (SSR & /api/v1)

  Note over OP,DB: Bước 1 — Import idempotent bản mới (status='published', chưa trỏ active) -> 0 ảnh hưởng traffic
  OP->>DB: BEGIN TRANSACTION
  OP->>DB: UPDATE active_rule_version SET previous_version_id = :oldId,<br/>rule_version_id = :newId, activated_at = UTC_NOW WHERE singleton_key = 1
  OP->>DB: COMMIT
  Note over DB: Từ thời điểm COMMIT, MySQL trỏ nguyên tử sang phiên bản mới (vd: vn-cal-2026.2)

  OP->>HOOK: POST /api/internal/cache/invalidate<br/>Header: X-Internal-Token: <INTERNAL_REVALIDATE_TOKEN><br/>Body: { "previousVersion": "vn-cal-2026.1", "activeVersion": "vn-cal-2026.2" }
  HOOK->>HOOK: Verify token & loopback/private network only (403 nếu sai)
  HOOK->>L1: RuleSnapshotResolver.invalidate() (xóa snapshot RAM ngay lập tức)
  HOOK->>L2: revalidateTag("calendar-rules") + revalidateTag("rules:vn-cal-2026.1")
  HOOK-->>OP: HTTP 200 { invalidated: true, activeVersion: "vn-cal-2026.2" }

  BROWSER->>L1: Request mới tới / hoặc /lich-ngay/2026-02-16
  L1->>DB: REPEATABLE READ transaction đọc trọn snapshot vn-cal-2026.2
  DB-->>L1: RuleSnapshot (vn-cal-2026.2)
  L1->>L2: Key mới "day-core:2026-02-16:vn-cal-2026.2" (tự tách biệt khỏi key cũ)
  L2-->>BROWSER: Dữ liệu mới đồng nhất 100% (Zero Version Mixing)
```

### 7.1 Cơ chế Bảo vệ Kép Khi Invalidation Gặp Lỗi hoặc Chạy Nhiều Worker/Container
1. **Cách ly khóa Cache theo `rulesVersion`:** Vì mọi key ở Tầng 2 (`day-core:...:{rulesVersion}`) và `ETag` HTTP đều nhúng trực tiếp chuỗi `rulesVersion`, ngay cả khi `revalidateTag()` chưa kịp dọn entry cũ, **chỉ cần Tầng 1 đổi sang `vn-cal-2026.2` là mọi lookup ở Tầng 2 lập tức chuyển sang namespace key mới**, không bao giờ đọc nhầm kết quả của `vn-cal-2026.1`.
2. **Tự đồng bộ qua `Pointer Probe 30s`:** Trong trường hợp hook `POST /api/internal/cache/invalidate` bị timeout mạng nội bộ hoặc có `> 1` instance Node.js chạy song song, mọi worker đều tự phát hiện thay đổi `active_rule_version.rule_version_id` tối đa sau `30` giây thông qua query `SELECT rule_version_id` nhẹ ở Tầng 1.
3. **Rollback tức thì (`calendar:rollback`):** Thực hiện y hệt luồng trên theo chiều ngược lại (`active_rule_version` trỏ về `previous_version_id`, bản lỗi chuyển `retired`, gọi `/api/internal/cache/invalidate`). Cache quay về `vn-cal-2026.1` ngay lập tức.
4. **Ràng buộc bảo mật endpoint nội bộ:** `/api/internal/cache/invalidate` tuyệt đối không được Nginx reverse proxy expose ra Internet (chặn `403`/`404` tại Edge và kiểm tra `INTERNAL_REVALIDATE_TOKEN` constant-time ở Next.js; chi tiết kiểm soát truy cập bổ sung tại `S14`).

---

## 8. Luồng Xử lý Sự cố & Fallback (`Outage Handling`) (`AC 1`, `TC-012`, `TC-020`)

### 8.1 Sơ đồ Quyết định Khi Gặp Outage / Thiếu Dữ liệu

```mermaid
flowchart TD
  REQ["Incoming Request (SSR / /api/v1)"] --> PARSE{"Input / Route hợp lệ?"}
  PARSE -- "Không (vd: 2026-02-31, month=13)" --> ERR404["SSR: HTTP 404 (SCR-07 Invalid Date)\nAPI: HTTP 422 JSON\n(no-store, không normalize)"]
  PARSE -- "Ngoài range" --> ERROOR["SSR: HTTP 404 (SCR-07 Out-of-Range)\nAPI: HTTP 422 JSON (no-store)"]
  PARSE -- "Hợp lệ" --> REPO{"RuleRepository.getActiveSnapshot()\n(MySQL lichviet_ro)"}

  REPO -- "Thành công (Published + Valid Checksum)" --> ENG{"CalendarEngine.compute()"}
  REPO -- "Lỗi DB / Timeout / Thiếu active_rule_version" --> LKG{"Có Last-Known-Good\nverified snapshot trong RAM\ntrong Grace Window?"}

  LKG -- "Có (D-S13-05, max 15 phút\n& log WARN; /healthz -> degraded)" --> ENG
  LKG -- "Không (Cold start lỗi hoặc quá Grace Window)\n(hoặc đã bật RULE_REPO_MODE=file dự phòng)" --> FALLBACK503["Trả DATA_UNAVAILABLE\nSSR: HTTP 503 SCR-07 Fallback UI\nAPI: HTTP 503 JSON\n(Cache-Control: no-store, noindex)\nCấm bịa ngày âm giả!"]

  ENG -- "Unexpected Error" --> ERR500["SSR: HTTP 500 SCR-07 Error Boundary\nAPI: HTTP 500 sanitized JSON\nLog requestId (no-store)"]
  ENG -- "OK (kiểm tra CulturalInfo)" --> CULT{"FR-07 status === 'verified'?"}
  CULT -- "unavailable" --> RENDER_CORE["HTTP 200: Render đầy đủ DATA-CORE + Lễ;\nkhối FR-07 hiện trạng thái 'đang xác minh' / ẩn riêng"]
  CULT -- "verified" --> RENDER_FULL["HTTP 200: Render đầy đủ + sourceIds + disclaimer"]
```

### 8.2 Chi tiết Chính sách Fallback Theo Từng Loại Sự cố

| Loại Sự cố / Outage | Hành vi Hệ thống (`SSR` & `/api/v1`) | Hành vi `/healthz` | Khả năng Phục hồi (Recovery) |
|---|---|---|---|
| **1. MySQL sập / mất kết nối / sai checksum khi đang chạy (`D-S13-05` `Proposed`)** | Nếu đã có **Last-Known-Good (LKG) `RuleSnapshot`** bất biến hợp lệ checksum trong RAM: cho phép phục vụ tạm tối đa **`LKG_GRACE_MS = 900_000` (15 phút)** kèm log cảnh báo mức `ERROR`/`WARN` có rate-limit để tránh gián đoạn đột ngột nếu DB restart nhanh.<br>Nếu **cold-start** chưa có LKG hoặc quá 15 phút DB chưa lên: trả `DATA_UNAVAILABLE` → SSR HTTP **`503`** (`SCR-07`: *"Chưa thể tải dữ liệu lịch. Vui lòng thử lại."*) & API HTTP **`503`** (`Cache-Control: no-store`). | **Luôn probe trực tiếp MySQL** (`SELECT 1` + kiểm `active_rule_version`) → trả **`503`** (`status: "unavailable"`, `checks.repository: "down"`) ngay khi DB lỗi để giám sát/alerting phát hiện tức thì (hoặc `"degraded"` nếu đang dùng LKG theo quy ước chốt ở `S14`). | Khi MySQL phục hồi, chu kỳ probe `30s` (hoặc request mới) tự nạp lại snapshot; nếu DB hỏng kéo dài, ops chuyển env `RULE_REPO_MODE=file` và restart container `app` để chuyển sang `FileRuleRepository` (`data/calendar/` đóng gói sẵn trong Docker image theo `ADR-DB-001` §6). |
| **2. `CalendarEngine` ném exception không mong đợi** | Bắt tại `CalendarService` / Next.js `error.tsx` → trả `INTERNAL_ERROR` (SSR **`500`**, API **`500`** JSON sanitized kèm `requestId`, `Cache-Control: no-store`). Tuyệt đối **không** render giá trị ngày âm mặc định hay lộ stack trace/SQL (`TC-020`). | `checks.engine: "up" / "down"` phản ánh trạng thái tự kiểm tra khởi động. | Người dùng bấm `"Thử lại"` (`router.refresh()`) hoặc `"Về Hôm nay"`; dev điều tra qua `requestId` trong log server. |
| **3. Thiếu dữ liệu `FR-07` (`Can Chi`, `Tiết khí`, `Giờ Hoàng đạo`)** | `CulturalInfo.status = "unavailable"` → `DATA-CORE` (`solar`, `lunar`, `weekday`, `MonthGrid`, `YearOverview`) và `DATA-REF` (`holidays`) vẫn trả **`200 OK`** và cache bình thường; UI ẩn riêng phần chưa xác minh hoặc hiển thị `"Thông tin này đang được xác minh."` (`TC-012`). | Không ảnh hưởng `/healthz` (`200 ok`). | Mở khóa khi đạt 4 điều kiện `FR-07 Data Source Gate` (`C07`–`C09` + publish `RuleVersion` mới). |
| **4. Lỗi mạng / Timeout `5000ms` ở Browser (`TypedCalendarApiClient`)** | **Trên `SCR-05` Đổi ngày:** Giữ input người dùng, xóa kết quả cũ (nếu có), hiển thị thông báo lỗi thân thiện + nút `"Thử lại"`, **không tự tính nhẩm bằng JS**.<br>**Trên `/` (Midnight Sync nền):** Không phá hủy nội dung hiện có nếu chưa quá nửa đêm VN; nếu `Date.now() >= nextVnMidnightUtcMs` mà `/today` lỗi, hiển thị `StatusBanner` cảnh báo nhẹ kèm nút `"Tải lại trang"`.<br>**Trên `SCR-03` click ô ngày:** Hiển thị thông tin dương/âm đã có sẵn trên `MonthCell` và hiện nút `"Thử lại"` trong phần chi tiết văn hóa của `DayDetailPanel`. | — | Retry thủ công từ nút `"Thử lại"`; chỉ auto-retry tối đa `1` lần có backoff ngắn cho request `GET` idempotent khi tab focus lại (không vòng lặp vô hạn). |

---

## 9. Ma trận Truy vết Kiểm thử (`Q02`–`Q04`, `Q07`–`Q08`)

| Test Case / Nhóm (`MASTER_DESIGN.md` §15.2) | Kịch bản Kiểm chứng Cần Thiết cho `S13` | Kỳ vọng Đạt Chuẩn |
|---|---|---|
| **`TC-001` (Timezone khác nhau)** | Đặt OS/Browser ở `America/Los_Angeles` (`UTC-8`), `UTC+0` và `Asia/Tokyo` (`UTC+9`) khi server Docker chạy `UTC`; truy cập `/` và `/api/v1/calendar/today`. | Cả SSR HTML và JSON `/today` trả **cùng một ngày dương/âm theo `Asia/Ho_Chi_Minh`**; Console có **0 cảnh báo hydration mismatch**. |
| **`TC-021` (Qua nửa đêm VN + Cache)** | Mock `ClockAdapter` từ `23:59:55 VN` sang `00:00:05 VN`: (1) Reload `/`, (2) Giữ tab `/` đang mở hoặc kích hoạt `focus`/`visibilitychange`, (3) Reload `/lich-ngay/2026-12-18`. | (1) & (2) Trang `/` cập nhật sang `2026-12-19`, `s-maxage` không trả ngày cũ qua `00:00 VN`; (3) `/lich-ngay/2026-12-18` **giữ nguyên ngày `2026-12-18`** trên URL và nội dung (chỉ cập nhật trạng thái `isToday=false`). |
| **`TC-013` & `TC-006` (URL State & Back/Forward)** | Truy cập `/lich-thang/2026/12` → click ô `18` (`router.replace ?day=18`) → click `"Xem chi tiết ngày"` (`/lich-ngay/2026-12-18`) → bấm `Back` → bấm `F5` Reload. | URL giữ `?day=18`, `DayDetailPanel` hiển thị ngày `18`, không có N+1 request thừa. |
| **`TC-017` (SSR không JS)** | Tắt JavaScript trên browser và kiểm tra HTML thô từ `curl` cho `/`, `/lich-ngay/2007-02-17`, `/lich-thang/2026/12`, `/lich-nam/2026`, `/ngay-le/2026`. | Toàn bộ dữ liệu dương/âm, lưới lịch và liên kết điều hướng có mặt đầy đủ trong SSR HTML. |
| **`TC-012` & `TC-020` (Unavailable & Outage)** | (1) `FR-07` trả `unavailable`; (2) Ngắt kết nối MySQL (khi không có LKG / quá grace window); (3) Chặn mạng `/api/v1/calendar/convert/*` trên `SCR-05`. | (1) Lõi dương/âm hiển thị `200 OK`; (2) SSR & `/api/v1` trả `503` (`Cache-Control: no-store`), không lộ stack trace hay SQL, không bịa ngày âm; (3) `SCR-05` xóa kết quả cũ và báo thử lại. |
| **`Publish / Rollback Invalidation Test`** | Publish `RuleVersion` mới trên MySQL (`active_rule_version` đổi từ `v1` sang `v2`), gửi hook invalidation rồi rollback về `v1`. | Request kế tiếp nhận ngay `rulesVersion = v2` đồng bộ giữa `/` và `/api/v1`, không trộn rule giữa `v1` và `v2`; sau rollback quay lại `v1`. |
| **`Zero N+1 & Bundle Audit` (`F02` / `Q07`)** | Đếm số SQL query trong `getTodayView`, `getMonthView`, `getYearView` và kiểm tra Playwright network trace + bundle analyzer. | `getYearView` không gọi `getDayInfo` `365` lần; `packages/calendar-engine` và `@prisma/client` **vắng mặt** trong client JS chunks. |

---

## 10. Quyết định Đề xuất (`D-S13`), Rủi ro & Checklist Tự kiểm tra

### 10.1 Các Quyết định Đề xuất (`Proposed` — Chờ Duyệt tại `S15` / `G02`)

| Mã quyết định | Liên kết ADR / TBD | Nội dung Đề xuất (`Proposed`) | Mốc chốt |
|---|---|---|---|
| **`D-S13-01`** | `ADR-005`, `TBD-08` | `ClockAdapter` dùng `Intl.DateTimeFormat(..., { timeZone: "Asia/Ho_Chi_Minh" }).formatToParts` (độc lập `TZ` hệ thống); tính `safeEdgeTtl = rawSecondsRemaining - 2s` (tối thiểu `0` khi `<= 5s` trước nửa đêm VN); truyền `nextVnMidnightUtcMs` xuống client để đặt timer + `visibilitychange`/`focus` gọi `/api/v1/calendar/today` (`cache: "no-store"`) và `router.refresh()`. | `S15`, `G02` |
| **`D-S13-02`** | `ADR-004`, `S06`, `S11` | **Không** bundle `packages/calendar-engine` xuống client; Browser chỉ dùng DTO từ SSR và `TypedCalendarApiClient` gọi `/api/v1` (kèm in-memory `Map` theo phiên gắn `rulesVersion` để chống fetch lặp lại trên `SCR-01` mini-grid, `SCR-03`, `SCR-05`). | `S15`, `G02` |
| **`D-S13-03`** | `ADR-010`, `S12` | Tách 2 lớp cache: **Data Cache** (`CalendarDataCache`) lưu kết quả thuần bất biến theo `(params, rulesVersion)` (không chứa `isToday`), và **HTTP Cache-Control** cap `s-maxage <= safeSecondsUntilVnMidnight` cho trang/API có chứa `"Hôm nay"` (bao gồm ngày hiện tại/tương lai), giữ `no-store` cho mọi lỗi `4xx`/`5xx` và `/healthz`. | `S15`, `G02` |
| **`D-S13-04`** | `ADR-DB-001`, `S10` | L1 `RuleSnapshot` cache trong RAM kết hợp probe `active_rule_version.rule_version_id` mỗi `30s` + internal invalidation endpoint `POST /api/internal/cache/invalidate` (`INTERNAL_REVALIDATE_TOKEN`, loopback/private-only) gọi `revalidateTag("calendar-rules")` ngay sau atomic publish/rollback. | `S14`, `S15`, `G02` |
| **`D-S13-05`** | `ADR-DB-001`, `S14` | Cho phép `Last-Known-Good` (LKG) `RuleSnapshot` tối đa `15 phút` trong RAM khi MySQL chập chờn ngắn (vẫn báo `/healthz` lỗi/degraded và ghi log cảnh báo); khi cold-start lỗi hoặc quá 15 phút bắt buộc trả `503 DATA_UNAVAILABLE` (hoặc ops chuyển `RULE_REPO_MODE=file` khẩn cấp), **tuyệt đối không bịa ngày âm giả**. | `S14`, `S15`, `G02` |

### 10.2 Rủi ro & Biện pháp Giảm thiểu

| Rủi ro | Mức độ | Nguyên nhân Tiềm ẩn | Biện pháp Giảm thiểu |
|---|---|---|---|
| **Lệch đồng hồ giữa VPS App và Nginx / CDN Edge quanh `00:00 VN`** | Cao | CDN/Proxy lệch đồng hồ 1–2 giây giữ bản cache `23:59:59 VN` sang `00:00:01 VN` | Áp dụng `SAFETY_MARGIN_SECONDS = 2`, trả `no-store` trong 5s cuối ngày, và dùng `private, no-cache, must-revalidate` cho HTML `/` (ưu tiên SSR nhanh từ Data Cache). |
| **Stale `isToday` trên trang ngày/tháng cố định** | Trung bình | Cache nguyên DTO `DayViewDto` kèm `isToday: true` suốt nhiều ngày | Tách `isToday` ra khỏi Data Cache Tầng 2 (`CalendarService` luôn gắn `isToday` từ `ClockAdapter`) và cap `s-maxage` HTML cho ngày hiện tại/tương lai đến nửa đêm VN. |
| **Hydration Mismatch khi máy người dùng dùng timezone/locale khác** | Cao | Dev lỡ gọi `new Date()` hoặc `.toLocaleDateString()` trong Client Component | Khóa 6 Guardrails (§5.2), ESLint rule + kiểm thử `TC-001` trên Playwright với `timezoneId: "America/Los_Angeles"` và `locale: "en-US"`. |
| **Multi-instance Next.js không nhận hook invalidation cùng lúc** | Trung bình | Hook nội bộ chỉ bắn tới 1 container hoặc bị rớt trong rolling deploy | Nhúng `rulesVersion` vào mọi khóa Data Cache Tầng 2 + `Pointer Probe 30s` ở Tầng 1 để mọi instance tự đồng bộ sau tối đa `30s`. |
| **Thundering Herd lúc `00:00:00 VN` hoặc sau Publish** | Trung bình | Nhiều tab đang mở đồng loạt gọi `/api/v1/calendar/today` hoặc miss Data Cache cùng lúc | Bổ sung jitter nhỏ (`0..2000ms`) trên client midnight timer (tránh hàng loạt client bắn đúng `00:00:01.000`) + `singleflight` khi nạp `RuleSnapshot` từ MySQL. |

### 10.3 Checklist Tự kiểm tra Acceptance Criteria (`TASK/S13` & `PLAN TASK.md`)

- [x] **AC 1 — Có luồng trước/sau nửa đêm, timezone khác, update rule, outage:**
  - Sequence diagrams và luồng xử lý chi tiết cho trước/sau nửa đêm VN (`§2`, `§4.1`, `§6.3`), browser ở timezone khác (`§2.2`, `§4.1`, `TC-001`), cập nhật/rollback rule trên MySQL + invalidation kép (`§7`), và xử lý 4 kịch bản outage/fallback (`§8`).
- [x] **AC 2 — Tránh SSR hydration mismatch và fetch N+1:**
  - Phân tách rõ URL state / local state / server clock / rule snapshot kèm 6 guardrails chống hydration mismatch (`§5`) và cơ chế aggregate `CalendarService` + client session map chống N+1 fetch/tính toán (`§3`, `§4.3`, `§4.4`).
- [x] **Tuân thủ nguyên tắc Design Phase trước `G02`:**
  - Không scaffold source code, không tạo DB/migration thật, không dùng `month = 13`, không bịa dữ liệu âm lịch ngoài các mốc đã trích dẫn nguồn (`1985-01-21`, `2007-02-17`, `2033-12-22`).
