#!/usr/bin/env bun

/**
 * Nirmala CLI — Entry point
 * Engine compiler untuk framework fullstack Nirmala
 */

import { runBuild } from "../src/engine/build";
import { runCompile } from "../src/engine/compile";
import { runDev } from "../src/engine/dev";
import { initProject } from "../src/engine/init";

const args = process.argv.slice(2);
const command = args[0];
const flags = args.slice(1);

const HELP_TEXT = `
🌙 Nirmala Engine — Fullstack Bun Framework CLI

Usage:
  nirmala <command> [options]

Commands:
  init        Initialize a new Nirmala project in current directory
  dev         Start development server with hot reload (HTTPS)
  build       Build the application (frontend + SSR) to dist/
  compile     Compile the application into a single binary executable
  help        Show this help message
  version     Show version information

Options:
  --port <n>  Specify dev server port (default: 5173)

Examples:
  nirmala init
  nirmala dev
  nirmala dev --port 3000
  nirmala build
  nirmala compile
`;

function getFlag(name: string): string | undefined {
  const idx = flags.indexOf(name);
  return idx !== -1 ? flags[idx + 1] : undefined;
}

async function main() {
  const userCwd = process.cwd();

  switch (command) {
    case "init": {
      await initProject(userCwd);
      break;
    }

    case "dev": {
      const port = getFlag("--port");
      if (port) process.env.NIRMALA_DEV_PORT = port;
      await runDev(userCwd);
      break;
    }

    case "build": {
      await runBuild(userCwd);
      break;
    }

    case "compile": {
      await runCompile(userCwd);
      break;
    }

    case "version":
    case "-v":
    case "--version": {
      const pkg = await import("../package.json");
      console.log(
        `Nirmala Engine v${pkg.default?.version ?? pkg.version ?? "0.1.0"}`,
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
}

main().catch((err: Error) => {
  console.error("❌ Nirmala Error:", err.message);
  if (process.env.NIRMALA_DEBUG) {
    console.error(err.stack);
  }
  process.exit(1);
});
