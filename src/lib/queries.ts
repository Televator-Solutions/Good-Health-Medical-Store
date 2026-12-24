import { dbQuery } from "./db";
import { computeStockStatus } from "./validation";
import type {
  ActivityLog,
  DashboardMetrics,
  Licence,
  LicenceStatus,
  MedicineAdmin,
  MedicinePublic,
  Pharmacist,
  StockStatus,
  StoreSettings,
} from "./types";

function toDateOnly(v: unknown): string {
  if (!v) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = String(v);
  return s.length >= 10 ? s.slice(0, 10) : s;
}

function toIso(v: unknown): string {
  if (!v) return "";
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

function toNum(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function toNullableNum(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function boolToInt(v: unknown): number {
  return v === true || v === 1 || v === "1" || v === "true" ? 1 : 0;
}

export async function ensureSamplesOnce(): Promise<void> {
  // Sample PDFs are now served statically from /samples/*.pdf for Vercel compatibility
}

export async function getStoreSettings(): Promise<StoreSettings> {
  const { rows } = await dbQuery("SELECT * FROM store_settings WHERE id = 1");
  const r = rows[0];
  if (!r) {
    throw new Error("Store settings not initialized.");
  }
  return {
    id: Number(r.id),
    store_name: String(r.store_name),
    tagline: String(r.tagline),
    about_intro: String(r.about_intro),
    about_history: String(r.about_history),
    proprietor_name: String(r.proprietor_name),
    proprietor_qualification: String(r.proprietor_qualification || ""),
    proprietor_bio: String(r.proprietor_bio || ""),
    address_line1: String(r.address_line1),
    address_line2: r.address_line2 ? String(r.address_line2) : null,
    city: String(r.city),
    state: String(r.state),
    postal_code: String(r.postal_code),
    phone: String(r.phone),
    whatsapp_number: String(r.whatsapp_number),
    email: String(r.email),
    operating_hours: String(r.operating_hours),
    opening_note: r.opening_note ? String(r.opening_note) : null,
    google_maps_embed_url: r.google_maps_embed_url ? String(r.google_maps_embed_url) : null,
    google_maps_link: r.google_maps_link ? String(r.google_maps_link) : null,
    logo_path: r.logo_path ? String(r.logo_path) : null,
    facebook_url: r.facebook_url ? String(r.facebook_url) : null,
    instagram_url: r.instagram_url ? String(r.instagram_url) : null,
    twitter_url: r.twitter_url ? String(r.twitter_url) : null,
    show_ptr_public: boolToInt(r.show_ptr_public),
    show_ptc_public: boolToInt(r.show_ptc_public),
    low_stock_threshold: toNum(r.low_stock_threshold) || 10,
    production_domain: String(r.production_domain),
    updated_at: toIso(r.updated_at),
  };
}

export async function getLicences(): Promise<Licence[]> {
  const { rows } = await dbQuery(
    "SELECT * FROM licences ORDER BY form_type ASC, id ASC"
  );
  return rows.map((r) => ({
    id: Number(r.id),
    form_type: String(r.form_type),
    licence_number: String(r.licence_number),
    issuing_authority: String(r.issuing_authority),
    issue_date: toDateOnly(r.issue_date),
    expiry_date: toDateOnly(r.expiry_date),
    status: String(r.status) as LicenceStatus,
    document_path: r.document_path ? String(r.document_path) : null,
    document_original_name: r.document_original_name ? String(r.document_original_name) : null,
    document_mime: r.document_mime ? String(r.document_mime) : null,
    notes: r.notes ? String(r.notes) : null,
    updated_at: toIso(r.updated_at),
  }));
}

export async function getPrimaryPharmacist(): Promise<Pharmacist | null> {
  const { rows } = await dbQuery(
    "SELECT * FROM pharmacists ORDER BY is_primary DESC, id ASC LIMIT 1"
  );
  const r = rows[0];
  if (!r) return null;
  return {
    id: Number(r.id),
    full_name: String(r.full_name),
    qualification: String(r.qualification),
    registration_number: String(r.registration_number),
    registration_body: String(r.registration_body),
    registration_date: toDateOnly(r.registration_date),
    registration_valid_upto: r.registration_valid_upto
      ? toDateOnly(r.registration_valid_upto)
      : null,
    appointment_details: String(r.appointment_details),
    experience_years: toNum(r.experience_years),
    bio: String(r.bio),
    photo_path: r.photo_path ? String(r.photo_path) : null,
    certificate_path: r.certificate_path ? String(r.certificate_path) : null,
    certificate_original_name: r.certificate_original_name
      ? String(r.certificate_original_name)
      : null,
    certificate_mime: r.certificate_mime ? String(r.certificate_mime) : null,
    is_primary: boolToInt(r.is_primary),
    updated_at: toIso(r.updated_at),
  };
}

function normalizeMedicineRow(r: Record<string, unknown>, threshold: number): MedicineAdmin {
  const quantity = toNum(r.quantity);
  const override = toNullableNum(r.low_stock_threshold_override);
  return {
    id: Number(r.id),
    sku: r.sku ? String(r.sku) : null,
    name: String(r.name),
    generic_name: String(r.generic_name),
    manufacturer: String(r.manufacturer),
    category: String(r.category),
    pack_size: r.pack_size ? String(r.pack_size) : null,
    mrp: toNum(r.mrp),
    ptr: toNullableNum(r.ptr),
    ptc: toNullableNum(r.ptc),
    quantity,
    low_stock_threshold_override: override,
    is_prescription_required: boolToInt(r.is_prescription_required),
    is_featured: boolToInt(r.is_featured),
    is_public: boolToInt(r.is_public),
    image_path: r.image_path ? String(r.image_path) : null,
    description: r.description ? String(r.description) : null,
    created_at: toIso(r.created_at),
    updated_at: toIso(r.updated_at),
    stock_status: computeStockStatus(quantity, threshold, override),
  };
}

function toPublicMedicine(r: MedicineAdmin, settings: StoreSettings): MedicinePublic {
  const base: MedicinePublic = {
    id: r.id,
    name: r.name,
    generic_name: r.generic_name,
    manufacturer: r.manufacturer,
    category: r.category,
    pack_size: r.pack_size,
    mrp: r.mrp,
    stock_status: r.stock_status,
    is_prescription_required: r.is_prescription_required === 1,
    is_featured: r.is_featured === 1,
    image_path: r.image_path,
    description: r.description,
    updated_at: r.updated_at,
  };
  if (settings.show_ptr_public === 1) base.ptr = r.ptr;
  if (settings.show_ptc_public === 1) base.ptc = r.ptc;
  return base;
}

export async function getFeaturedPublicMedicines(limit = 6): Promise<MedicinePublic[]> {
  const settings = await getStoreSettings();
  let { rows } = await dbQuery(
    `SELECT * FROM medicines
     WHERE is_public = TRUE AND is_featured = TRUE
     ORDER BY updated_at DESC, id DESC
     LIMIT $1`,
    [limit]
  );

  if (rows.length === 0) {
    const fallback = await dbQuery(
      `SELECT * FROM medicines
       WHERE is_public = TRUE
       ORDER BY updated_at DESC, id DESC
       LIMIT $1`,
      [limit]
    );
    rows = fallback.rows;
  }

  return rows.map((r) =>
    toPublicMedicine(normalizeMedicineRow(r, settings.low_stock_threshold), settings)
  );
}

export interface PublicMedicineQuery {
  search?: string;
  manufacturer?: string;
  category?: string;
  availability?: StockStatus | "";
  page?: number;
  pageSize?: number;
}

export async function queryPublicMedicines(query: PublicMedicineQuery): Promise<{
  items: MedicinePublic[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  manufacturers: string[];
  categories: string[];
  showPtr: boolean;
  showPtc: boolean;
}> {
  const settings = await getStoreSettings();
  const search = (query.search || "").trim();
  const manufacturer = (query.manufacturer || "").trim();
  const category = (query.category || "").trim();
  const availability = query.availability || "";
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(48, Math.max(6, Number(query.pageSize) || 12));

  const where: string[] = ["is_public = TRUE"];
  const params: unknown[] = [];
  let idx = 1;

  if (search) {
    where.push(`(name ILIKE $${idx} OR generic_name ILIKE $${idx} OR manufacturer ILIKE $${idx})`);
    params.push(`%${search}%`);
    idx += 1;
  }
  if (manufacturer) {
    where.push(`manufacturer = $${idx}`);
    params.push(manufacturer);
    idx += 1;
  }
  if (category) {
    where.push(`category = $${idx}`);
    params.push(category);
    idx += 1;
  }

  const { rows } = await dbQuery(
    `SELECT * FROM medicines WHERE ${where.join(" AND ")} ORDER BY is_featured DESC, name ASC`,
    params
  );

  let mapped = rows.map((r) =>
    toPublicMedicine(normalizeMedicineRow(r, settings.low_stock_threshold), settings)
  );

  if (
    availability === "In Stock" ||
    availability === "Low Stock" ||
    availability === "Out of Stock"
  ) {
    mapped = mapped.filter((m) => m.stock_status === availability);
  }

  const total = mapped.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const items = mapped.slice(start, start + pageSize);

  const [mfgRes, catRes] = await Promise.all([
    dbQuery<{ manufacturer: string }>(
      "SELECT DISTINCT manufacturer FROM medicines WHERE is_public = TRUE ORDER BY manufacturer ASC"
    ),
    dbQuery<{ category: string }>(
      "SELECT DISTINCT category FROM medicines WHERE is_public = TRUE ORDER BY category ASC"
    ),
  ]);

  return {
    items,
    total,
    page: safePage,
    pageSize,
    totalPages,
    manufacturers: mfgRes.rows.map((r) => r.manufacturer),
    categories: catRes.rows.map((r) => r.category),
    showPtr: settings.show_ptr_public === 1,
    showPtc: settings.show_ptc_public === 1,
  };
}

export async function getAllAdminMedicines(filters?: {
  search?: string;
  manufacturer?: string;
  status?: StockStatus | "";
  visibility?: "all" | "public" | "hidden";
}): Promise<MedicineAdmin[]> {
  const settings = await getStoreSettings();
  const where: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  if (filters?.search?.trim()) {
    where.push(
      `(name ILIKE $${idx} OR generic_name ILIKE $${idx} OR manufacturer ILIKE $${idx} OR COALESCE(sku, '') ILIKE $${idx})`
    );
    params.push(`%${filters.search.trim()}%`);
    idx += 1;
  }
  if (filters?.manufacturer?.trim()) {
    where.push(`manufacturer = $${idx}`);
    params.push(filters.manufacturer.trim());
    idx += 1;
  }
  if (filters?.visibility === "public") {
    where.push("is_public = TRUE");
  } else if (filters?.visibility === "hidden") {
    where.push("is_public = FALSE");
  }

  const sql = `SELECT * FROM medicines ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY updated_at DESC, id DESC`;
  const { rows } = await dbQuery(sql, params);
  let mapped = rows.map((r) => normalizeMedicineRow(r, settings.low_stock_threshold));

  if (filters?.status) {
    mapped = mapped.filter((m) => m.stock_status === filters.status);
  }
  return mapped;
}

export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  const settings = await getStoreSettings();
  const [{ rows }, { rows: logRows }] = await Promise.all([
    dbQuery("SELECT * FROM medicines"),
    dbQuery("SELECT * FROM activity_logs ORDER BY created_at DESC, id DESC LIMIT 10"),
  ]);
  const all = rows.map((r) => normalizeMedicineRow(r, settings.low_stock_threshold));

  let inStock = 0;
  let lowStock = 0;
  let outOfStock = 0;
  let publicCount = 0;
  let hiddenCount = 0;

  const categoryMap = new Map<
    string,
    { category: string; inStock: number; lowStock: number; outOfStock: number }
  >();

  for (const m of all) {
    if (m.is_public === 1) publicCount += 1;
    else hiddenCount += 1;

    if (!categoryMap.has(m.category)) {
      categoryMap.set(m.category, {
        category: m.category,
        inStock: 0,
        lowStock: 0,
        outOfStock: 0,
      });
    }
    const bucket = categoryMap.get(m.category)!;

    if (m.stock_status === "In Stock") {
      inStock += 1;
      bucket.inStock += 1;
    } else if (m.stock_status === "Low Stock") {
      lowStock += 1;
      bucket.lowStock += 1;
    } else {
      outOfStock += 1;
      bucket.outOfStock += 1;
    }
  }

  const recentlyAdded = [...all]
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id)
    .slice(0, 6);

  const recentlyUpdated = [...all]
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at) || b.id - a.id)
    .slice(0, 6);

  const recentActivities: ActivityLog[] = logRows.map((l) => ({
    id: Number(l.id),
    user_id: l.user_id !== null ? Number(l.user_id) : null,
    user_name: String(l.user_name),
    action: String(l.action),
    entity_type: String(l.entity_type),
    entity_id: l.entity_id !== null ? Number(l.entity_id) : null,
    details: l.details ? String(l.details) : null,
    ip_address: l.ip_address ? String(l.ip_address) : null,
    created_at: toIso(l.created_at),
  }));

  return {
    total: all.length,
    inStock,
    lowStock,
    outOfStock,
    publicCount,
    hiddenCount,
    lowStockThreshold: settings.low_stock_threshold,
    categoryBreakdown: Array.from(categoryMap.values()).sort(
      (a, b) =>
        b.inStock + b.lowStock + b.outOfStock - (a.inStock + a.lowStock + a.outOfStock)
    ),
    recentlyAdded,
    recentlyUpdated,
    recentActivities,
  };
}
