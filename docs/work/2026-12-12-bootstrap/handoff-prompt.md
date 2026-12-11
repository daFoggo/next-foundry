# Handoff prompt (paste into a new session in D:\Dev_Projects\next-foundry)

Bạn đang làm việc trong `D:\Dev_Projects\next-foundry`: một base Next.js monorepo sạch, public, tiếng Anh, duy trì lâu dài. Đọc theo thứ tự trước khi làm gì: `docs/work/2026-12-12-bootstrap/decisions.md`, `shadcn-site-reference.md`, rồi `D:\Dev_Projects\project-wattprint\wattprint-nextjs\docs\work\2026-12-12-base-extraction\audit.md` (audit độc lập repo cũ, có danh sách keep/clean/delete).

## Mục tiêu

Tách từ repo `wattprint-nextjs` (battle-tested, KHÔNG sửa repo đó) thành base mới:

1. Giữ tiêu chuẩn codebase (docs `adding-a-feature`, `data-fetching`, `project-structure`, DAL + `"use cache"`, `apiFetch` throw, `ActionResult`, lint ranh giới feature, i18n, proxy).
2. Auth: JWT/OIDC generic (như FastAPI hay dùng) + mọi phương thức Keycloak hỗ trợ; registry provider chọn theo `AUTH_PROVIDER`; UI auth trung tính, không dính WattPrint.
3. UI lib kiểu shadcn: registry copy-paste riêng, thẩm mỹ shadcn mặc định sạch và trung tính, component từ nhiều nguồn (Hairline, animate-ui, React Bits) chỉ được nhận sau khi viết lại theo chuẩn shadcn trên primitive và logic chung.
4. Docs site bằng Fumadocs (headless như site shadcn): chuẩn codebase, UI pattern, laws of UX, có demo trực quan kiểu shadcn.
5. Phạm vi base: `apps/web`, `packages/auth`, `apps/keycloak-theme`, `apps/dashboard` (chỉ khung route phân quyền, không UI domain), docs.

## Trạng thái hiện tại (commit local, chưa push)

- Scaffold: `shadcn init --preset b2 --base base --template next --monorepo --rtl --pointer`, style `base-nova` (Base UI), icon lucide.
- pnpm 12.29 (luôn dùng pnpm, tự nâng version khi cần), Next 16.5.1, React 19.3.1, Tailwind 4.3.5. `pnpm-workspace.yaml` có `allowBuilds`.
- Font Geist + Geist Mono (400). `packages/ui/src/styles/globals.css` đã thêm token `surface/code*/selection*`, breakpoint 3xl/4xl, rule nền (`::selection`, optimizeLegibility, active opacity), utility `container/border-grid/no-scrollbar/border-ghost`.
- `.vscode/` cấu hình Tailwind v4 at-rules. Skill `shadcn` đã cài.
- `pnpm exec turbo run lint typecheck build` đang xanh. Chỉ có `apps/web` và `packages/{ui,eslint-config,typescript-config}`; `ui` mới có `button`.

## Quyết định đã chốt

- Tên: `next-foundry`. Distribution UI: shadcn registry riêng. Primitive: Base UI.
- Skills trong base: bỏ impeccable (+ 5 agent), hairline-ui; giữ find-skills, vn-law-check; `design-system` skill viết lại sau, chưa làm bây giờ. Ưu tiên hiện tại là làm sạch base.
- Roadmap (không làm ngay): chuẩn bị đổi sang UI SDK (chỉ import primitive trong `packages/ui`, dùng `render` không `asChild`, wrapper mỏng cho Select/Slider/Accordion/ToggleGroup/Calendar, test hành vi), áp `typeset.css` khi dựng docs.

## Việc cần làm tiếp (đề xuất thứ tự)

1. Sdlc: tạo `.claude/sdlc.json` cho repo mới (lane L cho việc tách), viết `AGENTS.md`/`CLAUDE.md` gộp nguyên tắc làm việc (opencode/Codex cũng đọc được).
2. Nạp phần "Keep" từ audit: `packages/eslint-config`, lib `dal/http/errors/action-result/env/url`, `proxy.ts`, i18n, `app/[locale]` shell, hooks, test, docs chuẩn. Dọn mọi domain WattPrint, thay "WattPrint" bằng `config/site.ts`.
3. `packages/auth`: generic OIDC + registry; sửa các lỗi audit (401 trong `/api` trả JSON, không lộ API address, timeout Keycloak, cookie pkce, `isExpectedError`); Keycloak theme trung tính.
4. Một feature mẫu nhỏ (`invoices`) để docs và lint rule có code áp dụng. Dockerfile standalone non-root, CI có `permissions:` + pin hash + prettier + e2e smoke.
5. Fumadocs headless + `ComponentPreview`; viết cookbook (chuẩn code, UI pattern, laws of UX).

## Luật làm việc

- Tự quyết, không dừng giữa chừng, nhưng hỏi trước khi push, deploy, xoá dữ liệu không khôi phục, hoặc gửi nội dung ra dịch vụ ngoài.
- Commit local sau mỗi giai đoạn (conventional commits, không dòng attribution). Không push.
- Báo cáo ngắn, kiểm chứng thật (lint/typecheck/build/chạy app), không báo xong khi chưa kiểm. Ghi quyết định vào `docs/work/<date>-<slug>/`.
- Hook của repo Expo có thể chặn `pnpm add`; nếu bị chặn ở đây, sửa `package.json` rồi `pnpm install`.
- Không đưa `.env`, token, dữ liệu cá nhân ra ngoài.
