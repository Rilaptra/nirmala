#!/usr/bin/env bun

/**
 * Nirmala CLI — Entry point
 * Engine compiler untuk framework fullstack Nirmala
 */

import { runBuild } from "../src/engine/build";
import { runCompile } from "../src/engine/compile";
import { loadConfig } from "../src/engine/config";
import { type DeployTarget, runDeploy } from "../src/engine/deploy";
import { runDev } from "../src/engine/dev";
import { initProject, type TemplateName } from "../src/engine/init";
import { runNativeBuild } from "../src/engine/native-build";
import { runNativeDev } from "../src/engine/native-dev";
import {
  getTelemetryStatus,
  recordTelemetryEvent,
  setTelemetryEnabled,
} from "../src/engine/telemetry";
import { runUpgrade } from "../src/engine/upgrade";

const args = process.argv.slice(2);
const command = args[0];
const flags = args.slice(1);

const HELP_TEXT = `
🌙 Nirmala Engine — Fullstack Bun Framework CLI

Usage:
  nirmala <command> [options]

Commands:
  init        Initialize a new Nirmala project (--template default|native)
  dev         Start development server with hot reload
  build       Build the application (frontend + SSR) to dist/
  compile     Compile the application into a single binary executable
  upgrade     Sync core Nirmala runtime files from template
  deploy      Generate deploy config (docker | fly | vps)
  telemetry   Manage opt-in usage telemetry (status | enable | disable)
  help        Show this help message
  version     Show version information

Options:
  --port <n>            Specify dev server port (default: 5173)
  --template <name>     Template name for init/upgrade (default | native)
  --native              Use Vite-less Bun native mode (HTML imports + bun --hot)
  --aot                 Compile to native machine code (experimental, Bun 1.5+)
  --trim                Strip unused Bun/Node APIs from compiled binary
  --bytecode            Generate bytecode for faster cold starts
  --target <name>       Cross-compile target (e.g. bun-linux-x64)
  --dry-run             Preview changes without writing files (upgrade)
  --force               Overwrite existing files (upgrade / deploy)

Examples:
  nirmala init
  nirmala init --template native
  nirmala dev --native --port 3000
  nirmala build --native
  nirmala compile --native --aot --trim
  nirmala upgrade --dry-run
  nirmala deploy fly
  nirmala telemetry enable
`;

function getFlag(name: string): string | undefined {
  const idx = flags.indexOf(name);
  return idx !== -1 ? flags[idx + 1] : undefined;
}

async function main() {
  const userCwd = process.cwd();
  const startedAt = performance.now();

  switch (command) {
    case "init": {
      const template = getFlag("--template") as TemplateName | undefined;
      await initProject(userCwd, { template });
      break;
    }

    case "dev": {
      const port = getFlag("--port");
      if (port) process.env.NIRMALA_DEV_PORT = port;
      const cfg = await loadConfig(userCwd);
      if (flags.includes("--native") || cfg.mode === "bun") {
        await runNativeDev(userCwd);
      } else {
        await runDev(userCwd);
      }
      break;
    }

    case "build": {
      const cfg = await loadConfig(userCwd);
      if (flags.includes("--native") || cfg.mode === "bun") {
        await runNativeBuild(userCwd);
      } else {
        await runBuild(userCwd);
      }
      break;
    }

    case "compile": {
      await runCompile(userCwd, {
        native: flags.includes("--native"),
        aot: flags.includes("--aot"),
        trim: flags.includes("--trim"),
        bytecode: flags.includes("--bytecode"),
        target: getFlag("--target"),
      });
      break;
    }

    case "upgrade": {
      const template = getFlag("--template") as TemplateName | undefined;
      await runUpgrade(userCwd, {
        dryRun: flags.includes("--dry-run"),
        force: flags.includes("--force"),
        template,
      });
      break;
    }

    case "deploy": {
      const target = (flags.find((f) => !f.startsWith("-")) ||
        "docker") as DeployTarget;
      await runDeploy(userCwd, target, {
        force: flags.includes("--force"),
      });
      break;
    }

    case "telemetry": {
      const action = flags[0] || "status";
      if (action === "enable") {
        const st = setTelemetryEnabled(true);
        console.log(`✅ Telemetry diaktifkan (${st.configPath})`);
      } else if (action === "disable") {
        const st = setTelemetryEnabled(false);
        console.log(`🛑 Telemetry dinonaktifkan (${st.configPath})`);
      } else {
        const st = getTelemetryStatus();
        console.log(
          `Telemetry: ${st.enabled ? "ENABLED" : "DISABLED"} (${st.configPath})`,
        );
      }
      break;
    }

    case "version":
    case "-v":
    case "--version": {
      const pkg = await import("../package.json");
      console.log(
        `Nirmala Engine v${pkg.default?.version ?? pkg.version ?? "1.0.0"}`,
      );
      break;
    }

    case "help":
    case "--help":
    case "-h":
    case undefined: {
      console.log(HELP_TEXT);
      break;
    }

    default: {
      console.error(`❌ Unknown command: ${command}\n`);
      console.log(HELP_TEXT);
      process.exit(1);
    }
  }

  if (command && command !== "telemetry" && command !== "help") {
    recordTelemetryEvent(command, performance.now() - startedAt);
  }
}

main().catch((err: Error) => {
  console.error("❌ Nirmala Error:", err.message);
  if (process.env.NIRMALA_DEBUG) {
    console.error(err.stack);
  }
  process.exit(1);
});
