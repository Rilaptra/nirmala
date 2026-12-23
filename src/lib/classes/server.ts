import type { Context, Hono, MiddlewareHandler } from "hono";

/**
 * NMRequest — Wrapper type-safe untuk request Hono.
 */
export class NMRequest<
  TParams = Record<string, never>,
  TQuery = Record<string, never>,
  TBody = Record<string, never>,
> {
  public ctx: Context;

  constructor(ctx: Context) {
    this.ctx = ctx;
  }

  get params(): TParams {
    return this.ctx.req.param() as unknown as TParams;
  }

  get query(): TQuery {
    return this.ctx.req.query() as unknown as TQuery;
  }

  async json(): Promise<TBody> {
    return (await this.ctx.req.json()) as TBody;
  }
}

/**
 * NMResponse — Wrapper type-safe untuk response HTTP.
 */
export class NMResponse<T> {
  public data: T;
  public status: number;
  public headers: HeadersInit;

  constructor(data: T, init?: { status?: number; headers?: HeadersInit }) {
    this.data = data;
    this.status = init?.status || 200;
    this.headers = init?.headers || {};
  }

  static json<T>(data: T, init?: { status?: number; headers?: HeadersInit }) {
    return new NMResponse<T>(data, init);
  }
}

/**
 * NMRouteHandler — Tipe signature untuk handler route API.
 */
export type NMRouteHandler<
  TParams = Record<string, never>,
  TQuery = Record<string, never>,
  TBody = Record<string, never>,
  TRes = unknown,
> = (
  req: NMRequest<TParams, TQuery, TBody>,
) => Promise<NMResponse<TRes>> | NMResponse<TRes>;

// ─── File-Based Middleware ────────────────────────────────────────────
export interface NMMiddlewareConfig {
  /** Path pattern Hono (contoh: "/api/*", ["/api/admin/*", "/api/users/*"]) */
  matcher?: string | string[];
}

export interface NMMiddlewareModule {
  config?: NMMiddlewareConfig;
  default?: MiddlewareHandler;
  middleware?: MiddlewareHandler;
}

/**
 * Mendaftarkan seluruh modul middleware file-based secara berurutan (alfabetis)
 * ke instance Hono app.
 */
export function registerMiddlewares(
  app: Hono,
  modules: Record<string, NMMiddlewareModule>,
): void {
  const sortedPaths = Object.keys(modules).sort();
  for (const modPath of sortedPaths) {
    const mod = modules[modPath];
    const handler = mod?.default ?? mod?.middleware;
    if (typeof handler !== "function") continue;

    const rawMatcher = mod?.config?.matcher ?? ["/api/*"];
    const matchers = Array.isArray(rawMatcher) ? rawMatcher : [rawMatcher];
    for (const pattern of matchers) {
      app.use(pattern, handler);
    }
  }
}
