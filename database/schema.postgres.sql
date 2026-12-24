-- Good Health Medical Store — PostgreSQL 15+ Production Reference Schema
-- Matches the SQLite schema implemented in src/lib/db.ts

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('super_admin', 'admin', 'staff')) DEFAULT 'admin',
  password_hash VARCHAR(255) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login_at TIMESTAMPTZ NULL
);

CREATE TABLE sessions (
  id VARCHAR(128) PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf_token VARCHAR(128) NOT NULL,
  ip_address VARCHAR(64) NULL,
  user_agent VARCHAR(512) NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE store_settings (
  id INT PRIMARY KEY CHECK (id = 1),
  store_name VARCHAR(200) NOT NULL,
  tagline VARCHAR(255) NOT NULL,
  about_intro TEXT NOT NULL,
  about_history TEXT NOT NULL,
  proprietor_name VARCHAR(150) NOT NULL,
  proprietor_qualification VARCHAR(150) NOT NULL,
  proprietor_bio TEXT NOT NULL,
  address_line1 VARCHAR(255) NOT NULL,
  address_line2 VARCHAR(255) NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  postal_code VARCHAR(20) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  whatsapp_number VARCHAR(40) NOT NULL,
  email VARCHAR(255) NOT NULL,
  operating_hours VARCHAR(255) NOT NULL,
  opening_note VARCHAR(255) NULL,
  google_maps_embed_url TEXT NULL,
  google_maps_link TEXT NULL,
  logo_path VARCHAR(512) NULL,
  facebook_url VARCHAR(512) NULL,
  instagram_url VARCHAR(512) NULL,
  twitter_url VARCHAR(512) NULL,
  show_ptr_public BOOLEAN NOT NULL DEFAULT FALSE,
  show_ptc_public BOOLEAN NOT NULL DEFAULT FALSE,
  low_stock_threshold INT NOT NULL DEFAULT 10,
  production_domain VARCHAR(255) NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE licences (
  id SERIAL PRIMARY KEY,
  form_type VARCHAR(40) NOT NULL,
  licence_number VARCHAR(120) NOT NULL,
  issuing_authority VARCHAR(255) NOT NULL,
  issue_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  status VARCHAR(30) NOT NULL CHECK (status IN ('Active', 'Renewal Pending', 'Expired')) DEFAULT 'Active',
  document_path VARCHAR(512) NULL,
  document_original_name VARCHAR(255) NULL,
  document_mime VARCHAR(120) NULL,
  notes TEXT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE pharmacists (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  qualification VARCHAR(150) NOT NULL,
  registration_number VARCHAR(120) NOT NULL,
  registration_body VARCHAR(255) NOT NULL,
  registration_date DATE NOT NULL,
  registration_valid_upto DATE NULL,
  appointment_details TEXT NOT NULL,
  experience_years INT NOT NULL DEFAULT 0,
  bio TEXT NOT NULL,
  photo_path VARCHAR(512) NULL,
  certificate_path VARCHAR(512) NULL,
  certificate_original_name VARCHAR(255) NULL,
  certificate_mime VARCHAR(120) NULL,
  is_primary BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE medicines (
  id SERIAL PRIMARY KEY,
  sku VARCHAR(80) UNIQUE,
  name VARCHAR(220) NOT NULL,
  generic_name VARCHAR(255) NOT NULL,
  manufacturer VARCHAR(200) NOT NULL,
  category VARCHAR(120) NOT NULL,
  pack_size VARCHAR(100) NULL,
  mrp NUMERIC(10,2) NOT NULL DEFAULT 0,
  ptr NUMERIC(10,2) NULL,
  ptc NUMERIC(10,2) NULL,
  quantity INT NOT NULL DEFAULT 0,
  low_stock_threshold_override INT NULL,
  is_prescription_required BOOLEAN NOT NULL DEFAULT FALSE,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  image_path VARCHAR(512) NULL,
  description TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_medicines_name ON medicines(name);
CREATE INDEX idx_medicines_generic ON medicines(generic_name);
CREATE INDEX idx_medicines_manufacturer ON medicines(manufacturer);
CREATE INDEX idx_medicines_public ON medicines(is_public, is_featured);

CREATE TABLE activity_logs (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE SET NULL,
  user_name VARCHAR(150) NOT NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id INT NULL,
  details TEXT NULL,
  ip_address VARCHAR(64) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
