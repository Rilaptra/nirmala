import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { join, relative, sep } from "node:path";
import { runBuild } from "./build";
import { loadConfig, type NirmalaCompileOptions, runHook } from "./config";

export async function runCompile(
  userCwd: string,
  cliOptions?: NirmalaCompileOptions,
) {
  console.log("⚙️ Memulai proses kompilasi Nirmala...");

  // ─── Load config & run beforeCompile hooks ─────────────────────────
  const config = await loadConfig(userCwd);
  const compileOpts: NirmalaCompileOptions = {
    aot: cliOptions?.aot || config.compile?.aot,
    trim: cliOptions?.trim || config.compile?.trim,
    bytecode: cliOptions?.bytecode || config.compile?.bytecode,
    target: cliOptions?.target || config.compile?.target,
  };
  await runHook(config, "beforeCompile", userCwd);

  // 1. Jalankan build dulu
  await runBuild(userCwd);

  // 2. Generate Embedded Assets
  console.log("📝 Meng-embed aset frontend...");
  const isWindows = process.platform === "win32";
  const mkcertName = isWindows ? "mkcert.exe" : "mkcert";

  // Cari di cache global atau di folder build
  const globalCachePath = join(homedir(), ".vite-plugin-mkcert", mkcertName);
  const localBuildPath = join(userCwd, "build", mkcertName);

  let mkcertSrc = "";
  if (existsSync(globalCachePath)) {
    mkcertSrc = globalCachePath;
  } else if (existsSync(localBuildPath)) {
    mkcertSrc = localBuildPath;
  }

  const mkcertDest = join(userCwd, "dist/client", mkcertName);
  if (mkcertSrc) {
    copyFileSync(mkcertSrc, mkcertDest);
    console.log(
      `   📎 ${mkcertName} copied from ${mkcertSrc === globalCachePath ? "global cache" : "build folder"} to embed in binary`,
    );
  } else {
    console.log(
      `   ⚠️  ${mkcertName} tidak ditemukan di global cache maupun build/ folder. Binary akan di-compile TANPA mkcert.`,
    );
  }
  generateEmbeds(
    join(userCwd, "dist/client"),
    join(userCwd, "dist/_embeds.ts"),
  );

  // ─── Step 3: Generate Entry Point ───────────────────────────────────
  console.log("🔗 Creating entry point...");
  const entryCode = [
    "// AUTO-GENERATED entry point — DO NOT EDIT",
    "// Imports _embeds first (sets globalThis.__EMBEDDED_ASSETS__)",
    "// Then imports server — yang langsung memulai HTTP server via side-effect",
    'import "./_embeds.ts";',
    'import "./server/server.js";',
    "",
    "// Trigger keep-alive agar binary tidak exit setelah server start",
    'console.log("[entry] Server module loaded.");',
    "",
  ].join("\n");
  writeFileSync(join(userCwd, "dist/entry.ts"), entryCode);

  // 4. Bun Compile
  console.log("🔨 Mengkompilasi binary...");
  const pkg = await Bun.file(join(userCwd, "package.json")).json();
  const appName = pkg.name || "nirmala-app";
  const binaryExt = isWindows ? ".exe" : "";
  const outputBase = join(userCwd, "build", `${appName}${binaryExt}`);

  mkdirSync(join(userCwd, "build"), { recursive: true });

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
  compileArgs.push(join(userCwd, "dist/entry.ts"));

  const activeFlags = [
    compileOpts.aot && "--aot",
    compileOpts.trim && "--trim",
    compileOpts.bytecode && "--bytecode",
    compileOpts.target && `--target=${compileOpts.target}`,
  ].filter(Boolean);
  if (activeFlags.length > 0) {
    console.log(`   ⚡ Optimization flags: ${activeFlags.join(" ")}`);
  }

  const compileProc = Bun.spawn(compileArgs, {
    cwd: userCwd,
    stdio: ["inherit", "inherit", "inherit"],
  });
  const compileExit = await compileProc.exited;
  if (compileExit !== 0) {
    throw new Error(`Kompilasi binary gagal dengan exit code ${compileExit}.`);
  }

  console.log(`✅ Binary berhasil dibuat: build/${appName}${binaryExt}`);

  // ─── Run afterCompile hooks ────────────────────────────────────────
  await runHook(config, "afterCompile", userCwd);
}

// ═════════════════════════════════════════════════════════════════════
// HELPER: Generate Embedded Assets File
// ═════════════════════════════════════════════════════════════════════

function generateEmbeds(distPath: string, outputPath: string) {
  if (!existsSync(distPath)) {
    console.error(`❌ dist/client tidak ditemukan: ${distPath}`);
    process.exit(1);
  }

  const files: string[] = [];

  function scan(dir: string) {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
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
    console.error("❌ Tidak ada file di dist/client/!");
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

  const MIME_TYPES: Record<string, string> = {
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

  const textImports: string[] = [];
  const binaryImports: string[] = [];
  const entries: string[] = [];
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
  code += "// AUTO-GENERATED by scripts/compile.ts — DO NOT EDIT\n";
  code += `// ${files.length} files embedded (${textCount} text, ${binaryCount} binary)\n`;
  code += "// File ini di-import oleh dist/entry.ts SEBELUM server.js\n";
  code +=
    "// sehingga globalThis.__EMBEDDED_ASSETS__ tersedia saat server start\n\n";

  if (textImports.length > 0) {
    code += "// ── Text Assets (html, css, js, svg, dll) ──\n";
    code += `${textImports.join("\n")}\n`;
  }

  if (binaryImports.length > 0) {
    code += "\n// ── Binary Assets (fonts, images, dll) ──\n";
    code += "// Import tanpa attribute → Bun embed raw bytes, return path\n";
    code += "// Gunakan Bun.file(path) untuk akses konten saat runtime\n";
    code += `${binaryImports.join("\n")}\n`;
  }

  code += "\n";
  code += "// ── Set global agar server.ts bisa akses ──\n";
  code += "(globalThis as any).__EMBEDDED_ASSETS__ = {\n";
  code += entries.join(",\n");
  code += "\n};\n";

  writeFileSync(outputPath, code);

  console.log(
    `   📎 ${files.length} assets embedded ` +
      `(${textCount} text, ${binaryCount} binary)`,
  );
}
