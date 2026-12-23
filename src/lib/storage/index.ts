// ─── Object Storage (Bun.s3) ──────────────────────────────────────────
export interface UploadOptions {
  acl?:
    | "private"
    | "public-read"
    | "public-read-write"
    | "authenticated-read"
    | "bucket-owner-read"
    | "bucket-owner-full-control";
  type?: string;
}

export interface PresignOptions {
  acl?: UploadOptions["acl"];
  expiresIn?: number;
  method?: "GET" | "PUT" | "DELETE" | "HEAD";
  type?: string;
}

export async function uploadFile(
  key: string,
  data: string | Uint8Array | ArrayBuffer | Blob | Response,
  options?: UploadOptions,
): Promise<number> {
  return Bun.s3.write(key, data, options);
}

export function readFile(key: string): Bun.S3File {
  return Bun.s3.file(key);
}

export async function deleteFile(key: string): Promise<void> {
  await Bun.s3.delete(key);
}

export async function fileExists(key: string): Promise<boolean> {
  return Bun.s3.exists(key);
}

export function presignUrl(key: string, options?: PresignOptions): string {
  return Bun.s3.presign(key, options);
}
