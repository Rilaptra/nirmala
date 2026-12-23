# 🗺 Nirmala Roadmap & Plan

## Fase 1: Pemisahan Engine (DONE)

- [x] Menghapus bisnis logic Posyandu dari repo.
- [x] Membuat template boilerplate (`templates/default`).
- [x] Membuat CLI parser `bin/nirmala.ts`.
- [x] Mengganti NextRequest/Response menjadi NMRequest/Response.

## Fase 2: Arsitektur Vite Programatik (DONE)

- [x] Memindahkan script Vite ke programatik API (`createServer` / `build`).
- [x] Mengatasi module resolution di compiled binary dengan Virtual File Spawn.
- [x] Mengintercept dan memfilter log Vite agar DX menjadi bersih (Silent Mode).

## Fase 3: Penyelesaian Fitur Core (DONE)

- [x] Menyelesaikan `nirmala compile` agar menghasilkan single binary dari proyek user.
- [x] Cross-platform `build-engine.ts` (Windows, Linux, macOS, ARM64).
- [x] Membuat GitHub Actions untuk auto-build binary `nirmala` (Windows, Linux, macOS).
- [x] Publikasi ke NPM (`@rilaptra/nirmala-engine`) sebagai package bundle murni.

## Fase 4: Ekspansi Fitur (DONE)

- [x] Plugin system untuk `nirmala.config.ts` (config loader + lifecycle hooks).
- [x] Dukungan Database ORM bawaan (Drizzle adapter via `nirmala/db`).
- [x] Dukungan SSR Streaming React 19 (`nirmala/ssr`).
- [x] Built-in authentication middleware (`nirmala/auth` dengan `Bun.password`, `Bun.CSRF`, `Bun.CookieMap`, `Bun.redis`).
- [x] Native Bun v1.5 modules (`Bun.SQL`, `nirmala/storage`, `nirmala/cron`, `nirmala/content`) & compile flags (`--aot`, `--trim`, `--bytecode`, `--asset`).
- [x] File-based middleware system (`src/middleware/*.ts`).
- [x] Auto-generated API client dari route types (`nirmala/client`).
- [x] Arsitektur Vite-less Bun Native mode (`--native` / `mode: "bun"`) dengan HTML Imports + `Bun.serve({ routes })` + `bun --hot` + native `--asset=dist/client`.

## Fase 5: Polish & DX (DONE)

- [x] `nirmala upgrade` command untuk update template (`--dry-run`, `--force`, `--template`).
- [x] `nirmala deploy` command (`docker`, `fly`, `vps`).
- [x] Interactive `nirmala init` dengan pilihan template (`default` & Vite-less `native`).
- [x] Telemetry opt-in untuk usage analytics (`nirmala telemetry status|enable|disable`).
- [x] VSCode extension untuk autocomplete route types (`editors/vscode/`).
