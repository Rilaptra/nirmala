import * as path from "node:path";
import app from "./app/api/index";

declare global {
  var __NIRMALA_EMBEDDED_DIR__: string | undefined;
}

const assetsRoot =
  globalThis.__NIRMALA_EMBEDDED_DIR__ ||
  path.join(process.cwd(), "dist/client");

const port = Number(process.env.PORT) || 3000;

function isCompressibleMime(mime: string): boolean {
  return (
    mime.startsWith("text/") ||
    mime.includes("javascript") ||
    mime.includes("json") ||
    mime.includes("svg") ||
    mime.includes("xml")
  );
}

app.use("/*", async (c, next) => {
  if (c.req.path.startsWith("/api")) return next();
  const relPath = (c.req.path === "/" ? "/index.html" : c.req.path).replace(
    /^\/+/,
    "",
  );
  const filePath = path.join(assetsRoot, relPath);
  const file = Bun.file(filePath);

  if (await file.exists()) {
    const mime = file.type || "application/octet-stream";
    const acceptEncoding = c.req.header("accept-encoding") || "";
    if (
      isCompressibleMime(mime) &&
      file.size > 1024 &&
      acceptEncoding.includes("gzip")
    ) {
      const compressed = Bun.gzipSync(await file.bytes());
      return new Response(compressed, {
        headers: {
          "Content-Type": mime,
          "Content-Encoding": "gzip",
          Vary: "Accept-Encoding",
        },
      });
    }
    return new Response(file, {
      headers: { "Content-Type": mime },
    });
  }
  return next();
});

app.notFound(async (c) => {
  const indexFile = Bun.file(path.join(assetsRoot, "index.html"));
  if (await indexFile.exists()) {
    return c.html(await indexFile.text());
  }
  return c.text("Not Found", 404);
});

console.log(`🚀 Nirmala Server running on http://localhost:${port}`);

Bun.serve({
  port,
  fetch: app.fetch,
});
