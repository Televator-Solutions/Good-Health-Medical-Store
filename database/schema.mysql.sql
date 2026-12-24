-- Good Health Medical Store — MySQL 8+ Production Reference Schema
-- Matches the SQLite schema implemented in src/lib/db.ts

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  role ENUM('super_admin', 'admin', 'staff') NOT NULL DEFAULT 'admin',
  password_hash VARCHAR(255) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE sessions (
  id VARCHAR(128) PRIMARY KEY,
  user_id INT NOT NULL,
  csrf_token VARCHAR(128) NOT NULL,
  ip_address VARCHAR(64) NULL,
  user_agent VARCHAR(512) NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
  show_ptr_public TINYINT(1) NOT NULL DEFAULT 0,
  show_ptc_public TINYINT(1) NOT NULL DEFAULT 0,
  low_stock_threshold INT NOT NULL DEFAULT 10,
  production_domain VARCHAR(255) NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE licences (
  id INT AUTO_INCREMENT PRIMARY KEY,
  form_type VARCHAR(40) NOT NULL,
  licence_number VARCHAR(120) NOT NULL,
  issuing_authority VARCHAR(255) NOT NULL,
  issue_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  status ENUM('Active', 'Renewal Pending', 'Expired') NOT NULL DEFAULT 'Active',
  document_path VARCHAR(512) NULL,
  document_original_name VARCHAR(255) NULL,
  document_mime VARCHAR(120) NULL,
  notes TEXT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pharmacists (
  id INT AUTO_INCREMENT PRIMARY KEY,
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
  is_primary TINYINT(1) NOT NULL DEFAULT 1,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE medicines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sku VARCHAR(80) NULL UNIQUE,
  name VARCHAR(220) NOT NULL,
  generic_name VARCHAR(255) NOT NULL,
  manufacturer VARCHAR(200) NOT NULL,
  category VARCHAR(120) NOT NULL,
  pack_size VARCHAR(100) NULL,
  mrp DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  ptr DECIMAL(10,2) NULL,
  ptc DECIMAL(10,2) NULL,
  quantity INT NOT NULL DEFAULT 0,
  low_stock_threshold_override INT NULL,
  is_prescription_required TINYINT(1) NOT NULL DEFAULT 0,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_public TINYINT(1) NOT NULL DEFAULT 1,
  image_path VARCHAR(512) NULL,
  description TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_medicines_name (name),
  INDEX idx_medicines_generic (generic_name),
  INDEX idx_medicines_manufacturer (manufacturer),
  INDEX idx_medicines_public (is_public, is_featured)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE activity_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  user_name VARCHAR(150) NOT NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id INT NULL,
  details TEXT NULL,
  ip_address VARCHAR(64) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
