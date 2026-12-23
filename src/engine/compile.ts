import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { runBuild } from "./build";
import { loadConfig, type NirmalaCompileOptions, runHook } from "./config";
import { runNativeBuild } from "./native-build";

export function generateCompileEntryCode(): string {
  return [
    "// AUTO-GENERATED entry point — DO NOT EDIT",
    'import { join } from "node:path";',
    '(globalThis as Record<string, unknown>).__NIRMALA_EMBEDDED_DIR__ = join(import.meta.dir, "dist/client");',
    'import "./server/server.js";',
    "",
    "// Trigger keep-alive agar binary tidak exit setelah server start",
    'console.log("[entry] Server module loaded.");',
    "",
  ].join("\n");
}

export async function runCompile(
  userCwd: string,
  cliOptions?: NirmalaCompileOptions,
) {
  console.log("⚙️ Memulai proses kompilasi Nirmala...");

  // ─── Load config & run beforeCompile hooks ─────────────────────────
  const config = await loadConfig(userCwd);
  const useNative =
    cliOptions?.native || config.compile?.native || config.mode === "bun";
  const compileOpts: NirmalaCompileOptions = {
    aot: cliOptions?.aot || config.compile?.aot,
    trim: cliOptions?.trim || config.compile?.trim,
    bytecode: cliOptions?.bytecode || config.compile?.bytecode,
    target: cliOptions?.target || config.compile?.target,
    native: useNative,
  };
  await runHook(config, "beforeCompile", userCwd);

  // 1. Jalankan build (Vite atau Bun Native)
  if (useNative) {
    await runNativeBuild(userCwd);
  } else {
    await runBuild(userCwd);
  }

  // 2. Pastikan aset client ada & salin mkcert jika tersedia
  const clientDist = join(userCwd, "dist/client");
  if (!existsSync(clientDist)) {
    throw new Error(`dist/client tidak ditemukan: ${clientDist}`);
  }

  const isWindows = process.platform === "win32";
  const mkcertName = isWindows ? "mkcert.exe" : "mkcert";
  const globalCachePath = join(homedir(), ".vite-plugin-mkcert", mkcertName);
  const localBuildPath = join(userCwd, "build", mkcertName);
  const mkcertSrc = existsSync(globalCachePath)
    ? globalCachePath
    : existsSync(localBuildPath)
      ? localBuildPath
      : "";

  if (mkcertSrc) {
    copyFileSync(mkcertSrc, join(clientDist, mkcertName));
    console.log(
      `   📎 ${mkcertName} copied from ${mkcertSrc === globalCachePath ? "global cache" : "build folder"} to embed via --asset`,
    );
  }

  // 3. Generate Entry Point minimal (tanpa codegen _embeds.ts manual)
  console.log("🔗 Creating entry point...");
  writeFileSync(join(userCwd, "dist/entry.ts"), generateCompileEntryCode());

  // 4. Bun Compile dengan native --asset=dist/client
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
    "--asset=dist/client",
    `--outfile=${outputBase}`,
  ];
  if (compileOpts.aot) compileArgs.push("--aot");
  if (compileOpts.trim) compileArgs.push("--trim");
  if (compileOpts.bytecode) compileArgs.push("--bytecode");
  if (compileOpts.target) compileArgs.push(`--target=${compileOpts.target}`);
  compileArgs.push(join(userCwd, "dist/entry.ts"));

  const activeFlags = [
    "--asset=dist/client",
    useNative && "(native build)",
    compileOpts.aot && "--aot",
    compileOpts.trim && "--trim",
    compileOpts.bytecode && "--bytecode",
    compileOpts.target && `--target=${compileOpts.target}`,
  ].filter(Boolean);
  console.log(`   ⚡ Compile flags: ${activeFlags.join(" ")}`);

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
