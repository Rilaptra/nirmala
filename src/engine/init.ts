import { cpSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { resolveEngineRoot } from "./config";

export type TemplateName = "default" | "native";

export interface InitOptions {
  template?: TemplateName;
}

const VALID_TEMPLATES: TemplateName[] = ["default", "native"];

async function promptTemplateSelection(): Promise<TemplateName> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    console.log("\nPilih template Nirmala:");
    console.log("  1) default  — Vite + HTTPS + HMR (default)");
    console.log(
      "  2) native   — Vite-less Bun v1.5+ (HTML Imports + bun --hot)",
    );
    const answer = (await rl.question("\nPilihan [1/2] (default: 1): ")).trim();
    if (answer === "2" || answer.toLowerCase() === "native") {
      return "native";
    }
    return "default";
  } finally {
    rl.close();
  }
}

export async function initProject(
  userCwd: string,
  options?: InitOptions,
): Promise<TemplateName> {
  let selectedTemplate: TemplateName;

  if (options?.template) {
    if (!VALID_TEMPLATES.includes(options.template)) {
      throw new Error(
        `Template tidak dikenal: "${options.template}". Pilihan valid: ${VALID_TEMPLATES.join(", ")}`,
      );
    }
    selectedTemplate = options.template;
  } else if (process.stdin.isTTY) {
    selectedTemplate = await promptTemplateSelection();
  } else {
    selectedTemplate = "default";
  }

  console.log(
    `🌱 Menginisialisasi proyek Nirmala baru (template: ${selectedTemplate})...`,
  );

  const templatePath = join(
    resolveEngineRoot(__dirname),
    "templates",
    selectedTemplate,
  );

  if (!existsSync(templatePath)) {
    throw new Error(
      `Template "${selectedTemplate}" tidak ditemukan di engine Nirmala!`,
    );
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
  console.log(
    `  2. Jalankan: ${selectedTemplate === "native" ? "nirmala dev --native" : "nirmala dev"}`,
  );
  return selectedTemplate;
}
