#!/usr/bin/env bun
// @bun
var __create = Object.create;
var __getProtoOf = Object.getPrototypeOf;
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
function __accessProp(key) {
  return this[key];
}
var __toESMCache_node;
var __toESMCache_esm;
var __toESM = (mod, isNodeMode, target) => {
  var canCache = mod != null && typeof mod === "object";
  if (canCache) {
    var cache = isNodeMode
      ? (__toESMCache_node ??= new WeakMap())
      : (__toESMCache_esm ??= new WeakMap());
    var cached = cache.get(mod);
    if (cached) return cached;
  }
  target = mod != null ? __create(__getProtoOf(mod)) : {};
  const to =
    isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default")
      ? __defProp(target, "default", { value: mod, enumerable: true })
      : target;
  if ((mod && typeof mod === "object") || typeof mod === "function") {
    for (let key of __getOwnPropNames(mod))
      if (!__hasOwnProp.call(to, key))
        __defProp(to, key, {
          get: __accessProp.bind(mod, key),
          enumerable: true,
        });
  }
  if (canCache) cache.set(mod, to);
  return to;
};
var __commonJS = (cb, mod) => () => (
  mod || cb((mod = { exports: {} }).exports, mod),
  mod.exports
);

// package.json
var require_package = __commonJS(function (exports, module) {
  module.exports = {
    name: "@rilaptra/nirmala-engine",
    version: "0.5.0",
    description: "Nirmala Engine \u2014 Fullstack Bun framework compiler",
    keywords: [
      "bun",
      "framework",
      "fullstack",
      "react",
      "hono",
      "vite",
      "compiler",
    ],
    homepage: "https://github.com/Rilaptra/nirmala#readme",
    bugs: {
      url: "https://github.com/Rilaptra/nirmala/issues",
    },
    repository: {
      type: "git",
      url: "git+https://github.com/Rilaptra/nirmala.git",
    },
    license: "MIT",
    type: "module",
    bin: {
      nirmala: "./bin/nirmala.js",
      nm: "./bin/nirmala.js",
    },
    exports: {
      "./server": "./src/lib/classes/server.ts",
      "./client": "./src/lib/classes/client.ts",
      "./db": "./src/lib/db/index.ts",
      "./auth": "./src/lib/auth/index.ts",
      "./storage": "./src/lib/storage/index.ts",
      "./cron": "./src/lib/cron/index.ts",
      "./content": "./src/lib/content/index.ts",
      "./ssr": "./src/lib/ssr/index.ts",
      "./config": "./src/engine/config.ts",
    },
    files: [
      "bin/nirmala.js",
      "src/lib/",
      "src/engine/config.ts",
      "templates/",
      "README.md",
      "DOCS.md",
    ],
    scripts: {
      "build:engine": "bun run build-engine.ts",
      check: "bun check",
      test: "bun test",
      verify: "bun check && bun test",
      prepublishOnly:
        "bun build ./bin/nirmala.ts --outfile ./bin/nirmala.js --target bun",
    },
    dependencies: {
      hono: "^4.12.31",
    },
    devDependencies: {
      "@types/bun": "^1.3.14",
    },
    engines: {
      bun: ">=1.3.0",
    },
  };
});

// src/engine/build.ts
import { existsSync as existsSync2, unlinkSync, writeFileSync } from "fs";
import { join as join2 } from "path";

// src/engine/config.ts
import { existsSync } from "fs";
import { join } from "path";
var __dirname = "C:\\SHEVA\\Project\\nirmala\\src\\engine";
var DEFAULT_CONFIG = {
  plugins: [],
  alias: {},
  port: 3000,
  devPort: 5173,
  https: true,
};
function resolveEngineRoot(fromDir = __dirname) {
  const candidates = [join(fromDir, ".."), join(fromDir, "../..")];
  for (const candidate of candidates) {
    if (existsSync(join(candidate, "package.json"))) {
      return candidate;
    }
  }
  return join(fromDir, "../..");
}
function findConfigPath(userCwd) {
  const configPaths = [
    join(userCwd, "nirmala.config.ts"),
    join(userCwd, "nirmala.config.mts"),
    join(userCwd, "nirmala.config.js"),
    join(userCwd, "nirmala.config.mjs"),
  ];
  for (const configPath of configPaths) {
    if (existsSync(configPath)) return configPath;
  }
  return null;
}
function generateVitePluginLoaderCode(userCwd) {
  const configPath = findConfigPath(userCwd);
  if (!configPath) {
    return "const _userVitePlugins = [];";
  }
  const esc = (p) => p.replace(/\\/g, "\\\\");
  return `
// \u2500\u2500 Load Nirmala Plugins \u2500\u2500
const _userVitePlugins = [];
try {
  const _cfgMod = await import("${esc(configPath)}");
  const _nirmalaConfig = _cfgMod.default || _cfgMod;
  for (const _plugin of _nirmalaConfig.plugins ?? []) {
    if (typeof _plugin?.vitePlugins === "function") {
      const _plugins = await _plugin.vitePlugins("${esc(userCwd)}");
      if (Array.isArray(_plugins)) _userVitePlugins.push(..._plugins);
    }
  }
} catch (_err) {
  console.warn("\u26A0\uFE0F  Gagal memuat plugin dari ${esc(configPath)}:", _err?.message ?? _err);
}
`;
}
async function loadConfig(userCwd) {
  const configPath = findConfigPath(userCwd);
  if (!configPath) {
    return { ...DEFAULT_CONFIG };
  }
  try {
    const mod = await import(configPath);
    const userConfig = mod.default || mod;
    return {
      ...DEFAULT_CONFIG,
      ...userConfig,
      plugins: userConfig.plugins ?? [],
      alias: { ...DEFAULT_CONFIG.alias, ...userConfig.alias },
    };
  } catch (e) {
    console.warn(`\u26A0\uFE0F  Gagal memuat ${configPath}: ${e.message}`);
    console.warn(`   Menggunakan konfigurasi default.`);
  }
  return { ...DEFAULT_CONFIG };
}
async function runHook(config, hookName, userCwd) {
  if (!config.plugins) return;
  for (const plugin of config.plugins) {
    const hook = plugin[hookName];
    if (hook) {
      try {
        await hook(userCwd);
      } catch (e) {
        console.error(
          `\u274C Plugin "${plugin.name}" ${hookName} error: ${e.message}`,
        );
      }
    }
  }
}

// src/engine/build.ts
var __dirname = "C:\\SHEVA\\Project\\nirmala\\src\\engine";
async function runBuild(userCwd) {
  console.log("\uD83D\uDCE6 Nirmala sedang mem-build aplikasi Anda...");
  if (!existsSync2(join2(userCwd, "node_modules", "vite"))) {
    throw new Error(
      "Dependencies belum terinstall. Jalankan 'bun install' terlebih dahulu.",
    );
  }
  const config = await loadConfig(userCwd);
  await runHook(config, "beforeBuild", userCwd);
  const engineRoot = resolveEngineRoot(__dirname);
  const resolveLib = (relPath) =>
    existsSync2(join2(userCwd, relPath))
      ? join2(userCwd, relPath)
      : join2(engineRoot, relPath);
  const serverAlias = resolveLib("src/lib/classes/server.ts");
  const clientAlias = resolveLib("src/lib/classes/client.ts");
  const dbAlias = resolveLib("src/lib/db/index.ts");
  const authAlias = resolveLib("src/lib/auth/index.ts");
  const storageAlias = resolveLib("src/lib/storage/index.ts");
  const cronAlias = resolveLib("src/lib/cron/index.ts");
  const contentAlias = resolveLib("src/lib/content/index.ts");
  const ssrAlias = resolveLib("src/lib/ssr/index.ts");
  const configAlias = join2(engineRoot, "src/engine/config.ts");
  const userAlias = config.alias ?? {};
  const aliasEntries = Object.entries(userAlias).map(
    ([k, v]) => `"${k}": "${v.replace(/\\/g, "\\\\")}"`,
  ).join(`,
      `);
  const tempFile = join2(userCwd, ".nirmala-build.mjs");
  const esc = (p) => p.replace(/\\/g, "\\\\");
  const pluginLoadCode = generateVitePluginLoaderCode(userCwd);
  const script = `
import { build } from "vite";
import { tanstackRouter } from "@tanstack/router-vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";

${pluginLoadCode}

const aliasConfig = {
  "@": "${esc(join2(userCwd, "src"))}",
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

// \u2500\u2500 Build Frontend \u2500\u2500
await build({
  root: "${esc(userCwd)}",
  build: { outDir: "${esc(join2(userCwd, "dist/client"))}", emptyOutDir: true },
  plugins: [
    tanstackRouter({
      routesDirectory: "${esc(join2(userCwd, "src/app"))}",
      generatedRouteTree: "${esc(join2(userCwd, "src/routeTree.gen.ts"))}",
    }),
    tailwindcss(),
    react(),
    ..._userVitePlugins,
  ],
  resolve: { alias: aliasConfig },
});

// \u2500\u2500 Build Server (SSR) \u2500\u2500
await build({
  root: "${esc(userCwd)}",
  build: {
    ssr: "${esc(join2(userCwd, "src/server.ts"))}",
    outDir: "${esc(join2(userCwd, "dist/server"))}",
    emptyOutDir: true,
  },
  plugins: [
    tanstackRouter({
      routesDirectory: "${esc(join2(userCwd, "src/app"))}",
      generatedRouteTree: "${esc(join2(userCwd, "src/routeTree.gen.ts"))}",
      routeFileIgnorePattern: "(index|types|route)\\\\.ts$",
    }),
    tailwindcss(),
    react(),
    ..._userVitePlugins,
  ],
  resolve: { alias: aliasConfig },
  ssr: { external: ["bun:sqlite", "bun"] },
});

console.log("\u2705 Build frontend & SSR selesai!");
`;
  writeFileSync(tempFile, script);
  const proc = Bun.spawn(["bun", "run", tempFile], {
    cwd: userCwd,
    stdio: ["inherit", "inherit", "inherit"],
  });
  const cleanup = () => {
    try {
      if (existsSync2(tempFile)) unlinkSync(tempFile);
    } catch {}
  };
  process.on("exit", cleanup);
  const exitCode = await proc.exited;
  cleanup();
  if (exitCode !== 0) {
    throw new Error(`Build gagal dengan exit code ${exitCode}.`);
  }
  await runHook(config, "afterBuild", userCwd);
}

// src/engine/compile.ts
import {
  copyFileSync,
  existsSync as existsSync4,
  mkdirSync as mkdirSync2,
  writeFileSync as writeFileSync2,
} from "fs";
import { homedir } from "os";
import { join as join4 } from "path";

// src/engine/native-build.ts
import { existsSync as existsSync3, mkdirSync } from "fs";
import { join as join3 } from "path";
async function generateRouteTreeIfNeeded(userCwd) {
  const genPkgPath = join3(userCwd, "node_modules/@tanstack/router-generator");
  if (!existsSync3(genPkgPath)) return;
  try {
    const mod = await import(genPkgPath);
    const Generator = mod.Generator;
    const getConfig = mod.getConfig;
    if (typeof Generator !== "function" || typeof getConfig !== "function") {
      return;
    }
    const routerConfig = getConfig(
      {
        routesDirectory: join3(userCwd, "src/app"),
        generatedRouteTree: join3(userCwd, "src/routeTree.gen.ts"),
        routeFileIgnorePattern: "(index|types|route)\\.ts$",
      },
      userCwd,
    );
    const generator = new Generator({ config: routerConfig, root: userCwd });
    await generator.run();
    console.log(
      "   \uD83D\uDDFA\uFE0F  TanStack routeTree.gen.ts berhasil di-generate.",
    );
  } catch (e) {
    console.warn(
      `   \u26A0\uFE0F  Gagal generate routeTree.gen.ts: ${e.message}`,
    );
  }
}
async function runNativeBuild(userCwd) {
  console.log("\u26A1 Nirmala sedang mem-build aplikasi (Bun Native mode)...");
  const indexPath = join3(userCwd, "index.html");
  const serverEntry = join3(userCwd, "src/server.ts");
  if (!existsSync3(indexPath)) {
    throw new Error(`index.html tidak ditemukan di ${userCwd}`);
  }
  if (!existsSync3(serverEntry)) {
    throw new Error(`src/server.ts tidak ditemukan di ${userCwd}`);
  }
  const config = await loadConfig(userCwd);
  await runHook(config, "beforeBuild", userCwd);
  await generateRouteTreeIfNeeded(userCwd);
  const plugins = [];
  const twPath = join3(userCwd, "node_modules/bun-plugin-tailwind");
  if (existsSync3(twPath)) {
    try {
      const mod = await import(twPath);
      const twPlugin = mod.default ?? mod;
      if (twPlugin) plugins.push(twPlugin);
      console.log(
        "   \uD83C\uDFA8 bun-plugin-tailwind terdeteksi dan diaktifkan.",
      );
    } catch (e) {
      console.warn(
        `   \u26A0\uFE0F  Gagal memuat bun-plugin-tailwind: ${e.message}`,
      );
    }
  }
  const clientOut = join3(userCwd, "dist/client");
  const serverOut = join3(userCwd, "dist/server");
  mkdirSync(clientOut, { recursive: true });
  mkdirSync(serverOut, { recursive: true });
  const clientResult = await Bun.build({
    entrypoints: [indexPath],
    outdir: clientOut,
    target: "browser",
    minify: true,
    sourcemap: "none",
    plugins,
  });
  if (!clientResult.success) {
    const logs = clientResult.logs.map((l) => l.message).join(`
`);
    throw new Error(`Native client build gagal:
${logs}`);
  }
  const serverResult = await Bun.build({
    entrypoints: [serverEntry],
    outdir: serverOut,
    target: "bun",
    minify: true,
    sourcemap: "none",
    external: ["bun:sqlite", "bun"],
  });
  if (!serverResult.success) {
    const logs = serverResult.logs.map((l) => l.message).join(`
`);
    throw new Error(`Native server build gagal:
${logs}`);
  }
  console.log("\u2705 Native build frontend & server selesai!");
  await runHook(config, "afterBuild", userCwd);
}

// src/engine/compile.ts
function generateCompileEntryCode() {
  return [
    "// AUTO-GENERATED entry point \u2014 DO NOT EDIT",
    'import { join } from "node:path";',
    '(globalThis as Record<string, unknown>).__NIRMALA_EMBEDDED_DIR__ = join(import.meta.dir, "dist/client");',
    'import "./server/server.js";',
    "",
    "// Trigger keep-alive agar binary tidak exit setelah server start",
    'console.log("[entry] Server module loaded.");',
    "",
  ].join(`
`);
}
async function runCompile(userCwd, cliOptions) {
  console.log("\u2699\uFE0F Memulai proses kompilasi Nirmala...");
  const config = await loadConfig(userCwd);
  const useNative =
    cliOptions?.native || config.compile?.native || config.mode === "bun";
  const compileOpts = {
    aot: cliOptions?.aot || config.compile?.aot,
    trim: cliOptions?.trim || config.compile?.trim,
    bytecode: cliOptions?.bytecode || config.compile?.bytecode,
    target: cliOptions?.target || config.compile?.target,
    native: useNative,
  };
  await runHook(config, "beforeCompile", userCwd);
  if (useNative) {
    await runNativeBuild(userCwd);
  } else {
    await runBuild(userCwd);
  }
  const clientDist = join4(userCwd, "dist/client");
  if (!existsSync4(clientDist)) {
    throw new Error(`dist/client tidak ditemukan: ${clientDist}`);
  }
  const isWindows = process.platform === "win32";
  const mkcertName = isWindows ? "mkcert.exe" : "mkcert";
  const globalCachePath = join4(homedir(), ".vite-plugin-mkcert", mkcertName);
  const localBuildPath = join4(userCwd, "build", mkcertName);
  const mkcertSrc = existsSync4(globalCachePath)
    ? globalCachePath
    : existsSync4(localBuildPath)
      ? localBuildPath
      : "";
  if (mkcertSrc) {
    copyFileSync(mkcertSrc, join4(clientDist, mkcertName));
    console.log(
      `   \uD83D\uDCCE ${mkcertName} copied from ${mkcertSrc === globalCachePath ? "global cache" : "build folder"} to embed via --asset`,
    );
  }
  console.log("\uD83D\uDD17 Creating entry point...");
  writeFileSync2(join4(userCwd, "dist/entry.ts"), generateCompileEntryCode());
  console.log("\uD83D\uDD28 Mengkompilasi binary...");
  const pkg = await Bun.file(join4(userCwd, "package.json")).json();
  const appName = pkg.name || "nirmala-app";
  const binaryExt = isWindows ? ".exe" : "";
  const outputBase = join4(userCwd, "build", `${appName}${binaryExt}`);
  mkdirSync2(join4(userCwd, "build"), { recursive: true });
  const compileArgs = [
    "bun",
    "build",
    "--compile",
    "--minify",
    "--sourcemap=none",
    "--asset=dist/client",
    `--outfile=${outputBase}`,
  ];
  if (compileOpts.aot) compileArgs.push("--aot");
  if (compileOpts.trim) compileArgs.push("--trim");
  if (compileOpts.bytecode) compileArgs.push("--bytecode");
  if (compileOpts.target) compileArgs.push(`--target=${compileOpts.target}`);
  compileArgs.push(join4(userCwd, "dist/entry.ts"));
  const activeFlags = [
    "--asset=dist/client",
    useNative && "(native build)",
    compileOpts.aot && "--aot",
    compileOpts.trim && "--trim",
    compileOpts.bytecode && "--bytecode",
    compileOpts.target && `--target=${compileOpts.target}`,
  ].filter(Boolean);
  console.log(`   \u26A1 Compile flags: ${activeFlags.join(" ")}`);
  const compileProc = Bun.spawn(compileArgs, {
    cwd: userCwd,
    stdio: ["inherit", "inherit", "inherit"],
  });
  const compileExit = await compileProc.exited;
  if (compileExit !== 0) {
    throw new Error(`Kompilasi binary gagal dengan exit code ${compileExit}.`);
  }
  console.log(`\u2705 Binary berhasil dibuat: build/${appName}${binaryExt}`);
  await runHook(config, "afterCompile", userCwd);
}

// src/engine/dev.ts
import {
  existsSync as existsSync5,
  unlinkSync as unlinkSync2,
  writeFileSync as writeFileSync3,
} from "fs";
import { join as join5 } from "path";
var __dirname = "C:\\SHEVA\\Project\\nirmala\\src\\engine";
async function runDev(userCwd) {
  console.log("\uD83C\uDF19 Memulai Nirmala Dev Server...");
  if (!existsSync5(join5(userCwd, "node_modules", "vite"))) {
    throw new Error(
      "Dependencies belum terinstall. Jalankan 'bun install' terlebih dahulu.",
    );
  }
  const config = await loadConfig(userCwd);
  const envPort = process.env.NIRMALA_DEV_PORT
    ? Number(process.env.NIRMALA_DEV_PORT)
    : undefined;
  const devPort =
    envPort && !Number.isNaN(envPort) ? envPort : (config.devPort ?? 5173);
  const https = config.https ?? true;
  const engineRoot = resolveEngineRoot(__dirname);
  const resolveLib = (relPath) =>
    existsSync5(join5(userCwd, relPath))
      ? join5(userCwd, relPath)
      : join5(engineRoot, relPath);
  const serverAlias = resolveLib("src/lib/classes/server.ts");
  const clientAlias = resolveLib("src/lib/classes/client.ts");
  const dbAlias = resolveLib("src/lib/db/index.ts");
  const authAlias = resolveLib("src/lib/auth/index.ts");
  const storageAlias = resolveLib("src/lib/storage/index.ts");
  const cronAlias = resolveLib("src/lib/cron/index.ts");
  const contentAlias = resolveLib("src/lib/content/index.ts");
  const ssrAlias = resolveLib("src/lib/ssr/index.ts");
  const configAlias = join5(engineRoot, "src/engine/config.ts");
  const userAlias = config.alias ?? {};
  const aliasEntries = Object.entries(userAlias).map(
    ([k, v]) => `"${k}": "${v.replace(/\\/g, "\\\\")}"`,
  ).join(`,
      `);
  const tempFile = join5(userCwd, ".nirmala-dev.mjs");
  const esc = (p) => p.replace(/\\/g, "\\\\");
  const pluginLoadCode = generateVitePluginLoaderCode(userCwd);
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
      entry: "${esc(join5(userCwd, "src/app/api/index.ts"))}",
      injectClientScript: false,
      exclude: [
        /^\\/@.*/, /^\\/src\\/.*/, /^\\/node_modules\\/.*/, /^\\/__vite.*/,
        /^\\/favicon\\..*/, /^\\/fonts\\/.*/, /^\\/public\\/.*/,
        /.*\\.(js|ts|tsx|jsx|css|html|svg|png|ico|woff|woff2|ttf|eot)$/,
        /^\\/$/, /^(?!\\/api\\/).*/,
      ],
    }),
    tanstackRouter({
      routesDirectory: "${esc(join5(userCwd, "src/app"))}",
      generatedRouteTree: "${esc(join5(userCwd, "src/routeTree.gen.ts"))}",
      routeFileIgnorePattern: "(index|types|route)\\\\.ts$",
    }),
    tailwindcss(),
    react(),
    ..._userVitePlugins,
  ],
  resolve: {
    alias: {
      "@": "${esc(join5(userCwd, "src"))}",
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
    },
  },
  ssr: { external: ["bun:sqlite", "bun"] },
});

await server.listen(${devPort});
console.log("\\n\uD83D\uDE80 Nirmala berjalan di:");
console.log("   \u27A1  Local:   ${https ? "https" : "http"}://localhost:${devPort}");
console.log("\\nTekan Ctrl+C untuk berhenti.\\n");
`;
  writeFileSync3(tempFile, script);
  const proc = Bun.spawn(["bun", "run", tempFile], {
    cwd: userCwd,
    stdio: ["inherit", "pipe", "pipe"],
  });
  const filterLog = (chunk) => {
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
      if (existsSync5(tempFile)) unlinkSync2(tempFile);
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

// src/engine/init.ts
import { cpSync, existsSync as existsSync6, readdirSync } from "fs";
import { join as join6 } from "path";
var __dirname = "C:\\SHEVA\\Project\\nirmala\\src\\engine";
async function initProject(userCwd) {
  console.log("\uD83C\uDF31 Menginisialisasi proyek Nirmala baru...");
  const templatePath = join6(resolveEngineRoot(__dirname), "templates/default");
  if (!existsSync6(templatePath)) {
    throw new Error("Template default tidak ditemukan di engine Nirmala!");
  }
  for (const entry of readdirSync(templatePath)) {
    cpSync(join6(templatePath, entry), join6(userCwd, entry), {
      recursive: true,
      force: false,
      errorOnExist: true,
    });
  }
  console.log("\u2705 Proyek berhasil diinisialisasi!");
  console.log("Langkah selanjutnya:");
  console.log("  1. Jalankan: bun install");
  console.log("  2. Jalankan: nirmala dev");
}

// src/engine/native-dev.ts
import {
  existsSync as existsSync7,
  unlinkSync as unlinkSync3,
  writeFileSync as writeFileSync4,
} from "fs";
import { join as join7 } from "path";
async function runNativeDev(userCwd) {
  console.log(
    "\u26A1 Memulai Nirmala Native Dev Server (Vite-less Bun mode)...",
  );
  const indexPath = join7(userCwd, "index.html");
  const apiEntryPath = join7(userCwd, "src/app/api/index.ts");
  if (!existsSync7(indexPath)) {
    throw new Error(`index.html tidak ditemukan di ${userCwd}`);
  }
  const config = await loadConfig(userCwd);
  await generateRouteTreeIfNeeded(userCwd);
  const envPort = process.env.NIRMALA_DEV_PORT
    ? Number(process.env.NIRMALA_DEV_PORT)
    : undefined;
  const devPort =
    envPort && !Number.isNaN(envPort) ? envPort : (config.devPort ?? 5173);
  const hasApi = existsSync7(apiEntryPath);
  const tempFile = join7(userCwd, ".nirmala-native-dev.ts");
  const esc = (p) => p.replace(/\\/g, "\\\\");
  const script = `// AUTO-GENERATED by Nirmala Native Dev \u2014 DO NOT EDIT
import indexHtml from "${esc(indexPath)}";
${hasApi ? `import apiApp from "${esc(apiEntryPath)}";` : ""}

const server = Bun.serve({
  port: ${devPort},
  routes: {
    ${hasApi ? '"/api/*": (req) => apiApp.fetch(req),' : ""}
    "/*": indexHtml,
  },
  development: {
    hmr: true,
    console: true,
  },
});

console.log("\\n\u26A1 Nirmala Native berjalan di:");
console.log(\`   \u27A1  Local:   \${server.url}\`);
console.log("\\nTekan Ctrl+C untuk berhenti.\\n");
`;
  writeFileSync4(tempFile, script);
  const proc = Bun.spawn(["bun", "--hot", tempFile], {
    cwd: userCwd,
    stdio: ["inherit", "inherit", "inherit"],
  });
  const cleanup = () => {
    try {
      if (existsSync7(tempFile)) unlinkSync3(tempFile);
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

// bin/nirmala.ts
var args = process.argv.slice(2);
var command = args[0];
var flags = args.slice(1);
var HELP_TEXT = `
\uD83C\uDF19 Nirmala Engine \u2014 Fullstack Bun Framework CLI

Usage:
  nirmala <command> [options]

Commands:
  init        Initialize a new Nirmala project in current directory
  dev         Start development server with hot reload (HTTPS)
  build       Build the application (frontend + SSR) to dist/
  compile     Compile the application into a single binary executable
  help        Show this help message
  version     Show version information

Options:
  --port <n>       Specify dev server port (default: 5173)
  --native         Use Vite-less Bun native mode (HTML imports + bun --hot)
  --aot            Compile to native machine code (experimental, Bun 1.5+)
  --trim           Strip unused Bun/Node APIs from compiled binary
  --bytecode       Generate bytecode for faster cold starts
  --target <name>  Cross-compile target (e.g. bun-linux-x64)

Examples:
  nirmala init
  nirmala dev
  nirmala dev --native --port 3000
  nirmala build
  nirmala build --native
  nirmala compile
  nirmala compile --native --aot --trim
`;
function getFlag(name) {
  const idx = flags.indexOf(name);
  return idx !== -1 ? flags[idx + 1] : undefined;
}
async function main() {
  const userCwd = process.cwd();
  switch (command) {
    case "init": {
      await initProject(userCwd);
      break;
    }
    case "dev": {
      const port = getFlag("--port");
      if (port) process.env.NIRMALA_DEV_PORT = port;
      const cfg = await loadConfig(userCwd);
      if (flags.includes("--native") || cfg.mode === "bun") {
        await runNativeDev(userCwd);
      } else {
        await runDev(userCwd);
      }
      break;
    }
    case "build": {
      const cfg = await loadConfig(userCwd);
      if (flags.includes("--native") || cfg.mode === "bun") {
        await runNativeBuild(userCwd);
      } else {
        await runBuild(userCwd);
      }
      break;
    }
    case "compile": {
      await runCompile(userCwd, {
        native: flags.includes("--native"),
        aot: flags.includes("--aot"),
        trim: flags.includes("--trim"),
        bytecode: flags.includes("--bytecode"),
        target: getFlag("--target"),
      });
      break;
    }
    case "version":
    case "-v":
    case "--version": {
      const pkg = await Promise.resolve().then(() =>
        __toESM(require_package(), 1),
      );
      console.log(
        `Nirmala Engine v${pkg.default?.version ?? pkg.version ?? "0.1.0"}`,
      );
      break;
    }
    case "help":
    case "--help":
    case "-h":
    case undefined: {
      console.log(HELP_TEXT);
      break;
    }
    default: {
      console.error(`\u274C Unknown command: ${command}
`);
      console.log(HELP_TEXT);
      process.exit(1);
    }
  }
}
main().catch((err) => {
  console.error("\u274C Nirmala Error:", err.message);
  if (process.env.NIRMALA_DEBUG) {
    console.error(err.stack);
  }
  process.exit(1);
});
