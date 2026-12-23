import { afterEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Hono } from "hono";
import { generateCompileEntryCode } from "../src/engine/compile";
import {
  findConfigPath,
  generateVitePluginLoaderCode,
  resolveEngineRoot,
} from "../src/engine/config";
import {
  createCookieJar,
  generateCsrfToken,
  hashPassword,
  verifyCsrfToken,
  verifyPassword,
} from "../src/lib/auth";
import { createApiClient, createTypedFetcher } from "../src/lib/classes/client";
import { NMResponse, registerMiddlewares } from "../src/lib/classes/server";
import { createArchive, renderMarkdown } from "../src/lib/content";
import { createDatabase, createSQL, resetDatabase } from "../src/lib/db";
import { createStreamingResponse, renderToStream } from "../src/lib/ssr";

const tempDirs: string[] = [];

afterEach(async () => {
  await resetDatabase();
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("engine config helpers", () => {
  test("resolveEngineRoot locates package.json", () => {
    const root = resolveEngineRoot(join(import.meta.dir, "../src/engine"));
    expect(root.endsWith("nirmala")).toBe(true);
  });

  test("findConfigPath returns null when missing and path when present", () => {
    const dir = mkdtempSync(join(tmpdir(), "nirmala-cfg-"));
    tempDirs.push(dir);

    expect(findConfigPath(dir)).toBeNull();
    expect(generateVitePluginLoaderCode(dir)).toBe(
      "const _userVitePlugins = [];",
    );

    const cfgPath = join(dir, "nirmala.config.ts");
    writeFileSync(cfgPath, "export default { devPort: 4000 };");

    expect(findConfigPath(dir)).toBe(cfgPath);
    const loader = generateVitePluginLoaderCode(dir);
    expect(loader).toContain("_userVitePlugins");
    expect(loader).toContain("nirmala.config.ts");
  });
});

describe("NMResponse", () => {
  test("NMResponse.json creates response with defaults", () => {
    const res = NMResponse.json({ ok: true });
    expect(res.data).toEqual({ ok: true });
    expect(res.status).toBe(200);
  });

  test("NMResponse.json preserves custom status and headers", () => {
    const res = NMResponse.json(
      { error: "not found" },
      { status: 404, headers: { "x-test": "1" } },
    );
    expect(res.status).toBe(404);
    expect(res.headers).toEqual({ "x-test": "1" });
  });
});

describe("nirmala/db", () => {
  test("createDatabase supports in-memory SQLite CRUD", () => {
    const db = createDatabase(":memory:");
    db.run("CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT)");
    db.run("INSERT INTO users (name) VALUES (?)", ["Nirmala"]);

    const row = db.get<{ id: number; name: string }>(
      "SELECT id, name FROM users WHERE name = ?",
      ["Nirmala"],
    );
    expect(row?.name).toBe("Nirmala");

    const rows = db.all<{ name: string }>("SELECT name FROM users");
    expect(rows).toHaveLength(1);
  });

  test("createSQL supports unified Bun.SQL sqlite://:memory:", async () => {
    const sql = createSQL("sqlite://:memory:");
    const rows = await sql`SELECT 1 + 1 AS sum`;
    expect(rows[0]?.sum).toBe(2);
    await sql.close();
  });
});

describe("nirmala/auth", () => {
  test("hashPassword and verifyPassword work via Bun.password", async () => {
    const hash = await hashPassword("rahasia-123");
    expect(await verifyPassword("rahasia-123", hash)).toBe(true);
    expect(await verifyPassword("salah", hash)).toBe(false);
  });

  test("generateCsrfToken and verifyCsrfToken work via Bun.CSRF", () => {
    const token = generateCsrfToken("my-secret");
    expect(verifyCsrfToken(token, "my-secret")).toBe(true);
    expect(verifyCsrfToken(token, "wrong-secret")).toBe(false);
  });

  test("createCookieJar parses cookie header via Bun.CookieMap", () => {
    const jar = createCookieJar("nirmala_session=abc123; theme=dark");
    expect(jar.get("nirmala_session")).toBe("abc123");
    expect(jar.get("theme")).toBe("dark");
  });
});

describe("nirmala/content", () => {
  test("renderMarkdown converts markdown to HTML via Bun.markdown", () => {
    const html = renderMarkdown("# Halo Nirmala");
    expect(html).toContain("<h1>Halo Nirmala</h1>");
  });

  test("createArchive builds archive via Bun.Archive", async () => {
    const archive = createArchive({ "hello.txt": "world" });
    const bytes = await archive.bytes();
    expect(bytes.byteLength).toBeGreaterThan(0);
  });
});

describe("phase 4: middleware, client, ssr", () => {
  test("registerMiddlewares mounts handlers in sorted order with matchers", async () => {
    const app = new Hono();
    const calls: string[] = [];

    registerMiddlewares(app, {
      "../../middleware/b-second.ts": {
        config: { matcher: ["/api/*"] },
        default: async (_c, next) => {
          calls.push("b");
          await next();
        },
      },
      "../../middleware/a-first.ts": {
        config: { matcher: ["/api/*"] },
        default: async (_c, next) => {
          calls.push("a");
          await next();
        },
      },
    });
    app.get("/api/test", (c) => c.json({ ok: true }));

    const res = await app.request("/api/test");
    expect(res.status).toBe(200);
    expect(calls).toEqual(["a", "b"]);
  });

  test("createApiClient and createTypedFetcher are callable helpers", () => {
    const client = createApiClient("http://localhost:3000");
    expect(client).toBeDefined();

    const fetcher = createTypedFetcher("http://localhost:3000");
    expect(typeof fetcher.get).toBe("function");
    expect(typeof fetcher.post).toBe("function");
    expect(typeof fetcher.put).toBe("function");
    expect(typeof fetcher.patch).toBe("function");
    expect(typeof fetcher.delete).toBe("function");
  });

  test("nirmala/ssr exports streaming helpers", () => {
    expect(typeof renderToStream).toBe("function");
    expect(typeof createStreamingResponse).toBe("function");
  });
});

describe("v1.0: native compile entry", () => {
  test("generateCompileEntryCode sets __NIRMALA_EMBEDDED_DIR__ without _embeds.ts", () => {
    const code = generateCompileEntryCode();
    expect(code).toContain("__NIRMALA_EMBEDDED_DIR__");
    expect(code).toContain('join(import.meta.dir, "dist/client")');
    expect(code).not.toContain("_embeds.ts");
  });
});
