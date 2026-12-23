# 📖 Nirmala Engine — Panduan & Tutorial Lengkap

Panduan ini dirancang agar kamu bisa membangun aplikasi fullstack di **Nirmala Engine v1.0.0** semudah menggunakan Next.js, namun dengan kecepatan runtime Bun dan output **single binary executable**.

## Daftar Isi

1. [Arsitektur & Mode (`vite` vs `bun` Native)](#1-arsitektur--mode-vite-vs-bun-native)
2. [Halaman & Routing Frontend (`src/app/`)](#2-halaman--routing-frontend-srcapp)
3. [API Routes (`src/app/api/**/route.ts`)](#3-api-routes-srcappapiroutets)
4. [File-Based Middleware (`src/middleware/*.ts`)](#4-file-based-middleware-srcmiddlewarets)
5. [Type-Safe API Client (`nirmala/client`)](#5-type-safe-api-client-nirmalaclient)
6. [Database (`nirmala/db`)](#6-database-nirmaladb)
7. [Autentikasi & Keamanan (`nirmala/auth`)](#7-autentikasi--keamanan-nirmalaauth)
8. [React 19 SSR Streaming (`nirmala/ssr`)](#8-react-19-ssr-streaming-nirmalassr)
9. [Storage, Cron, & Content](#9-storage-cron--content)
10. [Konfigurasi & Plugin System (`nirmala.config.ts`)](#10-konfigurasi--plugin-system-nirmalaconfigts)
11. [Production Build, Compile Binary, Upgrade & Deploy](#11-production-build-compile-binary-upgrade--deploy)
12. [Troubleshooting & Environment Variables](#12-troubleshooting--environment-variables)

---

## 1. Arsitektur & Mode (`vite` vs `bun` Native)

Nirmala mendukung dua mode development & build yang bisa dipilih saat `nirmala init`, lewat flag `--native`, atau di `nirmala.config.ts`:

| Mode                 | Template  | Cara Kerja                                                                                                                                                                                               | Cocok Untuk                                                                 |
| :------------------- | :-------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------- |
| **`vite` (default)** | `default` | Menulis skrip sementara (`.nirmala-dev.mjs` / `.nirmala-build.mjs`) untuk menjalankan Vite + Hono Dev Server + TanStack Router Plugin + Tailwind + mkcert HTTPS.                                         | Proyek yang butuh ekosistem plugin Vite atau HTTPS lokal otomatis.          |
| **`bun` (native)**   | `native`  | **Tanpa Vite!** Memakai HTML Imports + `Bun.serve({ routes })` + `bun --hot` + native `import.meta.glob`, dan otomatis menjalankan `@tanstack/router-generator` & `bun-plugin-tailwind` bila terinstall. | Proyek baru di Bun v1.5+ yang ingin build super cepat & dependency minimal. |

Saat dijalankan dengan `nirmala compile`, Nirmala **tidak lagi membuat file `_embeds.ts` manual**. Seluruh aset `dist/client` di-embed langsung menggunakan flag native **`--asset=dist/client`** pada `bun build --compile`, lalu disajikan oleh `src/server.ts` melalui `globalThis.__NIRMALA_EMBEDDED_DIR__` + `Bun.file()` + kompresi `Bun.gzipSync` otomatis untuk aset teks > 1024 byte.

---

## 2. Halaman & Routing Frontend (`src/app/`)

Routing UI menggunakan **TanStack Router** berbasis file di dalam folder `src/app/`. File `route.ts` diabaikan oleh router UI agar tidak bentrok dengan API routes.

### 2.1 Root Layout (`src/app/__root.tsx`)

Setara dengan `app/layout.tsx` di Next.js:

```tsx
import { createRootRoute, Link, Outlet } from "@tanstack/react-router";

export const Route = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <nav className="flex gap-4 border-b bg-white px-6 py-3">
        <Link to="/" className="font-semibold">
          Beranda
        </Link>
        <Link to="/about">Tentang</Link>
      </nav>
      <main className="mx-auto max-w-4xl p-6">
        <Outlet />
      </main>
    </div>
  );
}
```

### 2.2 Halaman Statis (`src/app/about.tsx` → `/about`)

```tsx
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/about")({
  component: AboutPage,
});

function AboutPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold">Tentang Aplikasi</h1>
      <p className="mt-2 text-slate-600">Dibangun dengan Nirmala Engine.</p>
    </div>
  );
}
```

### 2.3 Halaman Dinamis (`src/app/users.$id.tsx` → `/users/:id`)

```tsx
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/users/$id")({
  component: UserDetailPage,
});

function UserDetailPage() {
  const { id } = Route.useParams();
  return <h1 className="text-xl font-bold">Profil User #{id}</h1>;
}
```

> File `src/routeTree.gen.ts` dibuat otomatis saat menjalankan `nirmala dev`, `nirmala build`, atau `nirmala compile` (baik mode Vite maupun `--native`).

---

## 3. API Routes (`src/app/api/**/route.ts`)

Seluruh file `route.ts` di bawah `src/app/api/` otomatis didaftarkan oleh `src/app/api/index.ts` menggunakan `import.meta.glob("./**/route.ts", { eager: true })`.

- Mendukung method: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`.
- Mendukung param dinamis: `[id]/route.ts` → `/api/.../:id`.
- Mendukung catch-all: `[...slug]/route.ts` → `/api/.../*`.

### 3.1 Contoh CRUD Dasar (`src/app/api/users/route.ts`)

```ts
import { type NMRequest, NMResponse } from "nirmala/server";

type CreateUserBody = { name: string; email: string };
type UserQuery = { search?: string };

export const GET = async (req: NMRequest<Record<string, never>, UserQuery>) => {
  const { search } = req.query;
  return NMResponse.json({
    users: [{ id: 1, name: "Nirmala", email: "hi@nirmala.dev" }],
    filter: search ?? null,
  });
};

export const POST = async (
  req: NMRequest<Record<string, never>, Record<string, never>, CreateUserBody>,
) => {
  const body = await req.json();
  return NMResponse.json({ created: true, user: body }, { status: 201 });
};
```

### 3.2 Dynamic Route (`src/app/api/users/[id]/route.ts`)

```ts
import { type NMRequest, NMResponse } from "nirmala/server";

export const GET = async (req: NMRequest<{ id: string }>) => {
  const { id } = req.params;
  return NMResponse.json({ id, name: `User ${id}` });
};

export const DELETE = async (req: NMRequest<{ id: string }>) => {
  const { id } = req.params;
  return NMResponse.json({ deleted: true, id });
};
```

> Kamu juga boleh mengembalikan objek `Response` standar Web API langsung dari handler bila butuh streaming atau binary response.

---

## 4. File-Based Middleware (`src/middleware/*.ts`)

Semua file `*.ts` di `src/middleware/` otomatis dimuat secara **alfabetis** sebelum route API dijalankan melalui `registerMiddlewares()`. Beri awalan angka (mis. `01-logger.ts`, `02-cors.ts`) untuk mengatur urutan eksekusi.

```ts
// src/middleware/01-logger.ts
import type { MiddlewareHandler } from "hono";
import type { NMMiddlewareConfig } from "nirmala/server";

export const config: NMMiddlewareConfig = {
  matcher: ["/api/*"], // Default bila tidak diisi: ["/api/*"]
};

const loggerMiddleware: MiddlewareHandler = async (c, next) => {
  const start = performance.now();
  await next();
  const duration = (performance.now() - start).toFixed(1);
  console.log(
    `[API] ${c.req.method} ${c.req.path} -> ${c.res.status} (${duration}ms)`,
  );
};

export default loggerMiddleware;
```

---

## 5. Type-Safe API Client (`nirmala/client`)

### 5.1 Menggunakan `createTypedFetcher()` (REST)

```ts
import { createTypedFetcher } from "nirmala/client";

const api = createTypedFetcher(); // default relative path ke origin yang sama

type PingResponse = { message: string };
const data = await api.get<PingResponse>("/api/ping");
console.log(data.message); // "Pong dari Nirmala!"

// POST dengan JSON body & error handling otomatis (melempar ApiClientError saat non-2xx)
await api.post("/api/users", { name: "Budi", email: "budi@example.com" });
```

### 5.2 Menggunakan Hono RPC `createApiClient<AppType>()`

```ts
import type { AppType } from "@/app/api";
import { createApiClient } from "nirmala/client";

const client = createApiClient<AppType>("http://localhost:3000");
```

### 5.3 Integrasi dengan TanStack Query

```tsx
import { useQuery } from "@tanstack/react-query";
import { createTypedFetcher } from "nirmala/client";

const api = createTypedFetcher();

export function PingStatus() {
  const { data, isLoading } = useQuery({
    queryKey: ["ping"],
    queryFn: () => api.get<{ message: string }>("/api/ping"),
  });

  if (isLoading) return <p>Memuat...</p>;
  return <p>{data?.message}</p>;
}
```

---

## 6. Database (`nirmala/db`)

Nirmala mendukung tiga opsi database dari satu modul:

### 6.1 SQLite Bawaan (`bun:sqlite`)

```ts
import { createDatabase } from "nirmala/db";

const db = createDatabase("data/app.db");
db.run(
  "CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL)",
);
db.run("INSERT INTO users (name) VALUES (?)", ["Nirmala"]);

const users = db.all<{ id: number; name: string }>("SELECT * FROM users");
const first = db.get<{ id: number; name: string }>(
  "SELECT * FROM users WHERE id = ?",
  [1],
);
```

### 6.2 Unified `Bun.SQL` (SQLite / PostgreSQL / MySQL)

Cukup ganti environment variable `DATABASE_URL` tanpa menginstall driver eksternal:

```bash
DATABASE_URL="sqlite://data/app.db"
# atau:
DATABASE_URL="postgres://user:pass@localhost:5432/mydb"
# atau:
DATABASE_URL="mysql://user:pass@localhost:3306/mydb"
```

```ts
import { createSQL, getSQL } from "nirmala/db";

const sql = createSQL(); // membaca process.env.DATABASE_URL
const rows = await sql`SELECT id, name FROM users WHERE id = ${1}`;

// Di file lain:
const sameSql = getSQL();
```

### 6.3 Drizzle ORM (Lazy-Loaded)

```ts
import { getDrizzle } from "nirmala/db";
import * as schema from "./schema";

const db = await getDrizzle(schema);
```

Gunakan script bawaan template: `bun run db:generate` dan `bun run db:migrate`.

---

## 7. Autentikasi & Keamanan (`nirmala/auth`)

Semua primitif memakai API native Bun (tanpa `bcrypt`, `ioredis`, atau cookie parser eksternal).

### 7.1 Hash & Verifikasi Password (`Bun.password`)

```ts
import { hashPassword, verifyPassword } from "nirmala/auth";

const hash = await hashPassword("password-rahasia"); // default: argon2id
const ok = await verifyPassword("password-rahasia", hash); // true
```

### 7.2 CSRF & Cookie (`Bun.CSRF` & `Bun.CookieMap`)

```ts
import {
  createCookieJar,
  generateCsrfToken,
  verifyCsrfToken,
} from "nirmala/auth";

const csrfToken = generateCsrfToken(process.env.CSRF_SECRET);
const isValid = verifyCsrfToken(csrfToken, process.env.CSRF_SECRET);

const cookies = createCookieJar(req.ctx.req.header("cookie"));
const sessionId = cookies.get("nirmala_session");
```

### 7.3 Session Store Redis (`Bun.redis`)

```ts
import { createRedisSessionStore } from "nirmala/auth";

const sessions = createRedisSessionStore("app:sess:");
await sessions.set("token-123", { userId: 1, role: "admin" }, 3600);
const sess = await sessions.get<{ userId: number; role: string }>("token-123");
await sessions.del("token-123");
```

### 7.4 Auth Middleware Hono (`createAuthMiddleware`)

```ts
// src/middleware/02-auth.ts
import { createAuthMiddleware, createRedisSessionStore } from "nirmala/auth";
import type { NMMiddlewareConfig } from "nirmala/server";

const sessions = createRedisSessionStore();

export const config: NMMiddlewareConfig = {
  matcher: ["/api/private/*"],
};

export default createAuthMiddleware({
  cookieName: "nirmala_session",
  csrf: true, // cek header x-csrf-token pada POST/PUT/PATCH/DELETE
  csrfSecret: process.env.CSRF_SECRET,
  verifySession: (token) => sessions.get<{ userId: number }>(token),
});
```

---

## 8. React 19 SSR Streaming (`nirmala/ssr`)

```tsx
import { createStreamingResponse } from "nirmala/ssr";
import { App } from "./App";

export const GET = async () => {
  return createStreamingResponse(<App />, {
    bootstrapModules: ["/main.js"],
    status: 200,
  });
};
```

---

## 9. Storage, Cron, & Content

### Object Storage (`nirmala/storage` — `Bun.s3`)

```ts
import {
  deleteFile,
  fileExists,
  presignUrl,
  readFile,
  uploadFile,
} from "nirmala/storage";

await uploadFile("avatars/user-1.png", bytes, { type: "image/png" });
if (await fileExists("avatars/user-1.png")) {
  const url = presignUrl("avatars/user-1.png", { expiresIn: 3600 });
  const file = readFile("avatars/user-1.png");
  console.log(url, file.size);
}
await deleteFile("avatars/user-1.png");
```

### Scheduled Jobs (`nirmala/cron` — `Bun.cron`)

```ts
import { scheduleJob } from "nirmala/cron";

const job = scheduleJob("0 0 * * *", async () => {
  console.log("Menjalankan cleanup harian...");
});

// Hentikan bila perlu:
job.stop();
```

### Markdown & Archive (`nirmala/content` — `Bun.markdown` & `Bun.Archive`)

```ts
import {
  createArchive,
  renderMarkdown,
  renderMarkdownAnsi,
} from "nirmala/content";

const html = renderMarkdown("# Halo Nirmala");
const ansi = renderMarkdownAnsi("**Terminal** output");

const zip = createArchive({
  "README.txt": "Export dari Nirmala",
});
const blob = await zip.blob();
```

---

## 10. Konfigurasi & Plugin System (`nirmala.config.ts`)

```ts
import type { NirmalaConfig } from "nirmala/config";

export default {
  // "vite" (default) atau "bun" (Vite-less native Bun v1.5+)
  mode: "bun",

  // Port dev & production
  devPort: 5173,
  port: 3000,

  // HTTPS di dev server mode vite (default: true)
  https: true,

  // Alias tambahan (mode vite)
  alias: {
    // "@components": "./src/components",
  },

  // Opsi default untuk `nirmala compile`
  compile: {
    native: true,
    aot: false, // eksperimental (Bun v1.5+)
    trim: true, // buang API Bun/Node yang tidak terpakai
    bytecode: true, // cold start lebih cepat
    target: undefined, // contoh: "bun-linux-x64"
  },

  // Plugin & lifecycle hooks
  plugins: [
    {
      name: "my-plugin",
      beforeBuild: (cwd) => console.log("Build dimulai di", cwd),
      afterBuild: () => console.log("Build selesai!"),
      beforeCompile: () => console.log("Compile dimulai..."),
      afterCompile: () => console.log("Binary siap!"),
      // vitePlugins: () => [myVitePlugin()],
      // honoMiddleware: (app) => { ... },
    },
  ],
} satisfies NirmalaConfig;
```

---

## 11. Production Build, Compile Binary, Upgrade & Deploy

```bash
# Build frontend & server ke dist/
bunx @rilaptra/nirmala-engine build --native

# Compile menjadi 1 file executable di build/<nama-app>[.exe]
bunx @rilaptra/nirmala-engine compile --native --trim --bytecode

# Cross-compile untuk server Linux
bunx @rilaptra/nirmala-engine compile --native --target bun-linux-x64

# Sinkronkan file core (src/lib/* & src/server.ts) dari template terbaru
bunx @rilaptra/nirmala-engine upgrade --dry-run
bunx @rilaptra/nirmala-engine upgrade

# Generate konfigurasi deployment
bunx @rilaptra/nirmala-engine deploy docker   # Dockerfile + .dockerignore
bunx @rilaptra/nirmala-engine deploy fly      # + fly.toml
bunx @rilaptra/nirmala-engine deploy vps      # deploy/nirmala.service + deploy/deploy.sh

# Telemetri lokal opt-in (default nonaktif)
bunx @rilaptra/nirmala-engine telemetry status
bunx @rilaptra/nirmala-engine telemetry enable
bunx @rilaptra/nirmala-engine telemetry disable
```

> Binary produksi sudah melayani aset embedded melalui `--asset=dist/client` dan otomatis mengompresi aset teks > 1024 byte dengan `Bun.gzipSync` ketika browser mengirim `Accept-Encoding: gzip`.

---

## 12. Troubleshooting & Environment Variables

| Env Variable        | Default                | Fungsi                                                           |
| :------------------ | :--------------------- | :--------------------------------------------------------------- |
| `PORT`              | `3000`                 | Port server produksi / binary hasil compile.                     |
| `DATABASE_URL`      | `sqlite://data/app.db` | Connection string untuk `Bun.SQL` / `createDatabase()`.          |
| `NIRMALA_DEV_PORT`  | `5173`                 | Override port dev server (juga bisa via `--port <n>`).           |
| `NIRMALA_DEBUG`     | —                      | Set ke `1` untuk menampilkan stack trace lengkap saat error CLI. |
| `NIRMALA_TELEMETRY` | —                      | Set ke `1` untuk mengaktifkan pencatatan event telemetri lokal.  |
| `NIRMALA_HOME`      | `~/.nirmala`           | Lokasi folder konfigurasi & event telemetri lokal.               |

### Tips Umum

- **`Dependencies belum terinstall`**: Jalankan `bun install` terlebih dahulu di folder proyek.
- **Error `routeTree.gen` tidak ditemukan**: Pastikan `@tanstack/router-generator` (mode `native`) atau `@tanstack/router-vite-plugin` (mode `vite`) terinstall, lalu jalankan ulang `nirmala dev` / `nirmala build`.
- **Debug error CLI**: Jalankan `NIRMALA_DEBUG=1 bunx @rilaptra/nirmala-engine <command>` (PowerShell: `$env:NIRMALA_DEBUG="1"; ...`).
