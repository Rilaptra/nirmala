import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { loadConfig, runHook } from "./config";

/**
 * Meng-generate `src/routeTree.gen.ts` secara otomatis bila project user
 * memakai `@tanstack/router-generator` (dependency dari `@tanstack/router-vite-plugin`).
 */
export async function generateRouteTreeIfNeeded(
  userCwd: string,
): Promise<void> {
  const genPkgPath = join(userCwd, "node_modules/@tanstack/router-generator");
  if (!existsSync(genPkgPath)) return;

  try {
    const mod = await import(genPkgPath);
    const Generator = mod.Generator;
    const getConfig = mod.getConfig;
    if (typeof Generator !== "function" || typeof getConfig !== "function") {
      return;
    }

    const routerConfig = getConfig(
      {
        routesDirectory: join(userCwd, "src/app"),
        generatedRouteTree: join(userCwd, "src/routeTree.gen.ts"),
        routeFileIgnorePattern: "(index|types|route)\\.ts$",
      },
      userCwd,
    );

    const generator = new Generator({ config: routerConfig, root: userCwd });
    await generator.run();
    console.log("   🗺️  TanStack routeTree.gen.ts berhasil di-generate.");
  } catch (e) {
    console.warn(
      `   ⚠️  Gagal generate routeTree.gen.ts: ${(e as Error).message}`,
    );
  }
}

/**
 * Vite-less Native Build berbasis Bun.build() (v1.5+):
 * Mem-bundle frontend dari index.html (HTML import) dan server SSR tanpa Vite.
 * Otomatis memuat `bun-plugin-tailwind` bila terinstall di project user.
 */
export async function runNativeBuild(userCwd: string) {
  console.log("⚡ Nirmala sedang mem-build aplikasi (Bun Native mode)...");

  const indexPath = join(userCwd, "index.html");
  const serverEntry = join(userCwd, "src/server.ts");
  if (!existsSync(indexPath)) {
    throw new Error(`index.html tidak ditemukan di ${userCwd}`);
  }
  if (!existsSync(serverEntry)) {
    throw new Error(`src/server.ts tidak ditemukan di ${userCwd}`);
  }

  const config = await loadConfig(userCwd);
  await runHook(config, "beforeBuild", userCwd);

  // Generate routeTree.gen.ts bila memakai TanStack Router
  await generateRouteTreeIfNeeded(userCwd);

  // Deteksi opsional bun-plugin-tailwind di project user
  const plugins: Bun.BunPlugin[] = [];
  const twPath = join(userCwd, "node_modules/bun-plugin-tailwind");
  if (existsSync(twPath)) {
    try {
      const mod = await import(twPath);
      const twPlugin = mod.default ?? mod;
      if (twPlugin) plugins.push(twPlugin as Bun.BunPlugin);
      console.log("   🎨 bun-plugin-tailwind terdeteksi dan diaktifkan.");
    } catch (e) {
      console.warn(
        `   ⚠️  Gagal memuat bun-plugin-tailwind: ${(e as Error).message}`,
      );
    }
  }

  const clientOut = join(userCwd, "dist/client");
  const serverOut = join(userCwd, "dist/server");
  mkdirSync(clientOut, { recursive: true });
  mkdirSync(serverOut, { recursive: true });

  // ── Build Client (HTML entrypoint) ──
  const clientResult = await Bun.build({
    entrypoints: [indexPath],
    outdir: clientOut,
    target: "browser",
    minify: true,
    sourcemap: "none",
    plugins,
  });
  if (!clientResult.success) {
    const logs = clientResult.logs.map((l) => l.message).join("\n");
    throw new Error(`Native client build gagal:\n${logs}`);
  }

  // ── Build Server ──
  const serverResult = await Bun.build({
    entrypoints: [serverEntry],
    outdir: serverOut,
    target: "bun",
    minify: true,
    sourcemap: "none",
    external: ["bun:sqlite", "bun"],
  });
  if (!serverResult.success) {
    const logs = serverResult.logs.map((l) => l.message).join("\n");
    throw new Error(`Native server build gagal:\n${logs}`);
  }

  console.log("✅ Native build frontend & server selesai!");
  await runHook(config, "afterBuild", userCwd);
}
