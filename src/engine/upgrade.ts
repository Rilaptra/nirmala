import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { resolveEngineRoot } from "./config";
import type { TemplateName } from "./init";

export interface UpgradeOptions {
  dryRun?: boolean;
  force?: boolean;
  template?: TemplateName;
}

export interface UpgradeResult {
  added: string[];
  skipped: string[];
  updated: string[];
}

const CORE_FILES = [
  "src/lib/classes/server.ts",
  "src/lib/classes/client.ts",
  "src/lib/db/index.ts",
  "src/lib/auth/index.ts",
  "src/lib/ssr/index.ts",
  "src/server.ts",
];

/**
 * Menyinkronkan file runtime inti Nirmala dari template ke proyek user
 * tanpa menyentuh route aplikasi (`src/app/`) atau `package.json`.
 */
export async function runUpgrade(
  userCwd: string,
  options?: UpgradeOptions,
): Promise<UpgradeResult> {
  const template: TemplateName = options?.template ?? "default";
  const dryRun = options?.dryRun ?? false;
  const force = options?.force ?? false;

  const templateRoot = join(
    resolveEngineRoot(__dirname),
    "templates",
    template,
  );
  if (!existsSync(templateRoot)) {
    throw new Error(
      `Template "${template}" tidak ditemukan di engine Nirmala!`,
    );
  }

  const result: UpgradeResult = { added: [], updated: [], skipped: [] };

  console.log(
    `🔄 ${dryRun ? "[DRY-RUN] " : ""}Memeriksa pembaruan core Nirmala (template: ${template})...`,
  );

  for (const relPath of CORE_FILES) {
    const srcPath = join(templateRoot, relPath);
    const destPath = join(userCwd, relPath);
    if (!existsSync(srcPath)) continue;

    const srcContent = readFileSync(srcPath, "utf-8");

    if (!existsSync(destPath)) {
      result.added.push(relPath);
      if (!dryRun) {
        mkdirSync(dirname(destPath), { recursive: true });
        writeFileSync(destPath, srcContent, "utf-8");
      }
      continue;
    }

    const destContent = readFileSync(destPath, "utf-8");
    if (srcContent === destContent) {
      result.skipped.push(relPath);
      continue;
    }

    const isServerEntry = relPath === "src/server.ts";
    if (isServerEntry && !force) {
      result.skipped.push(relPath);
      continue;
    }

    result.updated.push(relPath);
    if (!dryRun) {
      writeFileSync(destPath, srcContent, "utf-8");
    }
  }

  console.log(
    `   ➕ Ditambahkan: ${result.added.length}, 🔄 Diperbarui: ${result.updated.length}, ⏭️ Dilewati: ${result.skipped.length}`,
  );
  if (!dryRun && (result.added.length > 0 || result.updated.length > 0)) {
    console.log("✅ Upgrade core Nirmala selesai!");
  }
  return result;
}
