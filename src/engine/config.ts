import { existsSync } from "node:fs";
import { join } from "node:path";

// ─── Plugin Interface ─────────────────────────────────────────────────
/**
 * NirmalaPlugin — Interface untuk plugin sistem Nirmala.
 * Plugin bisa meng-inject Vite plugins, Hono middleware,
 * dan hook ke lifecycle build/compile.
 */
export interface NirmalaPlugin {
  /** Hook: dipanggil setelah build selesai */
  afterBuild?: (userCwd: string) => Promise<void> | void;

  /** Hook: dipanggil setelah compile selesai */
  afterCompile?: (userCwd: string) => Promise<void> | void;

  /** Hook: dipanggil sebelum build dimulai */
  beforeBuild?: (userCwd: string) => Promise<void> | void;

  /** Hook: dipanggil sebelum compile ke binary */
  beforeCompile?: (userCwd: string) => Promise<void> | void;

  /** Inject Hono middleware/routes ke app server */
  honoMiddleware?: (app: unknown) => Promise<void> | void;
  name: string;

  /** Inject additional Vite plugins (returned array spread into plugins[]) */
  vitePlugins?: (userCwd: string) => Promise<unknown[]> | unknown[];
}

// ─── Compile Options Interface ────────────────────────────────────────
export interface NirmalaCompileOptions {
  /** (EXPERIMENTAL) Kompilasi AOT ke machine code via `bun build --compile --aot` */
  aot?: boolean;
  /** Generate bytecode untuk cold start lebih cepat */
  bytecode?: boolean;
  /** Gunakan Bun Native build (tanpa Vite) sebelum compile */
  native?: boolean;
  /** Target cross-compilation (contoh: bun-linux-x64, bun-windows-x64) */
  target?: string;
  /** (EXPERIMENTAL) Buang API Bun/Node yang tidak terpakai untuk memperkecil binary */
  trim?: boolean;
}

// ─── Config Interface ─────────────────────────────────────────────────
export interface NirmalaConfig {
  /** Custom Vite aliases (merged dengan default) */
  alias?: Record<string, string>;

  /** Opsi kompilasi binary (digunakan oleh `nirmala compile`) */
  compile?: NirmalaCompileOptions;

  /** Dev server port (default: 5173) */
  devPort?: number;

  /** HTTPS di dev server (default: true) */
  https?: boolean;

  /** Mode build/dev: "vite" (default) atau "bun" (Vite-less native Bun v1.5+) */
  mode?: "vite" | "bun";

  /** Daftar plugin Nirmala */
  plugins?: NirmalaPlugin[];

  /** Production server port (default: 3000) */
  port?: number;
}

// ─── Default Config ───────────────────────────────────────────────────
export const DEFAULT_CONFIG: NirmalaConfig = {
  plugins: [],
  alias: {},
  port: 3000,
  devPort: 5173,
  https: true,
};

// ─── Engine Root & Config Discovery ───────────────────────────────────
/**
 * Menyelesaikan direktori root package Nirmala Engine.
 * Berfungsi baik saat dijalankan dari source (`src/engine/*.ts`)
 * maupun dari bundle (`bin/nirmala.js`).
 */
export function resolveEngineRoot(fromDir: string = __dirname): string {
  const candidates = [join(fromDir, ".."), join(fromDir, "../..")];
  for (const candidate of candidates) {
    if (existsSync(join(candidate, "package.json"))) {
      return candidate;
    }
  }
  return join(fromDir, "../..");
}

/**
 * Mencari file konfigurasi nirmala.config.{ts,mts,js,mjs} di userCwd.
 */
export function findConfigPath(userCwd: string): string | null {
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

/**
 * Menghasilkan potongan kode JS mandiri untuk memuat Vite plugins dari
 * nirmala.config.* di dalam virtual file spawn (.nirmala-dev.mjs / .nirmala-build.mjs).
 */
export function generateVitePluginLoaderCode(userCwd: string): string {
  const configPath = findConfigPath(userCwd);
  if (!configPath) {
    return "const _userVitePlugins = [];";
  }

  const esc = (p: string) => p.replace(/\\/g, "\\\\");
  return `
// ── Load Nirmala Plugins ──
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
  console.warn("⚠️  Gagal memuat plugin dari ${esc(configPath)}:", _err?.message ?? _err);
}
`;
}

/**
 * Menjalankan honoMiddleware dari seluruh plugin Nirmala pada instance Hono app.
 */
export async function applyHonoMiddlewares(
  app: unknown,
  config: NirmalaConfig,
): Promise<void> {
  if (!config.plugins) return;

  for (const plugin of config.plugins) {
    if (plugin.honoMiddleware) {
      await plugin.honoMiddleware(app);
    }
  }
}

// ─── Config Loader ────────────────────────────────────────────────────
/**
 * Memuat konfigurasi dari nirmala.config.ts/js/mjs di userCwd.
 * Jika tidak ada, return DEFAULT_CONFIG.
 */
export async function loadConfig(userCwd: string): Promise<NirmalaConfig> {
  const configPath = findConfigPath(userCwd);
  if (!configPath) {
    return { ...DEFAULT_CONFIG };
  }

  try {
    const mod = await import(configPath);
    const userConfig: NirmalaConfig = mod.default || mod;

    return {
      ...DEFAULT_CONFIG,
      ...userConfig,
      plugins: userConfig.plugins ?? [],
      alias: { ...DEFAULT_CONFIG.alias, ...userConfig.alias },
    };
  } catch (e) {
    console.warn(`⚠️  Gagal memuat ${configPath}: ${(e as Error).message}`);
    console.warn(`   Menggunakan konfigurasi default.`);
  }

  return { ...DEFAULT_CONFIG };
}

// ─── Helper: Collect Vite Plugins from All Plugins ────────────────────
/**
 * Mengumpulkan semua Vite plugins dari plugin-plugin Nirmala.
 * Dipanggil dari virtual file dev/build script.
 */
export async function collectVitePlugins(
  config: NirmalaConfig,
  userCwd: string,
): Promise<unknown[]> {
  if (!config.plugins || config.plugins.length === 0) return [];

  const allPlugins: unknown[] = [];
  for (const plugin of config.plugins) {
    if (plugin.vitePlugins) {
      const plugins = await plugin.vitePlugins(userCwd);
      allPlugins.push(...plugins);
    }
  }
  return allPlugins;
}

// ─── Helper: Run Lifecycle Hooks ──────────────────────────────────────
export async function runHook(
  config: NirmalaConfig,
  hookName: "beforeBuild" | "afterBuild" | "beforeCompile" | "afterCompile",
  userCwd: string,
): Promise<void> {
  if (!config.plugins) return;

  for (const plugin of config.plugins) {
    const hook = plugin[hookName];
    if (hook) {
      try {
        await hook(userCwd);
      } catch (e) {
        console.error(
          `❌ Plugin "${plugin.name}" ${hookName} error: ${(e as Error).message}`,
        );
      }
    }
  }
}
