# 🌙 Nirmala Engine

> **Nirmala** (Sanskerta): Tanpa cacat, bersih, suci, murni.
> Sebuah mesin framework fullstack berbasis Bun, Hono, dan React yang menghasilkan _single binary executable_. DX-nya dirancang sedekat mungkin dengan Next.js, namun tetap ringan dan murni.

[![NPM Version](https://img.shields.io/npm/v/@rilaptra/nirmala-engine.svg)](https://www.npmjs.com/package/@rilaptra/nirmala-engine)

> **Kebutuhan runtime:** `Bun >= 1.3.0` (direkomendasikan **`Bun v1.5.0+`** untuk dukungan penuh `Bun.SQL`, `Bun.cron`, `Bun.markdown`, `Bun.Archive`, dan `--aot`/`--trim`).

## 🚀 Cara Pakai (Untuk Developer Aplikasi)

Tidak perlu install global. Gunakan `bunx` langsung untuk inisialisasi proyek baru:

```bash
# 1. Buat folder proyek baru dan masuk ke dalamnya
mkdir my-app && cd my-app

# 2. Inisialisasi dengan Nirmala (interaktif: pilih template default atau native)
bunx @rilaptra/nirmala-engine init
# atau langsung pilih template Vite-less Bun v1.5+:
bunx @rilaptra/nirmala-engine init --template native

# 3. Install dependency
bun install

# 4. Mulai development server (opsional: --native --port 3000)
bunx @rilaptra/nirmala-engine dev
```

## 📦 Build & Compile ke Single Binary

Untuk produksi, Nirmala akan membungkus frontend, backend, dan database Anda menjadi satu file executable murni:

```bash
# Build aset frontend & SSR
bunx @rilaptra/nirmala-engine build

# Compile menjadi binary (.exe / executable)
bunx @rilaptra/nirmala-engine compile

# Opsi optimasi & cross-compile (Bun v1.5+)
bunx @rilaptra/nirmala-engine compile --native --aot --trim --bytecode --target bun-linux-x64

# Perintah tambahan Fase 5 (Polish & DX)
bunx @rilaptra/nirmala-engine upgrade --dry-run
bunx @rilaptra/nirmala-engine deploy fly        # docker | fly | vps
bunx @rilaptra/nirmala-engine telemetry status # status | enable | disable
```

Opsi kompilasi juga bisa dikonfigurasi di `nirmala.config.ts`:

```ts
export default {
  compile: {
    aot: true,
    trim: true,
    bytecode: true,
    target: "bun-linux-x64",
  },
};
```

## 🛠 Build Engine (Untuk Kontributor Engine)

Jika Anda ingin memodifikasi engine Nirmala itu sendiri, clone repo ini lalu jalankan:

```bash
# Verifikasi typecheck & unit test
bun run verify

# Build engine CLI menjadi binary executable
bun run build:engine
```

Binary akan tersedia di `bin/nirmala.exe` (Windows) atau `bin/nirmala` (Linux/Mac).

## 🧩 Fitur Nirmala

- **Zero-Config Vite:** User tidak perlu membuat `vite.config.ts`. Engine menyuntikkan plugin Hono, TanStack Router, React, dan Tailwind secara otomatis di memori.
- **Silent Logs:** Log berisik Vite (optimizer, mkcert) disembunyikan. Konsol hanya menampilkan informasi penting Nirmala.
- **API Routes (`nirmala/server`):** Gunakan `NMRequest` dan `NMResponse` layaknya Next.js API Routes.
- **Plugin System (`nirmala/config`):** Dukungan `nirmala.config.ts` untuk custom Vite plugins, Hono middleware, dan lifecycle hooks.
- **Unified Database (`nirmala/db`):** Mendukung `bun:sqlite`, unified **`Bun.SQL`** (SQLite/PostgreSQL/MySQL), dan Drizzle ORM.
- **Built-in Auth (`nirmala/auth`):** Primitif autentikasi native Bun (`Bun.password`, `Bun.CSRF`, `Bun.CookieMap`, `Bun.redis` session store) + Hono auth middleware.
- **Native Bun Modules:** Zero-dependency wrapper untuk **`nirmala/storage`** (`Bun.s3`), **`nirmala/cron`** (`Bun.cron`), dan **`nirmala/content`** (`Bun.markdown` & `Bun.Archive`).
- **Optimized Single Binary:** Embedded assets dengan kompresi Gzip otomatis (`Bun.gzipSync`), plus flag `--aot`, `--trim`, `--bytecode`, dan cross-compile `--target`.

## 📖 Dokumentasi

- [DOCS.md](./DOCS.md) — Arsitektur engine & referensi Public API lengkap.
- [PLAN.md](./PLAN.md) — Roadmap & progres pengembangan.
- [BUN_RESEARCH.md](./BUN_RESEARCH.md) — Riset fitur Bun v1.2–v1.5.0 dan status adopsinya.
