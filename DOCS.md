# 📖 Nirmala Architecture Docs

## Filosofi
Nirmala memisahkan diri dari framework konvensional dengan tidak membutuhkan `node_modules` saat di-deploy. Seluruh aset frontend di-bundle menjadi satu file executable murni. Nirmala dirancang untuk menyembunyikan kompleksitas Vite dan Hono, memberikan DX (Developer Experience) yang bersih layaknya Next.js.

## Arsitektur Engine (Virtual File Spawn)
Karena binary compiled Bun memiliki keterbatasan dalam melakukan `node_module` resolution dari dalam binary, Nirmala menggunakan pendekatan **Virtual File Spawn**:
1. Saat user menjalankan `nirmala dev`, binary `nirmala.exe` akan menulis file sementara `.nirmala-dev.mjs` di folder user.
2. Binary kemudian men-spawn proses `bun run .nirmala-dev.mjs` baru di folder tersebut.
3. Proses anak ini memiliki akses penuh ke `node_modules` user dan menjalankan Vite secara programatik.
4. Output stdout/stderr dari Vite di-intercept dan difilter oleh Nirmala untuk menyembunyikan log berisik (seperti `vite-plugin-mkcert` atau `optimizer`), sehingga konsol hanya menampilkan log Nirmala yang bersih.
5. Saat dihentikan (Ctrl+C), file sementara akan otomatis dihapus.

## Cara Kerja Lainnya
- **`nirmala init`**: Engine menyalin folder `templates/default` ke `cwd` user.
- **`nirmala build`**: Sama seperti `dev`, men-spawn proses Vite untuk build SSR & Client ke folder `dist/`.
- **`nirmala compile`**: Meng-embed hasil build ke dalam string/raw bytes, lalu menjalankan `bun build --compile` untuk membungkus aplikasi user menjadi single binary.

## Public API
Engine menyediakan modul `nirmala/server` yang di-alias secara otomatis saat `dev`/`build` ke `src/lib/classes/server.ts`.
Isinya:
- `NMRequest`: Wrapper request Hono dengan type-safe Params, Query, dan Body.
- `NMResponse`: Wrapper response HTTP dengan metode statis `NMResponse.json()`.
- `NMRouteHandler`: Tipe signature untuk handler API.