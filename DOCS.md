# 📖 Nirmala Architecture Docs

## Filosofi

Nirmala memisahkan diri dari framework konvensional dengan tidak membutuhkan `node_modules` saat di-deploy. Seluruh aset frontend di-bundle menjadi satu file executable murni. Nirmala dirancang untuk menyembunyikan kompleksitas Vite dan Hono, memberikan DX (Developer Experience) yang bersih layaknya Next.js.

## Arsitektur Engine (Virtual File Spawn)

Karena binary compiled Bun memiliki keterbatasan dalam melakukan `node_module` resolution dari dalam binary, Nirmala menggunakan pendekatan **Virtual File Spawn**:

1. Saat user menjalankan `nirmala dev`, engine menulis file sementara `.nirmala-dev.mjs` di folder user.
2. Engine kemudian men-spawn proses `bun run .nirmala-dev.mjs` baru di folder tersebut.
3. Proses anak ini memiliki akses penuh ke `node_modules` user dan menjalankan Vite secara programatik.
4. Output stdout/stderr dari Vite di-intercept dan difilter oleh Nirmala untuk menyembunyikan log berisik, sehingga konsol hanya menampilkan log Nirmala yang bersih.
5. Saat dihentikan (Ctrl+C), file sementara akan otomatis dihapus.

## Cara Kerja Lainnya

- **`nirmala init`**: Menyalin template `default` (Vite) atau `native` (Vite-less Bun v1.5+) ke `cwd` user. Mendukung prompt interaktif di TTY dan flag `--template <default|native>`.
- **`nirmala upgrade`**: Menyinkronkan file runtime inti (`src/lib/*` & `src/server.ts`) dari template tanpa menyentuh route aplikasi (`src/app/`). Mendukung `--dry-run`, `--force`, `--template`.
- **`nirmala deploy`**: Menghasilkan konfigurasi deployment (`docker`, `fly`, `vps`) untuk single binary Nirmala.
- **`nirmala telemetry`**: Mengelola telemetri lokal opt-in (`status | enable | disable`, default nonaktif).
- **`nirmala build`**: Build SSR & Client ke folder `dist/`. Mendukung flag `--native` (atau `mode: "bun"` di `nirmala.config.ts`) untuk Vite-less `Bun.build()`.
- **`nirmala compile`**: Menggunakan native **`--asset=dist/client`** pada `bun build --compile` (menggantikan codegen `_embeds.ts` manual). Mendukung flag `--native`, `--aot`, `--trim`, `--bytecode`, dan `--target <name>` (juga bisa diatur via `compile` di `nirmala.config.ts`).

## NPM Package & Bundling

Engine core dipublish ke NPM sebagai `@rilaptra/nirmala-engine`. Saat proses publish (`bun publish`), script `prepublishOnly` otomatis menjalankan `bun build` untuk membundele seluruh kode TypeScript engine menjadi satu file `bin/nirmala.js` yang ringkas. User tidak perlu install global, cukup gunakan `bunx @rilaptra/nirmala-engine <command>`.

## Public API

Engine menyediakan modul-modul berikut yang di-alias secara otomatis saat `dev`/`build`:

### 1. `nirmala/server`

Isi:

- `NMRequest`: Wrapper request Hono dengan type-safe Params, Query, dan Body.
- `NMResponse`: Wrapper response HTTP dengan metode statis `NMResponse.json()`.
- `NMRouteHandler`: Tipe signature untuk handler API.

### 2. `nirmala/db`

Database adapter bawaan untuk `bun:sqlite`, unified `Bun.SQL` (SQLite/PostgreSQL/MySQL), dan Drizzle ORM.

- `createDatabase()` / `getDrizzle()`: SQLite (`bun:sqlite`) & lazy-load Drizzle ORM.
- `createSQL()` / `getSQL()`: Unified `Bun.SQL` driver berdasarkan `DATABASE_URL` (`sqlite://`, `postgres://`, `mysql://`).
- `resetDatabase()`: Reset cache koneksi (termasuk menutup koneksi `Bun.SQL`).

### 3. `nirmala/config`

Plugin system via `nirmala.config.ts`.

- `NirmalaConfig`: Interface konfigurasi utama (termasuk `compile: { aot, trim, bytecode, target }`).
- `NirmalaPlugin`: Interface untuk membuat plugin custom (Vite plugins, Lifecycle hooks).
- Lifecycle hooks: `beforeBuild`, `afterBuild`, `beforeCompile`, `afterCompile`.

### 4. `nirmala/auth`

Primitif autentikasi native Bun tanpa dependency eksternal (`Bun.password`, `Bun.CSRF`, `Bun.CookieMap`, `Bun.redis`).

- `hashPassword()` / `verifyPassword()`: Hashing password Argon2id/bcrypt.
- `generateCsrfToken()` / `verifyCsrfToken()`: Pembuatan & verifikasi token CSRF.
- `createCookieJar()`: Wrapper `Bun.CookieMap`.
- `createRedisSessionStore()`: Session store berbasis `Bun.redis`.
- `createAuthMiddleware()`: Middleware Hono untuk verifikasi cookie/Bearer session dan proteksi CSRF opsional.

### 5. `nirmala/storage`

Object storage adapter berbasis `Bun.s3` (`uploadFile`, `readFile`, `deleteFile`, `fileExists`, `presignUrl`).

### 6. `nirmala/cron`

Scheduler background job berbasis `Bun.cron` (`scheduleJob`).

### 7. `nirmala/content`

Utilitas konten berbasis `Bun.markdown` dan `Bun.Archive` (`renderMarkdown`, `renderMarkdownAnsi`, `createArchive`).

### 8. `nirmala/client`

Type-safe API client berbasis Hono RPC (`createApiClient<AppType>()`) dan REST helper (`createTypedFetcher()`).

### 9. `nirmala/ssr`

React 19 SSR Streaming helper (`renderToStream()`, `createStreamingResponse()`).

### 10. File-Based Middleware (`src/middleware/*.ts`)

Auto-loaded dari `templates/default/src/app/api/index.ts` menggunakan `registerMiddlewares()` dengan dukungan `export const config = { matcher: [...] }`.
