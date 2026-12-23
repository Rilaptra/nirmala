import { readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const NIRMALA_MODULES = [
  "nirmala/server",
  "nirmala/client",
  "nirmala/db",
  "nirmala/auth",
  "nirmala/storage",
  "nirmala/cron",
  "nirmala/content",
  "nirmala/ssr",
  "nirmala/config",
];

function discoverApiRoutes(workspaceRoot: string): string[] {
  const apiDir = join(workspaceRoot, "src/app/api");
  const routes: string[] = [];

  function walk(dir: string) {
    let entries: string[] = [];
    try {
      entries = readdirSync(dir);
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) {
        walk(full);
      } else if (entry === "route.ts") {
        const rel = relative(apiDir, dir).split(sep).join("/");
        const route = rel ? `/api/${rel}` : "/api";
        routes.push(route.replace(/\[([^\]]+)\]/g, ":$1"));
      }
    }
  }

  walk(apiDir);
  return routes;
}

export function activate(context: {
  subscriptions: Array<{ dispose(): void }>;
}) {
  // Dynamically resolved at runtime inside VS Code Extension Host
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const vscode = require("vscode");

  const provider = vscode.languages.registerCompletionItemProvider(
    ["typescript", "typescriptreact"],
    {
      provideCompletionItems(
        document: { lineAt(pos: unknown): { text: string } },
        position: { character: number },
      ) {
        const linePrefix = document
          .lineAt(position)
          .text.slice(0, position.character);

        if (
          linePrefix.includes('from "nirmala/') ||
          linePrefix.includes("from 'nirmala/")
        ) {
          return NIRMALA_MODULES.map((mod) => {
            const item = new vscode.CompletionItem(
              mod,
              vscode.CompletionItemKind.Module,
            );
            item.insertText = mod.replace("nirmala/", "");
            return item;
          });
        }

        if (linePrefix.includes('"/api') || linePrefix.includes("'/api")) {
          const folder = vscode.workspace.workspaceFolders?.[0];
          if (!folder) return [];
          const routes = discoverApiRoutes(folder.uri.fsPath);
          return routes.map(
            (route) =>
              new vscode.CompletionItem(route, vscode.CompletionItemKind.Value),
          );
        }

        return [];
      },
    },
    "/",
  );

  context.subscriptions.push(provider);
}

export function deactivate() {}
