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

// ─── Config Interface ─────────────────────────────────────────────────
export interface NirmalaConfig {
  /** Custom Vite aliases (merged dengan default) */
  alias?: Record<string, string>;

  /** Dev server port (default: 5173) */
  devPort?: number;

  /** HTTPS di dev server (default: true) */
  https?: boolean;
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

// ─── Config Loader ────────────────────────────────────────────────────
/**
 * Memuat konfigurasi dari nirmala.config.ts/js/mjs di userCwd.
 * Jika tidak ada, return DEFAULT_CONFIG.
 */
export async function loadConfig(userCwd: string): Promise<NirmalaConfig> {
  const configPaths = [
    join(userCwd, "nirmala.config.ts"),
    join(userCwd, "nirmala.config.mts"),
    join(userCwd, "nirmala.config.js"),
    join(userCwd, "nirmala.config.mjs"),
  ];

  for (const configPath of configPaths) {
    if (!existsSync(configPath)) continue;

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
