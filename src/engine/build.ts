import { existsSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadConfig, runHook } from "./config";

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
  const userAlias = config.alias ?? {};
  const aliasEntries = Object.entries(userAlias)
    .map(([k, v]) => `"${k}": "${v.replace(/\\/g, "\\\\")}"`)
    .join(",\n      ");

  const tempFile = join(userCwd, ".nirmala-build.mjs");
  const esc = (p: string) => p.replace(/\\/g, "\\\\");

  const script = `
import { build } from "vite";
import { tanstackRouter } from "@tanstack/router-vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";

// ── Load user plugins jika ada ──
let _userVitePlugins = [];
try {
  const { loadConfig, collectVitePlugins } = await import("${esc(join(userCwd, "nirmala.config.ts"))}").then(() => ({
    loadConfig: async () => ({}),
    collectVitePlugins: async () => [],
  })).catch(() => ({
    loadConfig: async () => ({ plugins: [] }),
    collectVitePlugins: async () => [],
  }));
} catch {}

const aliasConfig = {
  "@": "${esc(join(userCwd, "src"))}",
  "nirmala/server": "${esc(join(userCwd, "src/lib/classes/server.ts"))}",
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

  await proc.exited;
  cleanup();

  // ─── Run afterBuild hooks ──────────────────────────────────────────
  await runHook(config, "afterBuild", userCwd);
}
