import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

function getNirmalaHome(): string {
  return process.env.NIRMALA_HOME || join(homedir(), ".nirmala");
}

function getConfigPath(): string {
  return join(getNirmalaHome(), "telemetry.json");
}

function getEventsPath(): string {
  return join(getNirmalaHome(), "telemetry-events.jsonl");
}

export interface TelemetryStatus {
  configPath: string;
  enabled: boolean;
}

export function getTelemetryStatus(): TelemetryStatus {
  const configPath = getConfigPath();
  if (process.env.NIRMALA_TELEMETRY === "1") {
    return { enabled: true, configPath };
  }
  if (!existsSync(configPath)) {
    return { enabled: false, configPath };
  }
  try {
    const raw = JSON.parse(readFileSync(configPath, "utf-8")) as {
      enabled?: boolean;
    };
    return { enabled: raw.enabled === true, configPath };
  } catch {
    return { enabled: false, configPath };
  }
}

export function setTelemetryEnabled(enabled: boolean): TelemetryStatus {
  const dir = getNirmalaHome();
  const configPath = getConfigPath();
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    configPath,
    JSON.stringify({ enabled, updatedAt: new Date().toISOString() }, null, 2),
    "utf-8",
  );
  return { enabled, configPath };
}

/**
 * Mencatat event CLI lokal hanya bila user secara eksplisit melakukan opt-in.
 */
export function recordTelemetryEvent(
  command: string,
  durationMs: number,
): void {
  const status = getTelemetryStatus();
  if (!status.enabled) return;

  try {
    mkdirSync(getNirmalaHome(), { recursive: true });
    const entry = JSON.stringify({
      command,
      durationMs: Math.round(durationMs),
      bunVersion: Bun.version,
      platform: process.platform,
      arch: process.arch,
      timestamp: new Date().toISOString(),
    });
    appendFileSync(getEventsPath(), `${entry}\n`, "utf-8");
  } catch {
    // Telemetry must never break CLI execution
  }
}
