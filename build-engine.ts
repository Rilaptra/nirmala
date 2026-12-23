import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { build } from "bun";

// ─── Valid Build Targets ──────────────────────────────────────────────
const VALID_TARGETS = [
  "bun-windows-x64",
  "bun-windows-arm64",
  "bun-linux-x64",
  "bun-linux-arm64",
  "bun-darwin-x64",
  "bun-darwin-arm64",
] as const;

type BuildTarget = (typeof VALID_TARGETS)[number];

// ─── Resolve Target: CLI arg > env var > auto-detect ─────────────────
function resolveTarget(): BuildTarget {
  // 1. CLI argument: --target=bun-linux-x64
  const argTarget = process.argv
    .find((a) => a.startsWith("--target="))
    ?.split("=")[1] as BuildTarget | undefined;

  if (argTarget) {
    if (!VALID_TARGETS.includes(argTarget)) {
      console.error(
        `❌ Invalid target: ${argTarget}\n` +
          `   Valid targets: ${VALID_TARGETS.join(", ")}`,
      );
      process.exit(1);
    }
    return argTarget;
  }

  // 2. Environment variable: NIRMALA_TARGET=bun-linux-x64
  const envTarget = process.env.NIRMALA_TARGET as BuildTarget | undefined;
  if (envTarget && VALID_TARGETS.includes(envTarget)) {
    return envTarget;
  }

  // 3. Auto-detect from host platform
  const { platform, arch } = process;

  if (platform === "win32" && arch === "x64") return "bun-windows-x64";
  if (platform === "win32" && arch === "arm64") return "bun-windows-arm64";
  if (platform === "linux" && arch === "x64") return "bun-linux-x64";
  if (platform === "linux" && arch === "arm64") return "bun-linux-arm64";
  if (platform === "darwin" && arch === "x64") return "bun-darwin-x64";
  if (platform === "darwin" && arch === "arm64") return "bun-darwin-arm64";

  console.error(
    `❌ Cannot auto-detect build target for ${platform}-${arch}.\n` +
      `   Please specify with --target=<target> or NIRMALA_TARGET env var.\n` +
      `   Valid targets: ${VALID_TARGETS.join(", ")}`,
  );
  process.exit(1);
}

// ─── Main Build ───────────────────────────────────────────────────────
async function main() {
  const target = resolveTarget();
  const isWindows =
    target === "bun-windows-x64" || target === "bun-windows-arm64";
  const ext = isWindows ? ".exe" : "";

  console.log(`⚙️  Building Nirmala Engine CLI...`);
  console.log(`   Target: ${target}`);
  console.log(`   Output: bin/nirmala${ext}`);

  const binDir = join(import.meta.dir, "bin");
  mkdirSync(binDir, { recursive: true });

  await build({
    entrypoints: ["./bin/nirmala.ts"],
    compile: {
      target,
      outfile: join(binDir, `nirmala${ext}`),
    },
    minify: true,
    sourcemap: "none",
  });

  console.log(`✅ Engine built successfully → bin/nirmala${ext}`);
  console.log(`   Distribute this binary to developers.`);
  console.log(`   Usage: nirmala init && nirmala dev`);
}

main().catch((err) => {
  console.error("❌ Build failed:", err);
  process.exit(1);
});
