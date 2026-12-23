import type { MiddlewareHandler } from "hono";

// ─── Password Hashing (Bun.password) ──────────────────────────────────
export async function hashPassword(
  password: string,
  algorithm: "argon2id" | "bcrypt" = "argon2id",
): Promise<string> {
  return Bun.password.hash(password, { algorithm });
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return Bun.password.verify(password, hash);
}

// ─── CSRF Protection (Bun.CSRF) ───────────────────────────────────────
export function generateCsrfToken(secret?: string): string {
  return Bun.CSRF.generate(secret);
}

export function verifyCsrfToken(token: string, secret?: string): boolean {
  return Bun.CSRF.verify(token, secret ? { secret } : undefined);
}

// ─── Cookies (Bun.CookieMap) ──────────────────────────────────────────
export function createCookieJar(cookieHeader?: string): Bun.CookieMap {
  return new Bun.CookieMap(cookieHeader);
}

// ─── Redis Session Store (Bun.redis) ──────────────────────────────────
export interface SessionStore {
  del(key: string): Promise<void>;
  get<T = unknown>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds?: number): Promise<void>;
}

export function createRedisSessionStore(
  prefix = "nirmala:sess:",
): SessionStore {
  return {
    async get<T = unknown>(key: string): Promise<T | null> {
      const raw = await Bun.redis.get(`${prefix}${key}`);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    },
    async set(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
      const serialized = JSON.stringify(value);
      if (ttlSeconds && ttlSeconds > 0) {
        await Bun.redis.set(`${prefix}${key}`, serialized, "EX", ttlSeconds);
      } else {
        await Bun.redis.set(`${prefix}${key}`, serialized);
      }
    },
    async del(key: string): Promise<void> {
      await Bun.redis.del(`${prefix}${key}`);
    },
  };
}

// ─── Hono Auth Middleware ─────────────────────────────────────────────
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export interface AuthMiddlewareOptions<TSession> {
  /** Nama cookie session (default: "nirmala_session") */
  cookieName?: string;
  /** Aktifkan verifikasi CSRF header `x-csrf-token` pada request mutasi */
  csrf?: boolean;
  /** Header CSRF custom (default: "x-csrf-token") */
  csrfHeader?: string;
  /** Secret CSRF untuk Bun.CSRF.verify */
  csrfSecret?: string;
  /** Fungsi verifikasi token session → kembalikan objek session atau null */
  verifySession: (token: string) => Promise<TSession | null> | TSession | null;
}

export function createAuthMiddleware<TSession>(
  options: AuthMiddlewareOptions<TSession>,
): MiddlewareHandler {
  const cookieName = options.cookieName ?? "nirmala_session";
  const csrfHeader = options.csrfHeader ?? "x-csrf-token";

  return async (c, next) => {
    const cookieJar = createCookieJar(c.req.header("cookie"));
    const authHeader = c.req.header("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : undefined;
    const token = bearerToken || cookieJar.get(cookieName);

    if (!token) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const session = await options.verifySession(token);
    if (!session) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    if (options.csrf && MUTATING_METHODS.has(c.req.method.toUpperCase())) {
      const csrfToken = c.req.header(csrfHeader);
      if (!csrfToken || !verifyCsrfToken(csrfToken, options.csrfSecret)) {
        return c.json({ error: "Invalid CSRF token" }, 403);
      }
    }

    c.set("session", session);
    await next();
  };
}
