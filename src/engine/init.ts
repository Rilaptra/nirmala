import { cpSync, existsSync } from "node:fs";
import { join } from "node:path";

export async function initProject(userCwd: string) {
  console.log("🌱 Menginisialisasi proyek Nirmala baru...");

  const templatePath = join(__dirname, "../../templates/default");

  if (!existsSync(templatePath)) {
    throw new Error("Template default tidak ditemukan di engine Nirmala!");
  }

  cpSync(templatePath, userCwd, {
    recursive: true,
    force: false,
    errorOnExist: true,
  });

  console.log("✅ Proyek berhasil diinisialisasi!");
  console.log("Langkah selanjutnya:");
  console.log("  1. Jalankan: bun install");
  console.log("  2. Jalankan: nirmala dev");
}
