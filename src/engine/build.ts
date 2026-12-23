import { existsSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  generateVitePluginLoaderCode,
  loadConfig,
  resolveEngineRoot,
  runHook,
} from "./config";

export async function runBuild(userCwd: string) {
  console.log("📦 Nirmala sedang mem-build aplikasi Anda...");

  if (!existsSync(join(userCwd, "node_modules", "vite"))) {
    throw new Error(
      "Dependencies belum terinstall. Jalankan 'bun install' terlebih dahulu.",
    );
  }

  // ─── Load config & run beforeBuild hooks ───────────────────────────
  const config = await loadConfig(userCwd);
  await runHook(config, "beforeBuild", userCwd);

  // ─── Build alias map ───────────────────────────────────────────────
  const engineRoot = resolveEngineRoot(__dirname);
  const resolveLib = (relPath: string) =>
    existsSync(join(userCwd, relPath))
      ? join(userCwd, relPath)
      : join(engineRoot, relPath);

  const serverAlias = resolveLib("src/lib/classes/server.ts");
  const clientAlias = resolveLib("src/lib/classes/client.ts");
  const dbAlias = resolveLib("src/lib/db/index.ts");
  const authAlias = resolveLib("src/lib/auth/index.ts");
  const storageAlias = resolveLib("src/lib/storage/index.ts");
  const cronAlias = resolveLib("src/lib/cron/index.ts");
  const contentAlias = resolveLib("src/lib/content/index.ts");
  const ssrAlias = resolveLib("src/lib/ssr/index.ts");
  const configAlias = join(engineRoot, "src/engine/config.ts");

  const userAlias = config.alias ?? {};
  const aliasEntries = Object.entries(userAlias)
    .map(([k, v]) => `"${k}": "${v.replace(/\\/g, "\\\\")}"`)
    .join(",\n      ");

  const tempFile = join(userCwd, ".nirmala-build.mjs");
  const esc = (p: string) => p.replace(/\\/g, "\\\\");
  const pluginLoadCode = generateVitePluginLoaderCode(userCwd);

  const script = `
import { build } from "vite";
import { tanstackRouter } from "@tanstack/router-vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";

${pluginLoadCode}

const aliasConfig = {
  "@": "${esc(join(userCwd, "src"))}",
  "nirmala/server": "${esc(serverAlias)}",
  "nirmala/client": "${esc(clientAlias)}",
  "nirmala/db": "${esc(dbAlias)}",
  "nirmala/auth": "${esc(authAlias)}",
  "nirmala/storage": "${esc(storageAlias)}",
  "nirmala/cron": "${esc(cronAlias)}",
  "nirmala/content": "${esc(contentAlias)}",
  "nirmala/ssr": "${esc(ssrAlias)}",
  "nirmala/config": "${esc(configAlias)}",
  ${aliasEntries}
};

// ── Build Frontend ──
await build({
  root: "${esc(userCwd)}",
  build: { outDir: "${esc(join(userCwd, "dist/client"))}", emptyOutDir: true },
  plugins: [
    tanstackRouter({
      routesDirectory: "${esc(join(userCwd, "src/app"))}",
      generatedRouteTree: "${esc(join(userCwd, "src/routeTree.gen.ts"))}",
    }),
    tailwindcss(),
    react(),
    ..._userVitePlugins,
  ],
  resolve: { alias: aliasConfig },
});

// ── Build Server (SSR) ──
await build({
  root: "${esc(userCwd)}",
  build: {
    ssr: "${esc(join(userCwd, "src/server.ts"))}",
    outDir: "${esc(join(userCwd, "dist/server"))}",
    emptyOutDir: true,
  },
  plugins: [
    tanstackRouter({
      routesDirectory: "${esc(join(userCwd, "src/app"))}",
      generatedRouteTree: "${esc(join(userCwd, "src/routeTree.gen.ts"))}",
      routeFileIgnorePattern: "(index|types|route)\\\\.ts$",
    }),
    tailwindcss(),
    react(),
    ..._userVitePlugins,
  ],
  resolve: { alias: aliasConfig },
  ssr: { external: ["bun:sqlite", "bun"] },
});

console.log("✅ Build frontend & SSR selesai!");
`;

  writeFileSync(tempFile, script);

  const proc = Bun.spawn(["bun", "run", tempFile], {
    cwd: userCwd,
    stdio: ["inherit", "inherit", "inherit"],
  });

  const cleanup = () => {
    try {
      if (existsSync(tempFile)) unlinkSync(tempFile);
    } catch {}
  };
  process.on("exit", cleanup);

  const exitCode = await proc.exited;
  cleanup();

  if (exitCode !== 0) {
    throw new Error(`Build gagal dengan exit code ${exitCode}.`);
  }

  // ─── Run afterBuild hooks ──────────────────────────────────────────
  await runHook(config, "afterBuild", userCwd);
}
