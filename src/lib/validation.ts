import { z } from "zod";
import type { StockStatus } from "./types";

export function computeStockStatus(
  quantity: number,
  globalThreshold: number,
  overrideThreshold?: number | null
): StockStatus {
  const threshold =
    overrideThreshold !== null && overrideThreshold !== undefined
      ? Math.max(0, overrideThreshold)
      : Math.max(0, globalThreshold);
  if (quantity <= 0) return "Out of Stock";
  if (quantity <= threshold) return "Low Stock";
  return "In Stock";
}

export function safeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function safeMapEmbedUrl(url: string | null | undefined): string | null {
  const safe = safeHttpUrl(url);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase();
    if (
      host === "www.google.com" ||
      host === "google.com" ||
      host === "maps.google.com" ||
      host === "www.openstreetmap.org"
    ) {
      return safe;
    }
    return null;
  } catch {
    return null;
  }
}

export function safeImageSrc(path: string | null | undefined): string | null {
  if (!path) return null;
  const trimmed = path.trim();
  if (
    trimmed.startsWith("/images/") ||
    trimmed.startsWith("/samples/") ||
    trimmed.startsWith("/api/files/")
  ) {
    if (trimmed.includes("..")) return null;
    return trimmed;
  }
  return safeHttpUrl(trimmed);
}

export function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return "—";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const parsed = new Date(dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export function sanitizePhoneForLink(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

export function sanitizeWhatsApp(num: string): string {
  return num.replace(/\D/g, "");
}

const optionalUrl = z
  .string()
  .trim()
  .max(512)
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((v) => v === null || safeHttpUrl(v) !== null, {
    message: "Must be a valid http:// or https:// URL",
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z.string().min(6, "Password is required").max(200),
});

export const storeSettingsSchema = z.object({
  store_name: z.string().trim().min(2).max(200),
  tagline: z.string().trim().min(2).max(255),
  about_intro: z.string().trim().min(10).max(4000),
  about_history: z.string().trim().min(10).max(6000),
  proprietor_name: z.string().trim().min(2).max(150),
  proprietor_qualification: z.string().trim().max(150).default(""),
  proprietor_bio: z.string().trim().max(2000).default(""),
  address_line1: z.string().trim().min(2).max(255),
  address_line2: z.string().trim().max(255).optional().nullable(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postal_code: z.string().trim().min(3).max(20),
  phone: z.string().trim().min(6).max(40),
  whatsapp_number: z.string().trim().min(6).max(40),
  email: z.string().trim().email().max(255),
  operating_hours: z.string().trim().min(2).max(255),
  opening_note: z.string().trim().max(255).optional().nullable(),
  google_maps_embed_url: optionalUrl,
  google_maps_link: optionalUrl,
  facebook_url: optionalUrl,
  instagram_url: optionalUrl,
  twitter_url: optionalUrl,
  show_ptr_public: z.boolean(),
  show_ptc_public: z.boolean(),
  low_stock_threshold: z.coerce.number().int().min(1).max(10000),
  production_domain: z
    .string()
    .trim()
    .min(5)
    .max(255)
    .refine((v) => safeHttpUrl(v) !== null, {
      message: "Production domain must start with https:// or http://",
    }),
});

export const licenceSchema = z.object({
  form_type: z.string().trim().min(2).max(40),
  licence_number: z.string().trim().min(3).max(120),
  issuing_authority: z.string().trim().min(2).max(255),
  issue_date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  expiry_date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  status: z.enum(["Active", "Renewal Pending", "Expired"]),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const pharmacistSchema = z.object({
  full_name: z.string().trim().min(2).max(150),
  qualification: z.string().trim().min(2).max(150),
  registration_number: z.string().trim().min(3).max(120),
  registration_body: z.string().trim().min(2).max(255),
  registration_date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  registration_valid_upto: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), {
      message: "Use YYYY-MM-DD",
    }),
  appointment_details: z.string().trim().min(3).max(1000),
  experience_years: z.coerce.number().int().min(0).max(80),
  bio: z.string().trim().min(10).max(3000),
});

export const medicineSchema = z.object({
  sku: z
    .string()
    .trim()
    .max(80)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  name: z.string().trim().min(2).max(220),
  generic_name: z.string().trim().min(2).max(255),
  manufacturer: z.string().trim().min(2).max(200),
  category: z.string().trim().min(2).max(120),
  pack_size: z.string().trim().max(100).optional().nullable(),
  mrp: z.coerce.number().min(0).max(1000000),
  ptr: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : v),
    z.coerce.number().min(0).max(1000000).nullable()
  ),
  ptc: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : v),
    z.coerce.number().min(0).max(1000000).nullable()
  ),
  quantity: z.coerce.number().int().min(0).max(1000000),
  low_stock_threshold_override: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : v),
    z.coerce.number().int().min(0).max(10000).nullable()
  ),
  is_prescription_required: z.boolean().default(false),
  is_featured: z.boolean().default(false),
  is_public: z.boolean().default(true),
  description: z.string().trim().max(1500).optional().nullable(),
});

export const MEDICINE_CATEGORIES = [
  "Analgesics & Fever",
  "Antibiotics",
  "Cardiac & Blood Pressure",
  "Diabetes Care",
  "Gastrointestinal",
  "Respiratory & Allergy",
  "Vitamins & Supplements",
  "Dermatology & Skin Care",
  "Pediatric Care",
  "Eye & Ear Care",
  "Orthopedic & Pain Relief",
  "Medical Devices & First Aid",
] as const;

export function escapeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
