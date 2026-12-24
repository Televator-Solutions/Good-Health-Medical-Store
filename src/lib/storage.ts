import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { del, put } from "@vercel/blob";
import { validateUploadedFile, type AllowedUploadKind } from "./security";

export function isBlobEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export function isBlobUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.endsWith(".blob.vercel-storage.com")
    );
  } catch {
    return false;
  }
}

export function getStorageRoot(): string {
  const configured = process.env.STORAGE_DIR || "./storage";
  return path.resolve(process.cwd(), configured);
}

export function getUploadsDir(): string {
  return path.join(getStorageRoot(), "uploads");
}

export function ensureStorageDirs(): void {
  const uploads = getUploadsDir();
  for (const sub of ["licences", "pharmacist", "medicines", "branding"]) {
    fs.mkdirSync(path.join(uploads, sub), { recursive: true });
  }
}

export type UploadFolder = "licences" | "pharmacist" | "medicines" | "branding";

/**
 * Saves an uploaded file after magic-byte validation.
 * Uses Vercel Blob when BLOB_READ_WRITE_TOKEN is set (production on Vercel),
 * otherwise falls back to local disk storage for local development.
 */
export async function saveValidatedFile(
  buffer: Buffer,
  folder: UploadFolder,
  kind: AllowedUploadKind,
  originalName: string
): Promise<
  | {
      ok: true;
      relativePath: string;
      publicUrl: string;
      mime: string;
      safeOriginalName: string;
    }
  | { ok: false; error: string }
> {
  const validation = validateUploadedFile(buffer, kind);
  if (!validation.ok) {
    return validation;
  }

  const filename = `${crypto.randomUUID()}${validation.file.ext}`;
  const relativePath = `${folder}/${filename}`;
  const safeOriginalName = path
    .basename(originalName || `upload${validation.file.ext}`)
    .replace(/[^\w.\- ()]/g, "_")
    .slice(0, 180);

  if (isBlobEnabled()) {
    try {
      const blob = await put(relativePath, buffer, {
        access: "public",
        contentType: validation.file.mime,
        addRandomSuffix: false,
      });
      return {
        ok: true,
        relativePath,
        publicUrl: blob.url,
        mime: validation.file.mime,
        safeOriginalName,
      };
    } catch {
      return { ok: false, error: "Cloud file upload failed. Verify BLOB_READ_WRITE_TOKEN." };
    }
  }

  if (process.env.VERCEL === "1") {
    return {
      ok: false,
      error: "File uploads on Vercel require BLOB_READ_WRITE_TOKEN (Vercel Blob storage).",
    };
  }

  ensureStorageDirs();
  const fullPath = path.resolve(getUploadsDir(), relativePath);
  const uploadsBase = path.resolve(getUploadsDir());
  if (!fullPath.startsWith(uploadsBase + path.sep)) {
    return { ok: false, error: "Invalid upload destination." };
  }

  fs.writeFileSync(fullPath, buffer);
  return {
    ok: true,
    relativePath,
    publicUrl: `/api/files/${relativePath}`,
    mime: validation.file.mime,
    safeOriginalName,
  };
}

export function resolveSafeUploadPath(segments: string[]): string | null {
  if (segments.length !== 2) return null;
  const [folder, filename] = segments;
  const allowedFolders = new Set(["licences", "pharmacist", "medicines", "branding"]);
  if (!folder || !allowedFolders.has(folder)) return null;
  if (!filename || !/^[a-zA-Z0-9._-]+\.(pdf|png|jpg|jpeg|webp)$/i.test(filename)) {
    return null;
  }
  const uploadsBase = path.resolve(getUploadsDir());
  const resolved = path.resolve(uploadsBase, folder, filename);
  if (!resolved.startsWith(uploadsBase + path.sep)) return null;
  if (!fs.existsSync(resolved)) return null;
  return resolved;
}

export async function deleteStoredFileByUrl(
  urlOrPath: string | null | undefined
): Promise<void> {
  if (!urlOrPath || urlOrPath.startsWith("/samples/") || urlOrPath.startsWith("/images/")) {
    return;
  }
  if (isBlobUrl(urlOrPath) && isBlobEnabled()) {
    try {
      await del(urlOrPath);
    } catch {
      // Ignore cleanup failures
    }
    return;
  }
  const prefix = "/api/files/";
  if (!urlOrPath.startsWith(prefix)) return;
  const rest = urlOrPath.slice(prefix.length).split("/");
  const resolved = resolveSafeUploadPath(rest);
  if (resolved && fs.existsSync(resolved)) {
    try {
      fs.unlinkSync(resolved);
    } catch {
      // Ignore cleanup failures
    }
  }
}

export function getMimeFromFilename(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  return "application/octet-stream";
}
