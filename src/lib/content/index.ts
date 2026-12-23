// ─── Markdown & Archive Utilities (Bun.markdown & Bun.Archive) ─────────
export function renderMarkdown(markdown: string): string {
  return Bun.markdown.html(markdown);
}

export function renderMarkdownAnsi(markdown: string): string {
  return Bun.markdown.ansi(markdown);
}

export function createArchive(
  files: Record<string, string | Uint8Array | ArrayBuffer | Blob>,
  options?: { compress?: "gzip" },
): Bun.Archive {
  return new Bun.Archive(files, options);
}
