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

## Fase 3: Penyelesaian Fitur Core
- [ ] Menyelesaikan `nirmala compile` agar menghasilkan single binary dari proyek user.
- [ ] Membuat GitHub Actions untuk auto-build binary `nirmala` (Windows, Linux, macOS).
- [ ] Publikasi ke NPM (`npm i -g nirmala`) sebagai wrapper binary.

## Fase 4: Ekspansi Fitur
- [ ] Dukungan Database ORM bawaan (Drizzle adapter).
- [ ] Plugin system untuk `nirmala.config.ts`.
- [ ] Dukungan SSR Streaming React 19.