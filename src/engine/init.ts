import { cpSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { resolveEngineRoot } from "./config";

export async function initProject(userCwd: string) {
  console.log("🌱 Menginisialisasi proyek Nirmala baru...");

  const templatePath = join(resolveEngineRoot(__dirname), "templates/default");

  if (!existsSync(templatePath)) {
    throw new Error("Template default tidak ditemukan di engine Nirmala!");
  }

  for (const entry of readdirSync(templatePath)) {
    cpSync(join(templatePath, entry), join(userCwd, entry), {
      recursive: true,
      force: false,
      errorOnExist: true,
    });
  }

  console.log("✅ Proyek berhasil diinisialisasi!");
  console.log("Langkah selanjutnya:");
  console.log("  1. Jalankan: bun install");
  console.log("  2. Jalankan: nirmala dev");
}
