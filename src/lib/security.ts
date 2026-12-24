import crypto from "node:crypto";

export const SESSION_COOKIE_NAME = "ghms_session";
export const SESSION_TTL_DAYS = 7;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, "hex");
    const derived = crypto.scryptSync(password, salt, keyBuf.length);
    if (keyBuf.length !== derived.length) return false;
    return crypto.timingSafeEqual(keyBuf, derived);
  } catch {
    return false;
  }
}

export function generateToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function timingSafeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// Simple in-memory login rate limiter (per IP+email key)
interface AttemptRecord {
  count: number;
  resetAt: number;
}

const MAX_ATTEMPTS = 8;
const WINDOW_MS = 15 * 60 * 1000;

const globalRateMap = globalThis as typeof globalThis & {
  __ghmsLoginAttempts?: Map<string, AttemptRecord>;
};

function getAttemptsMap(): Map<string, AttemptRecord> {
  if (!globalRateMap.__ghmsLoginAttempts) {
    globalRateMap.__ghmsLoginAttempts = new Map();
  }
  return globalRateMap.__ghmsLoginAttempts;
}

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const map = getAttemptsMap();
  const now = Date.now();
  const rec = map.get(key);
  if (!rec || now > rec.resetAt) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (rec.count >= MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((rec.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordLoginFailure(key: string): void {
  const map = getAttemptsMap();
  const now = Date.now();
  const rec = map.get(key);
  if (!rec || now > rec.resetAt) {
    map.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    rec.count += 1;
    map.set(key, rec);
  }
}

export function clearLoginFailures(key: string): void {
  getAttemptsMap().delete(key);
}

export type AllowedUploadKind = "image" | "document" | "image_or_document";

interface DetectedFile {
  ext: string;
  mime: string;
}

function matchesHeader(buf: Buffer, bytes: number[]): boolean {
  if (buf.length < bytes.length) return false;
  return bytes.every((b, idx) => buf[idx] === b);
}

/**
 * Validates file type by inspecting magic bytes (not trusting client MIME/extension).
 */
export function validateUploadedFile(
  buffer: Buffer,
  kind: AllowedUploadKind
): { ok: true; file: DetectedFile } | { ok: false; error: string } {
  const maxBytes = kind === "image" ? 5 * 1024 * 1024 : 10 * 1024 * 1024;
  if (buffer.length === 0) {
    return { ok: false, error: "File is empty." };
  }
  if (buffer.length > maxBytes) {
    return {
      ok: false,
      error: `File exceeds maximum size of ${Math.round(maxBytes / (1024 * 1024))} MB.`,
    };
  }

  let detected: DetectedFile | null = null;
  if (matchesHeader(buffer, [0x25, 0x50, 0x44, 0x46])) {
    detected = { ext: ".pdf", mime: "application/pdf" };
  } else if (matchesHeader(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    detected = { ext: ".png", mime: "image/png" };
  } else if (matchesHeader(buffer, [0xff, 0xd8, 0xff])) {
    detected = { ext: ".jpg", mime: "image/jpeg" };
  } else if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    detected = { ext: ".webp", mime: "image/webp" };
  }

  if (!detected) {
    return {
      ok: false,
      error: "Unsupported file format. Upload PDF, JPG, PNG, or WEBP only.",
    };
  }

  if (kind === "image" && detected.mime === "application/pdf") {
    return { ok: false, error: "Please upload an image file (JPG, PNG, or WEBP)." };
  }

  if (kind === "document" && detected.mime !== "application/pdf" && detected.mime !== "image/jpeg" && detected.mime !== "image/png" && detected.mime !== "image/webp") {
    return { ok: false, error: "Please upload a PDF, JPG, PNG, or WEBP document." };
  }

  return { ok: true, file: detected };
}
