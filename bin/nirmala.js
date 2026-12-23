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
    version: "0.4.0",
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
      "./db": "./src/lib/db/index.ts",
      "./auth": "./src/lib/auth/index.ts",
      "./storage": "./src/lib/storage/index.ts",
      "./cron": "./src/lib/cron/index.ts",
      "./content": "./src/lib/content/index.ts",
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
  const dbAlias = resolveLib("src/lib/db/index.ts");
  const authAlias = resolveLib("src/lib/auth/index.ts");
  const storageAlias = resolveLib("src/lib/storage/index.ts");
  const cronAlias = resolveLib("src/lib/cron/index.ts");
  const contentAlias = resolveLib("src/lib/content/index.ts");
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
  "nirmala/db": "${esc(dbAlias)}",
  "nirmala/auth": "${esc(authAlias)}",
  "nirmala/storage": "${esc(storageAlias)}",
  "nirmala/cron": "${esc(cronAlias)}",
  "nirmala/content": "${esc(contentAlias)}",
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
  existsSync as existsSync3,
  mkdirSync,
  readdirSync,
  statSync,
  writeFileSync as writeFileSync2,
} from "fs";
import { homedir } from "os";
import { join as join3, relative, sep } from "path";
async function runCompile(userCwd, cliOptions) {
  console.log("\u2699\uFE0F Memulai proses kompilasi Nirmala...");
  const config = await loadConfig(userCwd);
  const compileOpts = {
    aot: cliOptions?.aot || config.compile?.aot,
    trim: cliOptions?.trim || config.compile?.trim,
    bytecode: cliOptions?.bytecode || config.compile?.bytecode,
    target: cliOptions?.target || config.compile?.target,
  };
  await runHook(config, "beforeCompile", userCwd);
  await runBuild(userCwd);
  console.log("\uD83D\uDCDD Meng-embed aset frontend...");
  const isWindows = process.platform === "win32";
  const mkcertName = isWindows ? "mkcert.exe" : "mkcert";
  const globalCachePath = join3(homedir(), ".vite-plugin-mkcert", mkcertName);
  const localBuildPath = join3(userCwd, "build", mkcertName);
  let mkcertSrc = "";
  if (existsSync3(globalCachePath)) {
    mkcertSrc = globalCachePath;
  } else if (existsSync3(localBuildPath)) {
    mkcertSrc = localBuildPath;
  }
  const mkcertDest = join3(userCwd, "dist/client", mkcertName);
  if (mkcertSrc) {
    copyFileSync(mkcertSrc, mkcertDest);
    console.log(
      `   \uD83D\uDCCE ${mkcertName} copied from ${mkcertSrc === globalCachePath ? "global cache" : "build folder"} to embed in binary`,
    );
  } else {
    console.log(
      `   \u26A0\uFE0F  ${mkcertName} tidak ditemukan di global cache maupun build/ folder. Binary akan di-compile TANPA mkcert.`,
    );
  }
  generateEmbeds(
    join3(userCwd, "dist/client"),
    join3(userCwd, "dist/_embeds.ts"),
  );
  console.log("\uD83D\uDD17 Creating entry point...");
  const entryCode = [
    "// AUTO-GENERATED entry point \u2014 DO NOT EDIT",
    "// Imports _embeds first (sets globalThis.__EMBEDDED_ASSETS__)",
    "// Then imports server \u2014 yang langsung memulai HTTP server via side-effect",
    'import "./_embeds.ts";',
    'import "./server/server.js";',
    "",
    "// Trigger keep-alive agar binary tidak exit setelah server start",
    'console.log("[entry] Server module loaded.");',
    "",
  ].join(`
`);
  writeFileSync2(join3(userCwd, "dist/entry.ts"), entryCode);
  console.log("\uD83D\uDD28 Mengkompilasi binary...");
  const pkg = await Bun.file(join3(userCwd, "package.json")).json();
  const appName = pkg.name || "nirmala-app";
  const binaryExt = isWindows ? ".exe" : "";
  const outputBase = join3(userCwd, "build", `${appName}${binaryExt}`);
  mkdirSync(join3(userCwd, "build"), { recursive: true });
  const compileArgs = [
    "bun",
    "build",
    "--compile",
    "--minify",
    "--sourcemap=none",
    `--outfile=${outputBase}`,
  ];
  if (compileOpts.aot) compileArgs.push("--aot");
  if (compileOpts.trim) compileArgs.push("--trim");
  if (compileOpts.bytecode) compileArgs.push("--bytecode");
  if (compileOpts.target) compileArgs.push(`--target=${compileOpts.target}`);
  compileArgs.push(join3(userCwd, "dist/entry.ts"));
  const activeFlags = [
    compileOpts.aot && "--aot",
    compileOpts.trim && "--trim",
    compileOpts.bytecode && "--bytecode",
    compileOpts.target && `--target=${compileOpts.target}`,
  ].filter(Boolean);
  if (activeFlags.length > 0) {
    console.log(`   \u26A1 Optimization flags: ${activeFlags.join(" ")}`);
  }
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
function generateEmbeds(distPath, outputPath) {
  if (!existsSync3(distPath)) {
    console.error(`\u274C dist/client tidak ditemukan: ${distPath}`);
    process.exit(1);
  }
  const files = [];
  function scan(dir) {
    for (const entry of readdirSync(dir)) {
      const full = join3(dir, entry);
      const stat = statSync(full);
      if (stat.isDirectory()) {
        if (entry === ".vite") continue;
        scan(full);
      } else {
        if (entry.endsWith(".map")) continue;
        files.push(relative(distPath, full).split(sep).join("/"));
      }
    }
  }
  scan(distPath);
  if (files.length === 0) {
    console.error("\u274C Tidak ada file di dist/client/!");
    process.exit(1);
  }
  const TEXT_EXTS = [
    ".html",
    ".htm",
    ".css",
    ".js",
    ".mjs",
    ".svg",
    ".json",
    ".txt",
    ".xml",
  ];
  const MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".htm": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".txt": "text/plain; charset=utf-8",
    ".xml": "application/xml; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".ico": "image/x-icon",
    ".webp": "image/webp",
    ".avif": "image/avif",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
    ".otf": "font/otf",
    ".eot": "application/vnd.ms-fontobject",
    ".wasm": "application/wasm",
    ".exe": "application/octet-stream",
  };
  const textImports = [];
  const binaryImports = [];
  const entries = [];
  let textCount = 0;
  let binaryCount = 0;
  files.forEach((file, i) => {
    const ext = `.${(file.split(".").pop() || "").toLowerCase()}`;
    const mime = MIME_TYPES[ext] || "application/octet-stream";
    const isText = TEXT_EXTS.includes(ext);
    const varName = `_a${i}`;
    const importPath = `../dist/client/${file}`;
    if (isText) {
      textImports.push(
        `import ${varName} from "${importPath}" with { type: "text" };`,
      );
      entries.push(
        `  ${JSON.stringify(file)}: { content: ${varName}, mime: ${JSON.stringify(mime)}, isText: true }`,
      );
      textCount++;
    } else {
      binaryImports.push(`import ${varName} from "${importPath}";`);
      entries.push(
        `  ${JSON.stringify(file)}: { content: ${varName}, mime: ${JSON.stringify(mime)}, isText: false }`,
      );
      binaryCount++;
    }
  });
  let code = "";
  code += `// AUTO-GENERATED by scripts/compile.ts \u2014 DO NOT EDIT
`;
  code += `// ${files.length} files embedded (${textCount} text, ${binaryCount} binary)
`;
  code += `// File ini di-import oleh dist/entry.ts SEBELUM server.js
`;
  code += `// sehingga globalThis.__EMBEDDED_ASSETS__ tersedia saat server start

`;
  if (textImports.length > 0) {
    code += `// \u2500\u2500 Text Assets (html, css, js, svg, dll) \u2500\u2500
`;
    code += `${textImports.join(`
`)}
`;
  }
  if (binaryImports.length > 0) {
    code += `
// \u2500\u2500 Binary Assets (fonts, images, dll) \u2500\u2500
`;
    code += `// Import tanpa attribute \u2192 Bun embed raw bytes, return path
`;
    code += `// Gunakan Bun.file(path) untuk akses konten saat runtime
`;
    code += `${binaryImports.join(`
`)}
`;
  }
  code += `
`;
  code += `// \u2500\u2500 Set global agar server.ts bisa akses \u2500\u2500
`;
  code += `(globalThis as any).__EMBEDDED_ASSETS__ = {
`;
  code += entries.join(`,
`);
  code += `
};
`;
  writeFileSync2(outputPath, code);
  console.log(
    `   \uD83D\uDCCE ${files.length} assets embedded ` +
      `(${textCount} text, ${binaryCount} binary)`,
  );
}

// src/engine/dev.ts
import {
  existsSync as existsSync4,
  unlinkSync as unlinkSync2,
  writeFileSync as writeFileSync3,
} from "fs";
import { join as join4 } from "path";
var __dirname = "C:\\SHEVA\\Project\\nirmala\\src\\engine";
async function runDev(userCwd) {
  console.log("\uD83C\uDF19 Memulai Nirmala Dev Server...");
  if (!existsSync4(join4(userCwd, "node_modules", "vite"))) {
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
    existsSync4(join4(userCwd, relPath))
      ? join4(userCwd, relPath)
      : join4(engineRoot, relPath);
  const serverAlias = resolveLib("src/lib/classes/server.ts");
  const dbAlias = resolveLib("src/lib/db/index.ts");
  const authAlias = resolveLib("src/lib/auth/index.ts");
  const storageAlias = resolveLib("src/lib/storage/index.ts");
  const cronAlias = resolveLib("src/lib/cron/index.ts");
  const contentAlias = resolveLib("src/lib/content/index.ts");
  const configAlias = join4(engineRoot, "src/engine/config.ts");
  const userAlias = config.alias ?? {};
  const aliasEntries = Object.entries(userAlias).map(
    ([k, v]) => `"${k}": "${v.replace(/\\/g, "\\\\")}"`,
  ).join(`,
      `);
  const tempFile = join4(userCwd, ".nirmala-dev.mjs");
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
      entry: "${esc(join4(userCwd, "src/app/api/index.ts"))}",
      injectClientScript: false,
      exclude: [
        /^\\/@.*/, /^\\/src\\/.*/, /^\\/node_modules\\/.*/, /^\\/__vite.*/,
        /^\\/favicon\\..*/, /^\\/fonts\\/.*/, /^\\/public\\/.*/,
        /.*\\.(js|ts|tsx|jsx|css|html|svg|png|ico|woff|woff2|ttf|eot)$/,
        /^\\/$/, /^(?!\\/api\\/).*/,
      ],
    }),
    tanstackRouter({
      routesDirectory: "${esc(join4(userCwd, "src/app"))}",
      generatedRouteTree: "${esc(join4(userCwd, "src/routeTree.gen.ts"))}",
      routeFileIgnorePattern: "(index|types|route)\\\\.ts$",
    }),
    tailwindcss(),
    react(),
    ..._userVitePlugins,
  ],
  resolve: {
    alias: {
      "@": "${esc(join4(userCwd, "src"))}",
      "nirmala/server": "${esc(serverAlias)}",
      "nirmala/db": "${esc(dbAlias)}",
      "nirmala/auth": "${esc(authAlias)}",
      "nirmala/storage": "${esc(storageAlias)}",
      "nirmala/cron": "${esc(cronAlias)}",
      "nirmala/content": "${esc(contentAlias)}",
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
      if (existsSync4(tempFile)) unlinkSync2(tempFile);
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
import {
  cpSync,
  existsSync as existsSync5,
  readdirSync as readdirSync2,
} from "fs";
import { join as join5 } from "path";
var __dirname = "C:\\SHEVA\\Project\\nirmala\\src\\engine";
async function initProject(userCwd) {
  console.log("\uD83C\uDF31 Menginisialisasi proyek Nirmala baru...");
  const templatePath = join5(resolveEngineRoot(__dirname), "templates/default");
  if (!existsSync5(templatePath)) {
    throw new Error("Template default tidak ditemukan di engine Nirmala!");
  }
  for (const entry of readdirSync2(templatePath)) {
    cpSync(join5(templatePath, entry), join5(userCwd, entry), {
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
  --aot            Compile to native machine code (experimental, Bun 1.5+)
  --trim           Strip unused Bun/Node APIs from compiled binary
  --bytecode       Generate bytecode for faster cold starts
  --target <name>  Cross-compile target (e.g. bun-linux-x64)

Examples:
  nirmala init
  nirmala dev
  nirmala dev --port 3000
  nirmala build
  nirmala compile
  nirmala compile --aot --trim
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
      await runDev(userCwd);
      break;
    }
    case "build": {
      await runBuild(userCwd);
      break;
    }
    case "compile": {
      await runCompile(userCwd, {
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
