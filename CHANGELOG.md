# Changelog

## [1.0.0] - 2026-12-23

### Added

- 🎉 **Fase 5 selesai — Nirmala Engine v1.0.0:**
  - Interactive `nirmala init` dengan pilihan template `default` (Vite) dan `native` (Vite-less Bun v1.5+, `templates/native/`).
  - `nirmala upgrade` untuk menyinkronkan file runtime inti (`--dry-run`, `--force`, `--template`).
  - `nirmala deploy` untuk generate konfigurasi deployment (`docker`, `fly`, `vps`).
  - `nirmala telemetry` strictly opt-in (`status | enable | disable`).
  - VSCode extension (`editors/vscode/`) untuk autocomplete `nirmala/*`, `/api/*` routes, dan snippets.
- 🧩 **Phase 4 selesai:**
  - File-based middleware system (`src/middleware/*.ts`) via `registerMiddlewares()` di `nirmala/server` dengan contoh `templates/default/src/middleware/logger.ts`.
  - Auto-generated type-safe API client (`nirmala/client`: `createApiClient<AppType>()`, `createTypedFetcher()`).
  - React 19 SSR Streaming (`nirmala/ssr`: `renderToStream()`, `createStreamingResponse()`).
- ⚡ **Arsitektur v1.0 (Vite-less Bun Native):**
  - Menambahkan `src/engine/native-dev.ts` (HTML Imports + `Bun.serve({ routes })` + `bun --hot`) dan `src/engine/native-build.ts` (`Bun.build()` + auto-detect `bun-plugin-tailwind`), diakses via flag `--native` atau `mode: "bun"` di `nirmala.config.ts`.
  - Mengganti `generateEmbeds()` / `dist/_embeds.ts` manual dengan native `--asset=dist/client` pada `bun build --compile` dan `globalThis.__NIRMALA_EMBEDDED_DIR__` di `templates/default/src/server.ts`.

## [0.5.0] - 2026-12-23

### Added

- ⚡ Menambahkan modul native Bun v1.5+:
  - `nirmala/auth`: `Bun.password`, `Bun.CSRF`, `Bun.CookieMap`, `Bun.redis` session store, dan `createAuthMiddleware()` untuk Hono.
  - `nirmala/storage`: wrapper object storage berbasis `Bun.s3`.
  - `nirmala/cron`: scheduler task berbasis `Bun.cron`.
  - `nirmala/content`: utilitas `Bun.markdown` dan `Bun.Archive`.
- 🗄️ Memperluas `nirmala/db` dengan `createSQL()` / `getSQL()` berbasis unified `Bun.SQL` (SQLite/PostgreSQL/MySQL).
- 🔨 Menambahkan flag `--aot`, `--trim`, `--bytecode`, dan `--target` pada `nirmala compile` (serta `compile` di `nirmala.config.ts`).
- 🗜️ Menambahkan kompresi Gzip otomatis (`Bun.gzipSync`) untuk aset teks embedded > 1024 byte di `templates/default/src/server.ts`.
- 🧪 Menambahkan unit test `tests/engine.test.ts` (11 test) dan script `check` / `test` / `verify`, serta step verifikasi di CI.
- 📖 Menambahkan `BUN_RESEARCH.md` dan memperbarui `README.md`, `DOCS.md`, serta `PLAN.md`.

### Fixed

- Flag `--port` pada `nirmala dev` kini dibaca dari `process.env.NIRMALA_DEV_PORT` sebelum `config.devPort`.
- Plugin loader Vite di `dev.ts` dan `build.ts` kini benar-benar memuat plugin dari `nirmala.config.*`.
- Subpath `exports` di `package.json`, `paths` di `templates/default/tsconfig.json`, serta template `src/lib/{db,auth}/index.ts` kini lengkap dan sinkron.
- Memperbaiki `nirmala init` agar tidak gagal `EEXIST` saat menyalin ke folder `cwd` yang sudah ada di Bun v1.5.0.
- `build-engine.ts` kini meneruskan `compile: { target, outfile }` ke `Bun.build()`.
- Trigger CI `.github/workflows/build.yml` kini mencakup branch `master` dan `main`.
- Menghapus file sisa yang tidak terpakai (`src/app/`, `src/assets/`, `src/lib/classes/client.ts`, `src/lib/utils/`).

## [0.4.0] - 2026-08-02

- 🚀 Added GitHub Actions workflow to automate publishing to NPM upon release
- ⚙️ Configured Bun as the package manager within the CI pipeline
- 📦 Updated package.json with repository, homepage, and bugs tracking metadata

## [0.3.0] - 2026-08-02

- 🚀 Migrate package to @rilaptra/nirmala-engine and enable distribution via npm.
- 📦 Update build process to generate a single bundled executable using 'bun build --compile'.
- ⚙️ Introduce Plugin System with lifecycle hooks (beforeBuild/afterBuild/beforeCompile/afterCompile).
- 🗄️ Add native support for Drizzle ORM via nirmala/db adapter.
- 🧹 Refactor CLI to use bunx for project initialization and local development execution.
- 📖 Update documentation for NPM usage and engine contributor workflow.

## [0.2.0] - 2026-08-02

- 🚀 Added GitHub Actions workflow for cross-platform binary builds (Windows, Linux, macOS).
- 📦 Configured automated artifacts release upon tag creation.
- 🛠 Updated .gitignore to exclude build artifacts and generated files.
- ⚙️ Implemented build-engine.ts for cross-target binary compilation.
- 📖 Added architecture documentation (DOCS.md) and project roadmap (PLAN.md).
- ⚡️ Refactored engine build process to support programmatic Vite builds for SSR.
