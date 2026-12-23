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

- **`nirmala init`**: Engine menyalin folder `templates/default` ke `cwd` user.
- **`nirmala build`**: Sama seperti `dev`, men-spawn proses Vite untuk build SSR & Client ke folder `dist/`.
- **`nirmala compile`**: Meng-embed hasil build ke dalam string/raw bytes, lalu menjalankan `bun build --compile` untuk membungkus aplikasi user menjadi single binary.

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

Database adapter bawaan untuk `bun:sqlite` dan Drizzle ORM.

- `createDatabase()`: Menginisialisasi SQLite database.
- `getDrizzle()`: Lazy-load Drizzle ORM jika user menginstall `drizzle-orm`.

### 3. `nirmala/config`

Plugin system via `nirmala.config.ts`.

- `NirmalaConfig`: Interface konfigurasi utama.
- `NirmalaPlugin`: Interface untuk membuat plugin custom (Vite plugins, Lifecycle hooks).
- Lifecycle hooks: `beforeBuild`, `afterBuild`, `beforeCompile`, `afterCompile`.
