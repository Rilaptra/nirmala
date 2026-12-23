import * as fs from "node:fs";
import * as path from "node:path";
import app from "./app/api/index";

type EmbeddedAsset = {
  content: string;
  mime: string;
  isText: boolean;
};

declare global {
  var __EMBEDDED_ASSETS__: Record<string, EmbeddedAsset> | undefined;
}

const _embedded = globalThis.__EMBEDDED_ASSETS__;

const port = Number(process.env.PORT) || 3000;

if (_embedded) {
  app.use("/*", async (c, next) => {
    if (c.req.path.startsWith("/api")) return next();
    const urlPath = c.req.path === "/" ? "/index.html" : c.req.path;
    const asset = _embedded[urlPath.replace(/^\//, "")];

    if (asset) {
      if (asset.isText) {
        const acceptEncoding = c.req.header("accept-encoding") || "";
        if (asset.content.length > 1024 && acceptEncoding.includes("gzip")) {
          const compressed = Bun.gzipSync(asset.content);
          return new Response(compressed, {
            headers: {
              "Content-Type": asset.mime,
              "Content-Encoding": "gzip",
              Vary: "Accept-Encoding",
            },
          });
        }
        return new Response(asset.content, {
          headers: { "Content-Type": asset.mime },
        });
      }
      return new Response(Bun.file(asset.content), {
        headers: { "Content-Type": asset.mime },
      });
    }
    return next();
  });

  app.notFound(async (c) => {
    const indexAsset = _embedded["index.html"];
    if (indexAsset) return c.html(indexAsset.content);
    return c.text("Not Found", 404);
  });
} else {
  const frontendDistPath = path.join(process.cwd(), "dist/client");
  app.use("/*", async (c, next) => {
    if (c.req.path.startsWith("/api")) return next();
    const urlPath = c.req.path === "/" ? "/index.html" : c.req.path;
    const filePath = path.join(frontendDistPath, urlPath);

    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      return new Response(Bun.file(filePath));
    }
    return next();
  });

  app.notFound(async (c) => {
    const indexPath = path.join(frontendDistPath, "index.html");
    if (fs.existsSync(indexPath))
      return c.html(fs.readFileSync(indexPath, "utf-8"));
    return c.text("Not Found", 404);
  });
}

console.log(`🚀 Nirmala Server running on http://localhost:${port}`);

Bun.serve({
  port,
  fetch: app.fetch,
});
