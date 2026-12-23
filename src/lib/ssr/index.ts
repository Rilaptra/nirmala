// ─── React 19 SSR Streaming (nirmala/ssr) ─────────────────────────────
export interface SSRStreamOptions {
  bootstrapModules?: string[];
  bootstrapScripts?: string[];
  headers?: HeadersInit;
  onError?: (err: unknown) => void;
  status?: number;
}

/**
 * Merender React element menjadi ReadableStream menggunakan `renderToReadableStream`
 * dari `react-dom/server` (lazy-loaded peer dependency).
 */
export async function renderToStream(
  element: unknown,
  options?: SSRStreamOptions,
): Promise<ReadableStream> {
  try {
    // @ts-expect-error - react-dom adalah optional peer dependency di project user
    const mod = await import("react-dom/server");
    const render = mod.renderToReadableStream as (
      el: unknown,
      opts?: Record<string, unknown>,
    ) => Promise<ReadableStream>;

    return await render(element, {
      bootstrapScripts: options?.bootstrapScripts,
      bootstrapModules: options?.bootstrapModules,
      onError: options?.onError,
    });
  } catch (err) {
    throw new Error(
      `SSR Streaming memerlukan react-dom/server (React 19+): ${(err as Error).message}`,
    );
  }
}

/**
 * Membuat HTTP Response streaming HTML (`text/html; charset=utf-8`).
 */
export async function createStreamingResponse(
  element: unknown,
  options?: SSRStreamOptions,
): Promise<Response> {
  const stream = await renderToStream(element, options);
  const headers = new Headers(options?.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "text/html; charset=utf-8");
  }
  headers.set("X-Content-Type-Options", "nosniff");

  return new Response(stream, {
    status: options?.status ?? 200,
    headers,
  });
}
