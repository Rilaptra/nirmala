import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export type DeployTarget = "docker" | "fly" | "vps";

const VALID_TARGETS: DeployTarget[] = ["docker", "fly", "vps"];

function getAppName(userCwd: string): string {
  const pkgPath = join(userCwd, "package.json");
  if (!existsSync(pkgPath)) return "my-nirmala-app";
  try {
    const pkg = JSON.parse(readFileSync(pkgPath, "utf-8")) as { name?: string };
    return (pkg.name || "my-nirmala-app").replace(/[^a-zA-Z0-9._-]/g, "-");
  } catch {
    return "my-nirmala-app";
  }
}

function buildDockerfile(appName: string): string {
  return `# Stage 1: Build & compile single binary
FROM oven/bun:1-slim AS builder
WORKDIR /app

COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile || bun install

COPY . .
RUN bunx @rilaptra/nirmala-engine compile --native --target bun-linux-x64

# Stage 2: Minimal runtime image (zero node_modules)
FROM debian:bookworm-slim AS runtime
WORKDIR /app

COPY --from=builder /app/build/${appName} /app/server
RUN chmod +x /app/server

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["/app/server"]
`;
}

function buildDockerignore(): string {
  return `node_modules
.git
dist
build
*.log
.env
.env.*
!.env.example
`;
}

function buildFlyToml(appName: string): string {
  return `app = "${appName}"
primary_region = "sin"

[build]
  dockerfile = "Dockerfile"

[env]
  NODE_ENV = "production"
  PORT = "3000"

[http_service]
  internal_port = 3000
  force_https = true
  auto_stop_machines = true
  auto_start_machines = true
  min_machines_running = 0
`;
}

function buildSystemdService(appName: string): string {
  return `[Unit]
Description=Nirmala App (${appName})
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/${appName}
ExecStart=/opt/${appName}/server
Restart=always
RestartSec=3
Environment=NODE_ENV=production
Environment=PORT=3000

[Install]
WantedBy=multi-user.target
`;
}

function buildVpsDeployScript(appName: string): string {
  return `#!/usr/bin/env bash
set -euo pipefail

APP_NAME="${appName}"
APP_DIR="/opt/\${APP_NAME}"

echo "🔨 Compiling \${APP_NAME}..."
bunx @rilaptra/nirmala-engine compile --native --target bun-linux-x64

echo "🚀 Deploying binary to \${APP_DIR}..."
sudo mkdir -p "\${APP_DIR}"
sudo cp "build/\${APP_NAME}" "\${APP_DIR}/server"
sudo chmod +x "\${APP_DIR}/server"

if [ -f "deploy/nirmala.service" ]; then
  sudo cp deploy/nirmala.service "/etc/systemd/system/\${APP_NAME}.service"
  sudo systemctl daemon-reload
  sudo systemctl enable "\${APP_NAME}"
  sudo systemctl restart "\${APP_NAME}"
fi

echo "✅ \${APP_NAME} deployed!"
`;
}

export async function runDeploy(
  userCwd: string,
  target: DeployTarget = "docker",
  options?: { force?: boolean },
): Promise<string[]> {
  if (!VALID_TARGETS.includes(target)) {
    throw new Error(
      `Deploy target tidak dikenal: "${target}". Pilihan valid: ${VALID_TARGETS.join(", ")}`,
    );
  }

  const appName = getAppName(userCwd);
  const force = options?.force ?? false;
  const filesToWrite: Array<{ rel: string; content: string }> = [];

  if (target === "docker" || target === "fly") {
    filesToWrite.push(
      { rel: "Dockerfile", content: buildDockerfile(appName) },
      { rel: ".dockerignore", content: buildDockerignore() },
    );
  }

  if (target === "fly") {
    filesToWrite.push({ rel: "fly.toml", content: buildFlyToml(appName) });
  }

  if (target === "vps") {
    filesToWrite.push(
      { rel: "deploy/nirmala.service", content: buildSystemdService(appName) },
      { rel: "deploy/deploy.sh", content: buildVpsDeployScript(appName) },
    );
  }

  const written: string[] = [];
  for (const item of filesToWrite) {
    const dest = join(userCwd, item.rel);
    if (existsSync(dest) && !force) {
      console.log(`   ⏭️  Dilewati (sudah ada): ${item.rel}`);
      continue;
    }
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, item.content, "utf-8");
    written.push(item.rel);
    console.log(`   📄 Dibuat: ${item.rel}`);
  }

  console.log(`✅ Konfigurasi deploy (${target}) siap untuk ${appName}!`);
  return written;
}
