import { type Context, Hono } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import {
  type NMMiddlewareModule,
  NMRequest,
  type NMResponse,
  type NMRouteHandler,
  registerMiddlewares,
} from "@/lib/classes/server";

const app = new Hono();

app.onError((err, c) => {
  console.error(`[API] Error:`, err);
  return c.json({ error: "Terjadi kesalahan internal pada server." }, 500);
});

const middlewareModules = import.meta.glob("../../middleware/*.ts", {
  eager: true,
}) as Record<string, NMMiddlewareModule>;
registerMiddlewares(app, middlewareModules);

const modules = import.meta.glob("./**/route.ts", { eager: true });

type RouteModule = Partial<
  Record<"GET" | "POST" | "PATCH" | "PUT" | "DELETE", NMRouteHandler>
>;

for (const path in modules) {
  const routeModule = modules[path] as RouteModule;
  let routePath = path.replace(/^\./, "").replace(/\/route\.ts$/, "") || "/";
  routePath = routePath
    .replace(/\[\.\.\.[^\]]+\]/g, "*")
    .replace(/\[([^\]]+)\]/g, ":$1");

  const fullPath = `/api${routePath === "/" ? "" : routePath}`;

  const wrapHandler = (handler: NMRouteHandler) => async (c: Context) => {
    try {
      const req = new NMRequest(c);
      const res = await handler(req);
      if (res instanceof Response) return res;
      const nextRes = res as NMResponse<unknown>;
      return c.json(
        nextRes.data,
        nextRes.status as ContentfulStatusCode,
        nextRes.headers as Record<string, string | string[]>,
      );
    } catch (e) {
      console.error(`[API] Handler Error:`, e);
      return c.json({ error: (e as Error).message }, 500);
    }
  };

  if (routeModule.GET) app.get(fullPath, wrapHandler(routeModule.GET));
  if (routeModule.POST) app.post(fullPath, wrapHandler(routeModule.POST));
  if (routeModule.PATCH) app.patch(fullPath, wrapHandler(routeModule.PATCH));
  if (routeModule.PUT) app.put(fullPath, wrapHandler(routeModule.PUT));
  if (routeModule.DELETE) app.delete(fullPath, wrapHandler(routeModule.DELETE));
}

export type AppType = typeof app;
export default app;
