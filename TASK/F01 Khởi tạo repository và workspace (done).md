# F01 — Khởi tạo repository và workspace

## 1. Thông tin chung
- **Phase:** F — Foundation / Project Setup (4 task)
- **Mục tiêu Phase:** Khởi tạo project, tooling, test, CI và source manifest.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** G02

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Thiết lập **Docker-first Development** (không cần cài Node.js, MySQL hay pnpm trực tiếp trên máy host — chỉ cần Docker & Docker Compose). Tạo `Dockerfile`, `docker-compose.yml` (container `app`: Next.js + Node.js + TS + pnpm + Prisma ở port `3000`; container `mysql`: MySQL port nội bộ `3306` + Docker Volume bền vững) và `Makefile` (`make up`, `make down`, `make migrate`, `make test`, `make build`). Khởi tạo pnpm workspace (`apps/web/`, `packages/calendar-engine/`), TypeScript strict, aliases, `.gitignore`, `.env.example`.
- **Đầu ra (Deliverables):** `Dockerfile; docker-compose.yml; Makefile; package.json; pnpm-workspace.yaml; pnpm-lock.yaml; apps/web/; packages/calendar-engine/; .env.example; README.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Chỉ cần chạy `make up` hoặc `docker compose up -d` là khởi động được `app` (port `3000`) và `mysql` (port nội bộ `3306` + volume) mà không cần cài Node.js/MySQL/pnpm trên máy host.
- [x] Toàn bộ thao tác dev, migration, build và test đều chạy được bên trong container; repo sạch.
- [x] versions/commands documented.
- [x] không commit secret (chỉ có `.env.example`).

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-18`): Chủ dự án đã duyệt kế hoạch `F01` (Node 22 LTS, pnpm 10, MySQL 8.4 LTS, Next.js 16 + React 19, TypeScript 5 strict, Prisma 7, Tailwind CSS 4, Zod, lucide-react). Đang triển khai qua Developer Agent và kiểm thử thực tế trong container Docker.*
- *Bàn giao kiểm định (`IN_REVIEW`, `2026-12-18`): Developer Agent (`a82cf9e5`) khởi tạo đầy đủ `26` file nền tảng + sinh `pnpm-lock.yaml` trong container Docker. Bằng chứng chạy thực tế trong container:*
  - `COMPOSE_BAKE=false docker compose up -d --build`: `calender-vn-mysql-1` (`mysql:8.4.13`, nội bộ `3306/tcp` không expose host, `@@global.time_zone=+00:00`, `utf8mb4_0900_ai_ci`) **`healthy`**, `calender-vn-app-1` (`0.0.0.0:3000->3000/tcp`) **`healthy`**.
  - `docker compose exec -T app pnpm install`: tạo `pnpm-lock.yaml` (`191` packages, `next 16.5.3`, `react 19.3.1`, `typescript 5.9.3`, `prisma 7.10.1`, `tailwindcss 4.3.5`, `zod 3.25.76`, `lucide-react 0.511.0`, `pnpm 10.11.0`).
  - `GET http://127.0.0.1:3000/healthz`: `{"status":"ok","service":"lich-viet-web","appEnv":"local"}`; `GET /`: SSR HTML render `@lich-viet/calendar-engine` (`0.1.0-f01`, `Asia/Ho_Chi_Minh`).
  - `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm migrate`, `NODE_ENV=production pnpm build` (`Next.js 16.5.3 Turbopack`, `3/3` static pages): tất cả exit `0`.
  - `.env` nằm trong `.gitignore`, `0` secret trong repo. Chuyển Reviewer Agent kiểm định độc lập.
- *Sửa lỗi Review Vòng 1 (`IN_REVIEW` Vòng 2/3, `2026-12-18`):* Đã khắc phục triệt để `Major-01` & `Major-02` từ Reviewer (`80aa907c`):
  - `Dockerfile`: thêm `ENV pnpm_config_store_dir="/pnpm/store"` ở stage `base`.
  - `docker-compose.yml`: gắn named volume `pnpm_store:/pnpm/store` cho service `app`.
  - `.dockerignore` & `.gitignore`: bổ sung `.pnpm-store`, `**/.pnpm-store`, `apps/web/AGENTS.md`, `apps/web/next-env.d.ts`, `apps/web/cache/`.
  - Dọn sạch `/workspace/.pnpm-store`, `/workspace/apps/web/AGENTS.md`, `/workspace/apps/web/cache` từ container `app`, chạy lại `COMPOSE_BAKE=false docker compose up -d --build` (exit `0`, cả `app` & `mysql` `(healthy)`), `/healthz` trả `200 OK`, `pnpm typecheck` & `NODE_ENV=production pnpm build` exit `0`, xác nhận không còn `.pnpm-store` trên host và `git status -s -uall apps/ packages/` sạch hoàn toàn. Gửi Reviewer kiểm định Vòng 2/3.
- *Nghiệm thu Reviewer Agent (`DONE`, `2026-12-18`):* Sau Vòng 2/3 gỡ nốt `apps/web/AGENTS.md` và `apps/web/next-env.d.ts` khỏi Git index (`git rm --cached`), **Reviewer Agent (`80aa907c`) kiểm định độc lập Vòng 3/3 `APPROVED`** (`4/4` AC pass, `0` Blocker/Major, `git ls-files` sạch, `.pnpm-store` chuyển sang volume `pnpm_store:/pnpm/store`, live `http://127.0.0.1:3000/healthz` `200 OK`, `mysql:8.4.13` nội bộ `+00:00`/`utf8mb4_0900_ai_ci`, `README.md` khớp 100% `pnpm-lock.yaml`). Coordinator chuyển `F01` → `DONE`, tự động mở khóa **`F02`**.
