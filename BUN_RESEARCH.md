# 🔬 Riset Fitur Bun (s.d. v1.5.0) untuk Nirmala Engine

> Lingkungan saat ini: **Bun v1.5.0** (diperiksa pada Desember 2026).
> Dokumen ini merangkum fitur-fitur baru Bun dari **v1.2 hingga v1.5.0** dan memetakan mana saja yang dapat **menggantikan, menyederhanakan, atau memperkuat** arsitektur Nirmala Engine (`@rilaptra/nirmala-engine`).

---

## Ringkasan Cepat

| Fitur Bun                                                                                               | Versi     | Menggantikan / Dimanfaatkan Untuk                                                                                        | Dampak                                                                                  | Status                                        |
| :------------------------------------------------------------------------------------------------------ | :-------- | :----------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------- | :-------------------------------------------- |
| **HTML Imports + `Bun.serve({ routes })` + `bun --hot` + `bun-plugin-tailwind`**                        | v1.2–v1.5 | Vite, `@hono/vite-dev-server`, `@tailwindcss/vite`, dan _Virtual File Spawn_ (`.nirmala-dev.mjs` / `.nirmala-build.mjs`) | **Tinggi** — arsitektur jauh lebih sederhana, tanpa dependency Vite                     | ✅ Diterapkan (`--native` / `mode: "bun"`)    |
| **Native `import.meta.glob`**                                                                           | v1.5      | Glob loader milik Vite di `templates/default/src/app/api/index.ts`                                                       | **Tinggi** — file-based API routing tetap jalan tanpa Vite                              | ✅ Diterapkan (API & middleware glob)         |
| **`Bun.build({ compile: { assets, target, outfile } })` + `--trim` + `--bytecode` + AOT `bun compile`** | v1.3–v1.5 | `generateEmbeds()` manual di `src/engine/compile.ts` + mempercepat cold start & ukuran binary                            | **Tinggi** — binary lebih kecil, cold start ~3.5x lebih cepat, CPU/RAM ~40% lebih hemat | ✅ Diterapkan (`--asset=dist/client` + flags) |
| **`Bun.SQL` (Unified SQLite/PostgreSQL/MySQL)**                                                         | v1.3–v1.5 | `bun:sqlite` yang ter-lock di `nirmala/db`                                                                               | **Tinggi** — multi-database zero-dependency, CPU per query hingga 48% lebih hemat       | ✅ Diterapkan (`createSQL` / `getSQL`)        |
| **`Bun.CookieMap`, `Bun.CSRF`, `Bun.password`, `Bun.redis`**                                            | v1.2–v1.3 | Pondasi Fase 4: built-in auth middleware (session/JWT) tanpa library eksternal                                           | **Sedang** — langsung menutup roadmap auth                                              | ✅ Diterapkan (`nirmala/auth`)                |
| **`Bun.serve()` Native HTTP/2 + Gzip (5x) / Brotli (30x) + Idle CPU -71%..91%**                         | v1.5      | Peningkatan gratis untuk `templates/default/src/server.ts`                                                               | **Sedang** — performa & efisiensi server produksi naik signifikan                       | ✅ `Bun.gzipSync` diterapkan / 🔜 HTTP/2      |
| **`bun check`, `bun lint`, `bun fmt`, & `bun build --dts`**                                             | v1.5      | Typecheck/lint/format eksternal (Biome/tsc) & auto-generate `.d.ts` untuk `exports`                                      | **Sedang** — DX lebih cepat, paket NPM punya deklarasi tipe otomatis                    | ✅ `bun check` & `bun fmt` / 🔜 `--dts`       |
| **Vitest Compatibility di `bun test` + `Bun.WebView`**                                                  | v1.4–v1.5 | Testing engine CLI & E2E testing template tanpa Playwright/Puppeteer                                                     | **Sedang** — ekosistem test terintegrasi                                                | ✅ `bun test` di CI / 🔜 `Bun.WebView`        |
| **`Bun.cron()`**                                                                                        | v1.4      | Built-in background job / scheduled tasks (`nirmala/cron`)                                                               | **Opsional** — nilai tambah framework                                                   | ✅ Diterapkan (`nirmala/cron`)                |
| **`Bun.s3`**                                                                                            | v1.2–v1.3 | Built-in object storage adapter (`nirmala/storage`) untuk S3/R2/MinIO                                                    | **Opsional** — nilai tambah framework                                                   | ✅ Diterapkan (`nirmala/storage`)             |
| **`Bun.Image` & `Bun.markdown`**                                                                        | v1.4      | Image optimization & rendering Markdown/MDX tanpa `sharp` atau `marked`                                                  | **Opsional** — nilai tambah framework                                                   | ✅ `Bun.markdown` diterapkan / 🔜 `Bun.Image` |
| **`Bun.Archive`**                                                                                       | v1.5      | Bundling/ekstraksi `.zip` native untuk remote template `nirmala init` atau `nirmala deploy`                              | **Opsional** — mendukung Fase 5 roadmap                                                 | ✅ Diterapkan (`createArchive`)               |

---

## 1. Prioritas Tinggi (Bisa Menggantikan Arsitektur Saat Ini)

### 1.1 HTML Imports + `Bun.serve({ routes })` + `bun --hot` + `bun-plugin-tailwind` (v1.2–v1.5)

- **Kondisi sekarang:** Nirmala memakai _Virtual File Spawn_ (menulis `.nirmala-dev.mjs` dan `.nirmala-build.mjs` sementara) untuk menjalankan Vite, `@hono/vite-dev-server`, `@tailwindcss/vite`, `@vitejs/plugin-react`, dan `vite-plugin-mkcert`.
- **Kemampuan baru di Bun:**
  - `import homepage from "./index.html"` langsung di dalam `Bun.serve({ routes: { "/": homepage, "/api/ping": { GET: ... } } })`.
  - Bun otomatis mem-parsing `<script>` & `<link>`, mem-bundle TS/TSX/CSS, melakukan hashing aset, dan menyajikan HMR saat dijalankan dengan `bun --hot`.
  - Dukungan Tailwind CSS v4 lewat plugin resmi `bun-plugin-tailwind`.
- **Potensi untuk Nirmala:**
  - Memangkas sebagian besar kompleksitas & dependency template (`vite`, `@hono/vite-dev-server`, `@tailwindcss/vite`, `@vitejs/plugin-react`).
  - Menghilangkan kebutuhan _Virtual File Spawn_ dan log filtering yang rapuh.
  - Catatan: jika masih mengandalkan `@tanstack/router-vite-plugin` untuk file-based routing UI, Vite masih perlu dipertahankan sementara sampai diganti router codegen sendiri atau TanStack Router CLI.

### 1.2 Native `import.meta.glob` (v1.5)

- **Kondisi sekarang:** `templates/default/src/app/api/index.ts` memakai `import.meta.glob("./**/route.ts", { eager: true })`, yang sebelumnya hanya tersedia saat berjalan melalui Vite.
- **Kemampuan baru di Bun:** Bun v1.5 mendukung `import.meta.glob` secara native di runtime, dev server, dan `bun build`.
- **Potensi untuk Nirmala:** API file-based routing (`src/app/api/**/route.ts`) kini dapat dijalankan langsung oleh Bun tanpa bergantung pada Vite.

### 1.3 `Bun.build({ compile })` + `--trim` + `--bytecode` & AOT `bun compile` (v1.3–v1.5)

- **Kondisi sekarang:** `src/engine/compile.ts` menjalankan `generateEmbeds()` secara manual untuk menulis `dist/_embeds.ts` dan menyuntikkan `globalThis.__EMBEDDED_ASSETS__`, lalu memanggil `bun build --compile` via shell `$`.
- **Kemampuan baru di Bun:**
  - `CompileBuildOptions` di `Bun.build({ compile: { target, outfile, assets, execArgv } })` mendukung **embedding folder/file aset langsung** ke dalam binary (tanpa perlu codegen `_embeds.ts` manual).
  - Flag `--trim` membuang API internal Bun/Node yang tidak terpakai agar ukuran binary jauh lebih kecil.
  - Flag `--bytecode` mengkompilasi JS ke bytecode untuk cold start lebih cepat.
  - **`bun compile` (AOT Native Compilation, v1.5):** mengkompilasi TS/JS beserta npm dependencies ke native machine code (tidak hanya membungkus runtime JIT), diklaim mempercepat cold start server hingga **~3.5x** dan menghemat CPU/RAM hingga **~40%**.
- **Potensi untuk Nirmala:**
  - `src/engine/compile.ts` bisa diganti dari shell call + codegen manual menjadi pemanggilan `Bun.build({ compile: { ... } })` yang bersih dan type-safe.
  - Opsi eksperimental `--aot` bisa ditawarkan pada `nirmala compile` untuk produksi.

### 1.4 `Bun.SQL` — Unified Database Client (v1.3–v1.5)

- **Kondisi sekarang:** `src/lib/db/index.ts` (`nirmala/db`) terkunci pada `bun:sqlite`.
- **Kemampuan baru di Bun:** `Bun.SQL` (`Bun.sql`) adalah client SQL terpadu tanpa dependency eksternal yang otomatis mendeteksi driver dari connection string (**PostgreSQL, MySQL, dan SQLite**). Di v1.5 penggunaan CPU per query turun hingga **48%**.
- **Potensi untuk Nirmala:**
  - Memperluas `nirmala/db` agar user bisa memakai SQLite secara lokal di dev dan berpindah ke PostgreSQL/MySQL di produksi cukup dengan mengganti `DATABASE_URL`.
  - Adapter `getDrizzle()` tetap bisa dipertahankan untuk user yang memakai Drizzle ORM.

---

## 2. Prioritas Menengah (Mendukung Roadmap Fase 4 & 5)

### 2.1 Built-in Auth Primitives: `Bun.CookieMap`, `Bun.CSRF`, `Bun.password`, & `Bun.redis` (v1.2–v1.3)

- Langsung mendukung item Fase 4 di `PLAN.md`: **Built-in authentication middleware (session/JWT)**.
- Tanpa menambah dependency berat (`bcrypt`, `ioredis`, cookie parser), Nirmala dapat menyediakan modul `nirmala/auth`:
  - `Bun.password.hash()` / `verify()` (Argon2id/bcrypt native).
  - `Bun.CookieMap` untuk session cookie type-safe.
  - `Bun.CSRF` untuk proteksi CSRF otomatis pada route mutasi.
  - `Bun.redis` untuk session store/rate limiter di produksi.

### 2.2 Upgrade Performa `Bun.serve()` & HTTP/2 (v1.5)

- `Bun.serve()` di v1.5 mendukung **HTTP/2** native.
- Server idle memakai **71%–91% lebih sedikit CPU**.
- Kompresi **Gzip 5x lebih cepat** dan **Brotli hingga 30x lebih cepat** — cocok untuk menyajikan aset frontend yang di-embed dari binary produksi.

### 2.3 Native Tooling: `bun check`, `bun lint`, `bun fmt`, & `bun build --dts` (v1.5)

- `bun check` sudah terbukti berjalan cepat di repo ini (`✓ No type errors in 9 files [82ms]`).
- `bun lint` (kompatibel konfigurasi ESLint) dan `bun fmt` (kompatibel Prettier) bisa menggantikan tooling eksternal bila diinginkan.
- `bun build --dts` dapat otomatis menghasilkan file deklarasi tipe `.d.ts` saat mem-publish `@rilaptra/nirmala-engine` ke NPM.

### 2.4 Vitest Compatibility & `Bun.WebView` (v1.4–v1.5)

- `bun test` kompatibel langsung dengan test file gaya Vitest (`bun test --parallel`).
- `Bun.WebView` menyediakan API headless browser bawaan (WebKit/Chrome) untuk smoke test / E2E test template Nirmala tanpa Playwright/Puppeteer.

---

## 3. Prioritas Opsional (Nilai Tambah Ekosistem Framework)

- **`Bun.cron()` (v1.4):** Scheduler bawaan runtime untuk fitur masa depan `nirmala/cron` (background jobs langsung di dalam single binary).
- **`Bun.s3` (v1.2–v1.3):** Client object storage bawaan (kompatibel AWS S3, Cloudflare R2, MinIO) untuk `nirmala/storage`.
- **`Bun.Image` & `Bun.markdown` (v1.4):** Pemrosesan gambar native (tanpa `sharp`) dan rendering Markdown cepat (berguna untuk fitur docs/blog atau SSG).
- **`Bun.Archive` (v1.5):** Membuat/mengekstrak arsip `.zip` secara native — cocok untuk fitur Fase 5 seperti `nirmala init --template <url>` atau packaging `nirmala deploy`.

---

## Rekomendasi Urutan Migrasi (Nirmala v0.5 → v1.0)

1. **v0.5 (Cepat & minim risiko):**
   - Sederhanakan `src/engine/compile.ts` dengan `Bun.build({ compile: { target, outfile, assets } })` + opsi `--trim` / `--bytecode` (dan uji flag eksperimental `--aot` / `bun compile`).
   - Tambahkan `bun check` ke CI (`.github/workflows/build.yml`).
   - Manfaatkan `bun build --dts` saat publish NPM.
2. **v0.6 (Roadmap Fase 4):**
   - Perluas `nirmala/db` agar mendukung `Bun.SQL` (SQLite/PostgreSQL/MySQL).
   - Tambahkan `nirmala/auth` memakai `Bun.password`, `Bun.CookieMap`, `Bun.CSRF`, dan opsional `Bun.redis`.
   - Aktifkan dukungan HTTP/2 opsional pada `templates/default/src/server.ts`.
3. **v1.0 (Evaluasi arsitektur):**
   - Eksperimen mode **Vite-less** menggunakan HTML Imports + `Bun.serve({ routes })` + `bun-plugin-tailwind` + native `import.meta.glob` sebagai pengganti default _Virtual File Spawn_.
