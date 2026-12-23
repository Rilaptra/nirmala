import type { MiddlewareHandler } from "hono";
import type { NMMiddlewareConfig } from "nirmala/server";

export const config: NMMiddlewareConfig = {
  matcher: ["/api/*"],
};

const loggerMiddleware: MiddlewareHandler = async (c, next) => {
  const start = performance.now();
  await next();
  const duration = (performance.now() - start).toFixed(1);
  console.log(
    `[API] ${c.req.method} ${c.req.path} -> ${c.res.status} (${duration}ms)`,
  );
};

export default loggerMiddleware;
