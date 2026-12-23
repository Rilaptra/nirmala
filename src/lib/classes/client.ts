import type { Hono } from "hono";
import { hc } from "hono/client";

/**
 * Membuat RPC client type-safe dari `AppType` Hono.
 *
 * @example
 * import type { AppType } from "@/app/api";
 * import { createApiClient } from "nirmala/client";
 * const api = createApiClient<AppType>("http://localhost:3000");
 */
export function createApiClient<TApp extends Hono>(
  baseUrl = "",
  options?: Parameters<typeof hc>[1],
) {
  return hc<TApp>(baseUrl, options);
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly data: unknown;

  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.data = data;
  }
}

export interface TypedFetcher {
  delete<T = unknown>(path: string, init?: RequestInit): Promise<T>;
  get<T = unknown>(path: string, init?: RequestInit): Promise<T>;
  patch<T = unknown, B = unknown>(
    path: string,
    body?: B,
    init?: RequestInit,
  ): Promise<T>;
  post<T = unknown, B = unknown>(
    path: string,
    body?: B,
    init?: RequestInit,
  ): Promise<T>;
  put<T = unknown, B = unknown>(
    path: string,
    body?: B,
    init?: RequestInit,
  ): Promise<T>;
}

/**
 * Fetch wrapper ringan untuk memanggil endpoint REST Nirmala secara type-safe.
 */
export function createTypedFetcher(baseUrl = ""): TypedFetcher {
  const normalizedBase = baseUrl.replace(/\/+$/, "");

  async function request<T>(
    method: string,
    path: string,
    body?: unknown,
    init?: RequestInit,
  ): Promise<T> {
    const url = path.startsWith("http")
      ? path
      : `${normalizedBase}${path.startsWith("/") ? path : `/${path}`}`;
    const headers = new Headers(init?.headers);
    if (body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const res = await fetch(url, {
      ...init,
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : init?.body,
    });

    const contentType = res.headers.get("content-type") || "";
    const payload = contentType.includes("application/json")
      ? await res.json()
      : await res.text();

    if (!res.ok) {
      const msg =
        typeof payload === "object" && payload && "error" in payload
          ? String((payload as { error: unknown }).error)
          : `HTTP ${res.status}`;
      throw new ApiClientError(msg, res.status, payload);
    }

    return payload as T;
  }

  return {
    get: (path, init) => request("GET", path, undefined, init),
    post: (path, body, init) => request("POST", path, body, init),
    put: (path, body, init) => request("PUT", path, body, init),
    patch: (path, body, init) => request("PATCH", path, body, init),
    delete: (path, init) => request("DELETE", path, undefined, init),
  };
}
