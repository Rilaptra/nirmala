# 🌙 Nirmala Engine

> **Nirmala** (Sanskerta): Tanpa cacat, bersih, suci, murni.
> Sebuah mesin framework fullstack berbasis Bun, Hono, dan React yang menghasilkan _single binary executable_. DX-nya dirancang sedekat mungkin dengan Next.js, namun tetap ringan dan murni.

[![NPM Version](https://img.shields.io/npm/v/@rilaptra/nirmala-engine.svg)](https://www.npmjs.com/package/@rilaptra/nirmala-engine)

## 🚀 Cara Pakai (Untuk Developer Aplikasi)

Tidak perlu install global. Gunakan `bunx` langsung untuk inisialisasi proyek baru:

```bash
# 1. Buat folder proyek baru dan masuk ke dalamnya
mkdir my-app && cd my-app

# 2. Inisialisasi dengan Nirmala (mengcopy template)
bunx @rilaptra/nirmala-engine init

# 3. Install dependency
bun install

# 4. Mulai development server
bunx @rilaptra/nirmala-engine dev
```

## 📦 Build & Compile ke Single Binary

Untuk produksi, Nirmala akan membungkus frontend, backend, dan database Anda menjadi satu file executable murni:

```bash
# Build aset frontend & SSR
bunx @rilaptra/nirmala-engine build

# Compile menjadi binary (.exe / executable)
bunx @rilaptra/nirmala-engine compile
```

## 🛠 Build Engine (Untuk Kontributor Engine)

Jika Anda ingin memodifikasi engine Nirmala itu sendiri, clone repo ini lalu jalankan:

```bash
# Build engine CLI menjadi binary executable
bun run build:engine
```

Binary akan tersedia di `bin/nirmala.exe` (Windows) atau `bin/nirmala` (Linux/Mac).

## 🧩 Fitur Nirmala

- **Zero-Config Vite:** User tidak perlu membuat `vite.config.ts`. Engine menyuntikkan plugin Hono, TanStack Router, React, dan Tailwind secara otomatis di memori.
- **Silent Logs:** Log berisik Vite (optimizer, mkcert) disembunyikan. Konsol hanya menampilkan informasi penting Nirmala.
- **API Routes:** Gunakan `NMRequest` dan `NMResponse` layaknya Next.js API Routes.
- **Plugin System:** Dukungan `nirmala.config.ts` untuk custom Vite plugins dan lifecycle hooks.
- **Drizzle ORM:** Database adapter bawaan terintegrasi dengan `bun:sqlite`.
- **True Single Binary:** Compile seluruh aplikasi (Frontend + Backend + DB) menjadi 1 file `.exe`.

## 📖 Dokumentasi

Baca `DOCS.md` untuk arsitektur lebih lanjut.
