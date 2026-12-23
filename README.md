# 🌙 Nirmala Engine

> **Nirmala** (Sanskerta): Tanpa cacat, bersih, suci, murni.
> Framework fullstack berbasis **Bun + Hono + React 19 + TanStack Router + Tailwind CSS v4** yang menghasilkan **single binary executable** tanpa `node_modules` saat deploy. DX dirancang sedekat mungkin dengan Next.js, namun ringan, cepat, dan murni.

[![NPM Version](https://img.shields.io/npm/v/@rilaptra/nirmala-engine.svg)](https://www.npmjs.com/package/@rilaptra/nirmala-engine)

> **Kebutuhan Runtime:** `Bun >= 1.3.0` (direkomendasikan **`Bun v1.5.0+`** untuk dukungan penuh `Bun.SQL`, `Bun.cron`, `Bun.markdown`, `Bun.Archive`, mode Vite-less `--native`, dan compile flags `--aot`/`--trim`).

---

## ⚡ Quickstart (5 Menit)

Tidak perlu install global. Cukup gunakan `bunx`:

```bash
# 1. Buat folder proyek baru
mkdir my-app && cd my-app

# 2. Inisialisasi (interaktif: pilih template default atau native)
bunx @rilaptra/nirmala-engine init

# Atau langsung pilih template:
bunx @rilaptra/nirmala-engine init --template default  # Vite + HTTPS + HMR
bunx @rilaptra/nirmala-engine init --template native   # Vite-less Bun v1.5+ (HTML Imports + bun --hot)

# 3. Install dependency
bun install

# 4. Jalankan dev server
bunx @rilaptra/nirmala-engine dev
# (Untuk mode native: bunx @rilaptra/nirmala-engine dev --native)
```

Setelah berjalan:

- Buka frontend di `https://localhost:5173` (mode `default`) atau `http://localhost:5173` (mode `native`).
- Coba API bawaan di `/api/ping` → `{"message":"Pong dari Nirmala!"}`.

---

## 📂 Struktur Proyek

```text
my-app/
├── index.html                  # Entry HTML aplikasi React
├── nirmala.config.ts           # Konfigurasi opsional (mode, port, plugin, compile)
├── package.json
├── tsconfig.json
└── src/
    ├── index.css               # Tailwind CSS v4 (@import "tailwindcss";)
    ├── main.tsx                # Bootstrap React + TanStack Router
    ├── server.ts               # Entry server produksi (Bun.serve + static/gzip)
    ├── app/                    # File-based pages & API routes
    │   ├── __root.tsx          # Root Layout (seperti app/layout.tsx di Next.js)
    │   ├── index.tsx           # Halaman "/" (seperti app/page.tsx di Next.js)
    │   └── api/
    │       ├── index.ts        # Auto-loader middleware & API routes
    │       └── ping/
    │           └── route.ts    # Endpoint GET /api/ping
    ├── middleware/             # File-based middleware (auto-loaded, alfabetis)
    │   └── logger.ts           # Contoh middleware logging API
    └── lib/                    # Runtime helper lokal (di-alias ke nirmala/*)
        ├── auth/index.ts
        ├── classes/
        │   ├── client.ts
        │   └── server.ts
        ├── db/index.ts
        └── ssr/index.ts
```

---

## 🧭 Peta Konsep: Next.js vs Nirmala

| Konsep                  | Next.js                               | Nirmala Engine                                                            |
| :---------------------- | :------------------------------------ | :------------------------------------------------------------------------ |
| Root Layout             | `src/app/layout.tsx`                  | `src/app/__root.tsx` (TanStack Router `<Outlet />`)                       |
| Halaman Utama (`/`)     | `src/app/page.tsx`                    | `src/app/index.tsx`                                                       |
| Halaman Dinamis         | `src/app/users/[id]/page.tsx`         | `src/app/users.$id.tsx`                                                   |
| API Route               | `src/app/api/users/route.ts`          | `src/app/api/users/route.ts` (`NMRequest` / `NMResponse`)                 |
| API Dinamis & Catch-all | `[id]/route.ts`, `[...slug]/route.ts` | `[id]/route.ts`, `[...slug]/route.ts`                                     |
| Middleware              | `src/middleware.ts`                   | `src/middleware/*.ts` (`config.matcher`, diurutkan alfabetis)             |
| Data Fetching / RPC     | `fetch` / tRPC / Server Actions       | `nirmala/client` (`createApiClient`, `createTypedFetcher`)                |
| Database                | Prisma / Drizzle eksternal            | `nirmala/db` (`bun:sqlite`, **`Bun.SQL`**, Drizzle ORM)                   |
| Auth & CSRF             | NextAuth / Lucia                      | `nirmala/auth` (`Bun.password`, `Bun.CSRF`, `Bun.CookieMap`, `Bun.redis`) |
| Output Deploy           | `.next/` + Node.js runtime            | **1 file binary executable** (`build/<app>.exe`) tanpa `node_modules`     |

---

## 🛠 Daftar Perintah CLI

| Perintah            | Flag Utama                                                     | Fungsi                                                                          |
| :------------------ | :------------------------------------------------------------- | :------------------------------------------------------------------------------ |
| `nirmala init`      | `--template default\|native`                                   | Buat proyek baru (interaktif di TTY).                                           |
| `nirmala dev`       | `--native`, `--port <n>`                                       | Jalankan development server dengan HMR.                                         |
| `nirmala build`     | `--native`                                                     | Build frontend (`dist/client`) & server (`dist/server`).                        |
| `nirmala compile`   | `--native`, `--aot`, `--trim`, `--bytecode`, `--target <name>` | Compile menjadi single binary executable di `build/`.                           |
| `nirmala upgrade`   | `--dry-run`, `--force`, `--template <name>`                    | Sinkronkan file core (`src/lib/*`, `src/server.ts`) tanpa menyentuh `src/app/`. |
| `nirmala deploy`    | `docker \| fly \| vps`, `--force`                              | Generate `Dockerfile`, `fly.toml`, atau systemd unit + script VPS.              |
| `nirmala telemetry` | `status \| enable \| disable`                                  | Kelola telemetri lokal opt-in (default nonaktif).                               |
| `nirmala version`   | `-v`, `--version`                                              | Tampilkan versi Nirmala Engine.                                                 |

> Alias singkat binary: `nm` (contoh: `nm dev --native`).

---

## 🧩 Modul Bawaan (`nirmala/*`)

Klik tiap modul untuk langsung melihat tutorial & contoh kode lengkap di [DOCS.md](./DOCS.md):

- [`nirmala/server`](./DOCS.md#3-api-routes-srcappapiroutets) — `NMRequest`, `NMResponse`, `NMRouteHandler`, `registerMiddlewares`.
- [`nirmala/client`](./DOCS.md#5-type-safe-api-client-nirmalaclient) — `createApiClient<AppType>()`, `createTypedFetcher()`, `ApiClientError`.
- [`nirmala/db`](./DOCS.md#6-database-nirmaladb) — `createDatabase()` (`bun:sqlite`), `createSQL()` / `getSQL()` (`Bun.SQL`), `getDrizzle()`.
- [`nirmala/auth`](./DOCS.md#7-autentikasi--keamanan-nirmalaauth) — `hashPassword`, `verifyPassword`, `generateCsrfToken`, `verifyCsrfToken`, `createCookieJar`, `createRedisSessionStore`, `createAuthMiddleware`.
- [`nirmala/ssr`](./DOCS.md#8-react-19-ssr-streaming-nirmalassr) — `renderToStream()`, `createStreamingResponse()`.
- [`nirmala/storage`](./DOCS.md#9-storage-cron--content) — Object storage `Bun.s3` (`uploadFile`, `readFile`, `deleteFile`, `fileExists`, `presignUrl`).
- [`nirmala/cron`](./DOCS.md#9-storage-cron--content) — Scheduled tasks `Bun.cron` (`scheduleJob`).
- [`nirmala/content`](./DOCS.md#9-storage-cron--content) — `Bun.markdown` & `Bun.Archive` (`renderMarkdown`, `renderMarkdownAnsi`, `createArchive`).
- [`nirmala/config`](./DOCS.md#10-konfigurasi--plugin-system-nirmalaconfigts) — `NirmalaConfig`, `NirmalaPlugin`, lifecycle hooks.

---

## 👨‍💻 Untuk Kontributor Engine

```bash
# Verifikasi format (bun fmt), typecheck (bun check), dan unit test (bun test)
bun run verify

# Rebuild bundle CLI (bin/nirmala.js)
bun run prepublishOnly

# Compile binary engine CLI untuk platform saat ini / cross-target
bun run build:engine
bun run build:engine -- --target=bun-linux-x64
```

Ekstensi VSCode tersedia di [`editors/vscode/`](./editors/vscode/README.md) (autocomplete `nirmala/*`, discovery route `/api/*`, dan snippets `nm-route`, `nm-middleware`, `nm-config`).

---

## 📖 Dokumentasi Lengkap

- **[DOCS.md](./DOCS.md)** — Tutorial lengkap ala Next.js & referensi API dari nol sampai deploy.
- **[PLAN.md](./PLAN.md)** — Roadmap Fase 1–5 (semua selesai di `v1.0.0`).
- **[BUN_RESEARCH.md](./BUN_RESEARCH.md)** — Riset fitur Bun v1.2–v1.5.0 dan status adopsinya.
- **[CHANGELOG.md](./CHANGELOG.md)** — Riwayat rilis.
