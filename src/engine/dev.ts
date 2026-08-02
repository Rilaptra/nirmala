import { existsSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadConfig } from "./config";

export async function runDev(userCwd: string) {
  console.log("🌙 Memulai Nirmala Dev Server...");

  if (!existsSync(join(userCwd, "node_modules", "vite"))) {
    throw new Error(
      "Dependencies belum terinstall. Jalankan 'bun install' terlebih dahulu.",
    );
  }

  // ─── Load user config ──────────────────────────────────────────────
  const config = await loadConfig(userCwd);
  const devPort = config.devPort ?? 5173;
  const https = config.https ?? true;

  // ─── Build alias map ───────────────────────────────────────────────
  const userAlias = config.alias ?? {};
  const aliasEntries = Object.entries(userAlias)
    .map(([k, v]) => `"${k}": "${v.replace(/\\/g, "\\\\")}"`)
    .join(",\n      ");

  const tempFile = join(userCwd, ".nirmala-dev.mjs");
  const esc = (p: string) => p.replace(/\\/g, "\\\\");

  // ─── Generate user plugin imports ──────────────────────────────────
  const hasPlugins = config.plugins && config.plugins.length > 0;
  const pluginLoadCode = hasPlugins
    ? `
// ── Load Nirmala Plugins ──
const { loadConfig, collectVitePlugins } = await import("${esc(join(userCwd, "node_modules", "nirmala", "dist", "engine", "config.js"))}").catch(() => ({
  loadConfig: async () => ({ plugins: [] }),
  collectVitePlugins: async () => [],
}));

const _nirmalaConfig = await loadConfig("${esc(userCwd)}");
const _userVitePlugins = await collectVitePlugins(_nirmalaConfig, "${esc(userCwd)}");
`
    : `
const _userVitePlugins = [];
`;

  const script = `
import { createServer } from "vite";
import honoDevServer from "@hono/vite-dev-server";
import { tanstackRouter } from "@tanstack/router-vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
 ${https ? 'import mkcert from "vite-plugin-mkcert";' : ""}

 ${pluginLoadCode}

const server = await createServer({
  root: "${esc(userCwd)}",
  mode: "development",
  logLevel: "warn",
  server: { host: true, ${https ? "https: {}" : ""} },
  plugins: [
    ${https ? "mkcert()," : ""}
    honoDevServer({
      entry: "${esc(join(userCwd, "src/app/api/index.ts"))}",
      injectClientScript: false,
      exclude: [
        /^\\/@.*/, /^\\/src\\/.*/, /^\\/node_modules\\/.*/, /^\\/__vite.*/,
        /^\\/favicon\\..*/, /^\\/fonts\\/.*/, /^\\/public\\/.*/,
        /.*\\.(js|ts|tsx|jsx|css|html|svg|png|ico|woff|woff2|ttf|eot)$/,
        /^\\/$/, /^(?!\\/api\\/).*/,
      ],
    }),
    tanstackRouter({
      routesDirectory: "${esc(join(userCwd, "src/app"))}",
      generatedRouteTree: "${esc(join(userCwd, "src/routeTree.gen.ts"))}",
      routeFileIgnorePattern: "(index|types|route)\\\\.ts$",
    }),
    tailwindcss(),
    react(),
    ..._userVitePlugins,
  ],
  resolve: {
    alias: {
      "@": "${esc(join(userCwd, "src"))}",
      "nirmala/server": "${esc(join(userCwd, "src/lib/classes/server.ts"))}",
      ${aliasEntries}
    },
  },
  ssr: { external: ["bun:sqlite", "bun"] },
});

await server.listen(${devPort});
console.log("\\n🚀 Nirmala berjalan di:");
console.log("   ➡  Local:   ${https ? "https" : "http"}://localhost:${devPort}");
console.log("\\nTekan Ctrl+C untuk berhenti.\\n");
`;

  writeFileSync(tempFile, script);

  const proc = Bun.spawn(["bun", "run", tempFile], {
    cwd: userCwd,
    stdio: ["inherit", "pipe", "pipe"],
  });

  const filterLog = (chunk: Buffer) => {
    const text = chunk.toString();
    if (
      text.includes("[vite] (client) [optimizer]") ||
      text.includes("vite:plugin:mkcert")
    ) {
      return;
    }
    process.stdout.write(text);
  };

  const readStdout = async () => {
    const reader = proc.stdout.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) filterLog(Buffer.from(value));
    }
  };

  const readStderr = async () => {
    const reader = proc.stderr.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) filterLog(Buffer.from(value));
    }
  };

  readStdout();
  readStderr();

  const cleanup = () => {
    try {
      if (existsSync(tempFile)) unlinkSync(tempFile);
    } catch {}
  };
  process.on("exit", cleanup);
  process.on("SIGINT", () => {
    cleanup();
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    cleanup();
    process.exit(0);
  });

  await proc.exited;
  cleanup();
}
