export type UserRole = "super_admin" | "admin" | "staff";

export type StockStatus = "In Stock" | "Low Stock" | "Out of Stock";

export type LicenceStatus = "Active" | "Renewal Pending" | "Expired";

export interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  is_active: number;
  created_at: string;
  last_login_at: string | null;
}

export interface SessionContext {
  sessionId: string;
  user: AdminUser;
  csrfToken: string;
}

export interface StoreSettings {
  id: number;
  store_name: string;
  tagline: string;
  about_intro: string;
  about_history: string;
  proprietor_name: string;
  proprietor_qualification: string;
  proprietor_bio: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  phone: string;
  whatsapp_number: string;
  email: string;
  operating_hours: string;
  opening_note: string | null;
  google_maps_embed_url: string | null;
  google_maps_link: string | null;
  logo_path: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  twitter_url: string | null;
  show_ptr_public: number;
  show_ptc_public: number;
  low_stock_threshold: number;
  production_domain: string;
  updated_at: string;
}

export interface Licence {
  id: number;
  form_type: string;
  licence_number: string;
  issuing_authority: string;
  issue_date: string;
  expiry_date: string;
  status: LicenceStatus;
  document_path: string | null;
  document_original_name: string | null;
  document_mime: string | null;
  notes: string | null;
  updated_at: string;
}

export interface Pharmacist {
  id: number;
  full_name: string;
  qualification: string;
  registration_number: string;
  registration_body: string;
  registration_date: string;
  registration_valid_upto: string | null;
  appointment_details: string;
  experience_years: number;
  bio: string;
  photo_path: string | null;
  certificate_path: string | null;
  certificate_original_name: string | null;
  certificate_mime: string | null;
  is_primary: number;
  updated_at: string;
}

export interface MedicineAdmin {
  id: number;
  sku: string | null;
  name: string;
  generic_name: string;
  manufacturer: string;
  category: string;
  pack_size: string | null;
  mrp: number;
  ptr: number | null;
  ptc: number | null;
  quantity: number;
  low_stock_threshold_override: number | null;
  is_prescription_required: number;
  is_featured: number;
  is_public: number;
  image_path: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
  stock_status: StockStatus;
}

/**
 * Public-facing medicine shape.
 * Intentionally omits exact `quantity` and conditionally exposes `ptr`/`ptc`
 * only when enabled by Admin in `store_settings`.
 */
export interface MedicinePublic {
  id: number;
  name: string;
  generic_name: string;
  manufacturer: string;
  category: string;
  pack_size: string | null;
  mrp: number;
  ptr?: number | null;
  ptc?: number | null;
  stock_status: StockStatus;
  is_prescription_required: boolean;
  is_featured: boolean;
  image_path: string | null;
  description: string | null;
  updated_at: string;
}

export interface ActivityLog {
  id: number;
  user_id: number | null;
  user_name: string;
  action: string;
  entity_type: string;
  entity_id: number | null;
  details: string | null;
  ip_address: string | null;
  created_at: string;
}

export interface DashboardMetrics {
  total: number;
  inStock: number;
  lowStock: number;
  outOfStock: number;
  publicCount: number;
  hiddenCount: number;
  lowStockThreshold: number;
  categoryBreakdown: { category: string; inStock: number; lowStock: number; outOfStock: number }[];
  recentlyAdded: MedicineAdmin[];
  recentlyUpdated: MedicineAdmin[];
  recentActivities: ActivityLog[];
}
