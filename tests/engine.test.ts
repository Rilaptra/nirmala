import { afterEach, describe, expect, test } from "bun:test";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Hono } from "hono";
import { generateCompileEntryCode } from "../src/engine/compile";
import {
  findConfigPath,
  generateVitePluginLoaderCode,
  resolveEngineRoot,
} from "../src/engine/config";
import { runDeploy } from "../src/engine/deploy";
import { initProject } from "../src/engine/init";
import {
  getTelemetryStatus,
  recordTelemetryEvent,
  setTelemetryEnabled,
} from "../src/engine/telemetry";
import { runUpgrade } from "../src/engine/upgrade";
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

describe("phase 5: init, upgrade, deploy, telemetry", () => {
  test("initProject supports Vite-less native template", async () => {
    const dir = mkdtempSync(join(tmpdir(), "nirmala-native-init-"));
    tempDirs.push(dir);

    const selected = await initProject(dir, { template: "native" });
    expect(selected).toBe("native");

    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf-8"));
    expect(pkg.dependencies.vite).toBeUndefined();
    expect(pkg.dependencies["bun-plugin-tailwind"]).toBeDefined();
    expect(pkg.scripts.dev).toBe("nirmala dev --native");
    expect(existsSync(join(dir, "nirmala.config.ts"))).toBe(true);
  });

  test("runUpgrade supports dryRun and syncs missing core files", async () => {
    const dir = mkdtempSync(join(tmpdir(), "nirmala-upgrade-"));
    tempDirs.push(dir);

    const preview = await runUpgrade(dir, {
      dryRun: true,
      template: "default",
    });
    expect(preview.added.length).toBeGreaterThan(0);
    expect(existsSync(join(dir, "src/lib/auth/index.ts"))).toBe(false);

    const applied = await runUpgrade(dir, { template: "default" });
    expect(applied.added.length).toBeGreaterThan(0);
    expect(existsSync(join(dir, "src/lib/auth/index.ts"))).toBe(true);
    expect(existsSync(join(dir, "src/lib/classes/client.ts"))).toBe(true);
  });

  test("runDeploy generates docker, fly, and vps configs", async () => {
    const dir = mkdtempSync(join(tmpdir(), "nirmala-deploy-"));
    tempDirs.push(dir);
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({ name: "demo-app" }),
    );

    await runDeploy(dir, "fly");
    expect(existsSync(join(dir, "Dockerfile"))).toBe(true);
    expect(existsSync(join(dir, ".dockerignore"))).toBe(true);
    expect(existsSync(join(dir, "fly.toml"))).toBe(true);
    expect(readFileSync(join(dir, "fly.toml"), "utf-8")).toContain(
      'app = "demo-app"',
    );

    await runDeploy(dir, "vps");
    expect(existsSync(join(dir, "deploy/nirmala.service"))).toBe(true);
    expect(existsSync(join(dir, "deploy/deploy.sh"))).toBe(true);
  });

  test("telemetry is strictly opt-in and records events when enabled", () => {
    const home = mkdtempSync(join(tmpdir(), "nirmala-telemetry-"));
    tempDirs.push(home);
    const prevHome = process.env.NIRMALA_HOME;
    const prevTel = process.env.NIRMALA_TELEMETRY;
    process.env.NIRMALA_HOME = home;
    delete process.env.NIRMALA_TELEMETRY;

    try {
      expect(getTelemetryStatus().enabled).toBe(false);
      recordTelemetryEvent("dev", 120);
      expect(existsSync(join(home, "telemetry-events.jsonl"))).toBe(false);

      setTelemetryEnabled(true);
      expect(getTelemetryStatus().enabled).toBe(true);
      recordTelemetryEvent("build", 240);
      const log = readFileSync(join(home, "telemetry-events.jsonl"), "utf-8");
      expect(log).toContain('"command":"build"');
      expect(log).toContain('"durationMs":240');

      setTelemetryEnabled(false);
      expect(getTelemetryStatus().enabled).toBe(false);
    } finally {
      if (prevHome === undefined) delete process.env.NIRMALA_HOME;
      else process.env.NIRMALA_HOME = prevHome;
      if (prevTel !== undefined) process.env.NIRMALA_TELEMETRY = prevTel;
    }
  });
});
