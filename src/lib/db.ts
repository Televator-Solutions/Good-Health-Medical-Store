import { Pool, type QueryResultRow } from "pg";
import { hashPassword } from "./security";

const globalPg = globalThis as typeof globalThis & {
  __ghmsPgPool?: Pool;
  __ghmsPgReadyPromise?: Promise<void>;
};

function getConnectionString(): string {
  const url =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.NEON_DATABASE_URL ||
    "";
  if (!url) {
    throw new Error(
      "Missing PostgreSQL connection string. Set DATABASE_URL (or POSTGRES_URL) in Vercel Environment Variables / .env.local."
    );
  }
  if (!/^postgres(ql)?:\/\//i.test(url.trim())) {
    throw new Error(
      "Invalid DATABASE_URL: must start with postgresql:// (not https://). In Supabase, click 'Connect' -> 'Session pooler' and copy the postgresql:// URI."
    );
  }
  return url.trim();
}

export function getPool(): Pool {
  if (globalPg.__ghmsPgPool) {
    return globalPg.__ghmsPgPool;
  }
  const connectionString = getConnectionString();
  const isLocal =
    connectionString.includes("localhost") || connectionString.includes("127.0.0.1");

  const pool = new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });

  globalPg.__ghmsPgPool = pool;
  return pool;
}

async function initSchemaAndSeed(pool: Pool): Promise<void> {
  const ddlStatements = [
    `CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email VARCHAR(255) NOT NULL UNIQUE,
      name VARCHAR(150) NOT NULL,
      role VARCHAR(20) NOT NULL CHECK (role IN ('super_admin', 'admin', 'staff')) DEFAULT 'admin',
      password_hash VARCHAR(255) NOT NULL,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_login_at TIMESTAMPTZ NULL
    )`,
    `CREATE TABLE IF NOT EXISTS sessions (
      id VARCHAR(128) PRIMARY KEY,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      csrf_token VARCHAR(128) NOT NULL,
      ip_address VARCHAR(64) NULL,
      user_agent VARCHAR(512) NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS store_settings (
      id INT PRIMARY KEY CHECK (id = 1),
      store_name VARCHAR(200) NOT NULL,
      tagline VARCHAR(255) NOT NULL,
      about_intro TEXT NOT NULL,
      about_history TEXT NOT NULL,
      proprietor_name VARCHAR(150) NOT NULL,
      proprietor_qualification VARCHAR(150) NOT NULL DEFAULT '',
      proprietor_bio TEXT NOT NULL DEFAULT '',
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
      logo_path TEXT NULL,
      facebook_url VARCHAR(512) NULL,
      instagram_url VARCHAR(512) NULL,
      twitter_url VARCHAR(512) NULL,
      show_ptr_public BOOLEAN NOT NULL DEFAULT FALSE,
      show_ptc_public BOOLEAN NOT NULL DEFAULT FALSE,
      low_stock_threshold INT NOT NULL DEFAULT 10,
      production_domain VARCHAR(255) NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS licences (
      id SERIAL PRIMARY KEY,
      form_type VARCHAR(40) NOT NULL,
      licence_number VARCHAR(120) NOT NULL,
      issuing_authority VARCHAR(255) NOT NULL,
      issue_date DATE NOT NULL,
      expiry_date DATE NOT NULL,
      status VARCHAR(30) NOT NULL CHECK (status IN ('Active', 'Renewal Pending', 'Expired')) DEFAULT 'Active',
      document_path TEXT NULL,
      document_original_name VARCHAR(255) NULL,
      document_mime VARCHAR(120) NULL,
      notes TEXT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS pharmacists (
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
      photo_path TEXT NULL,
      certificate_path TEXT NULL,
      certificate_original_name VARCHAR(255) NULL,
      certificate_mime VARCHAR(120) NULL,
      is_primary BOOLEAN NOT NULL DEFAULT TRUE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS medicines (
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
      image_path TEXT NULL,
      description TEXT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE INDEX IF NOT EXISTS idx_medicines_name ON medicines(name)`,
    `CREATE INDEX IF NOT EXISTS idx_medicines_generic ON medicines(generic_name)`,
    `CREATE INDEX IF NOT EXISTS idx_medicines_manufacturer ON medicines(manufacturer)`,
    `CREATE INDEX IF NOT EXISTS idx_medicines_public ON medicines(is_public, is_featured)`,
    `CREATE TABLE IF NOT EXISTS activity_logs (
      id SERIAL PRIMARY KEY,
      user_id INT REFERENCES users(id) ON DELETE SET NULL,
      user_name VARCHAR(150) NOT NULL,
      action VARCHAR(100) NOT NULL,
      entity_type VARCHAR(80) NOT NULL,
      entity_id INT NULL,
      details TEXT NULL,
      ip_address VARCHAR(64) NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
  ];

  for (const stmt of ddlStatements) {
    await pool.query(stmt);
  }

  // Seed initial admin account
  const { rows: uRows } = await pool.query<{ count: string }>("SELECT COUNT(*)::text AS count FROM users");
  if (Number(uRows[0]?.count || 0) === 0) {
    const email = (process.env.ADMIN_EMAIL || "admin@goodhealthmedical.local").trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || "ChangeMe!2026Pharmacy";
    const name = (process.env.ADMIN_NAME || "Store Administrator").trim();
    await pool.query(
      `INSERT INTO users (email, name, role, password_hash, is_active)
       VALUES ($1, $2, 'super_admin', $3, TRUE)
       ON CONFLICT (email) DO NOTHING`,
      [email, name, hashPassword(password)]
    );
  }

  // Seed store settings
  const { rows: sRows } = await pool.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM store_settings"
  );
  if (Number(sRows[0]?.count || 0) === 0) {
    const defaultDomain = (
      process.env.SITE_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : "http://localhost:3000")
    ).replace(/\/+$/, "");

    await pool.query(
      `INSERT INTO store_settings (
        id, store_name, tagline, about_intro, about_history,
        proprietor_name, proprietor_qualification, proprietor_bio,
        address_line1, address_line2, city, state, postal_code,
        phone, whatsapp_number, email, operating_hours, opening_note,
        google_maps_embed_url, google_maps_link, logo_path,
        facebook_url, instagram_url, twitter_url,
        show_ptr_public, show_ptc_public, low_stock_threshold, production_domain
      ) VALUES (
        1, $1, $2, $3, $4,
        $5, $6, $7,
        $8, $9, $10, $11, $12,
        $13, $14, $15, $16, $17,
        $18, $19, NULL,
        NULL, NULL, NULL,
        FALSE, FALSE, 10, $20
      ) ON CONFLICT (id) DO NOTHING`,
      [
        "Good Health Medical Store",
        "Your Trusted Pharmacy, Available 24/7",
        "Good Health Medical Store is a licensed retail pharmacy committed to delivering genuine, properly stored medicines and transparent pharmaceutical care around the clock. Placeholder profile details are editable anytime from the Admin Dashboard.",
        "Established as a dependable neighbourhood pharmacy, Good Health Medical Store serves patients, families, and clinics with round-the-clock availability. Every batch is sourced strictly through authorized pharmaceutical distributors and maintained under strict temperature and expiry-monitoring standards. Update this store history with your verified milestones from Store Profile Management.",
        "Rajesh Verma (Sample Placeholder)",
        "Proprietor & Retail Pharmacy Director",
        "Overseeing ethical pharmacy operations, cold-chain compliance, and direct sourcing from authorized stockists to ensure every medicine dispensed is authentic and properly stored.",
        "12, Sanjay Place Commercial Complex",
        "Near District Hospital Road (Sample Address)",
        "Agra",
        "Uttar Pradesh",
        "282002",
        "+91 98765 43210",
        "919876543210",
        "care@goodhealthmedical.example.com",
        "Open 24 Hours, 7 Days a Week",
        "Including Sundays & Public Holidays",
        "https://www.google.com/maps?q=Sanjay+Place,+Agra,+Uttar+Pradesh&output=embed",
        "https://www.google.com/maps/search/?api=1&query=Sanjay+Place+Agra+Uttar+Pradesh",
        defaultDomain,
      ]
    );
  }

  // Seed Form 20 & Form 21 licences pointing to static /samples/*.pdf
  const { rows: lRows } = await pool.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM licences"
  );
  if (Number(lRows[0]?.count || 0) === 0) {
    await pool.query(
      `INSERT INTO licences (
        form_type, licence_number, issuing_authority, issue_date, expiry_date,
        status, document_path, document_original_name, document_mime, notes
      ) VALUES
      (
        'Form 20', 'UP-AGR-20-2024-001234',
        'Drugs Licensing Authority, Food Safety & Drug Administration, Uttar Pradesh',
        '2024-01-15', '2029-01-14', 'Active',
        '/samples/sample-form-20.pdf', 'sample-form-20.pdf', 'application/pdf',
        'Placeholder record — replace with verified Form 20 licence details and scanned PDF from Admin Dashboard.'
      ),
      (
        'Form 21', 'UP-AGR-21-2024-001235',
        'Drugs Licensing Authority, Food Safety & Drug Administration, Uttar Pradesh',
        '2024-01-15', '2029-01-14', 'Active',
        '/samples/sample-form-21.pdf', 'sample-form-21.pdf', 'application/pdf',
        'Placeholder record covering Schedule C & C(1) biological products — replace with verified document from Admin Dashboard.'
      )`
    );
  }

  // Seed Pharmacist
  const { rows: pRows } = await pool.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM pharmacists"
  );
  if (Number(pRows[0]?.count || 0) === 0) {
    await pool.query(
      `INSERT INTO pharmacists (
        full_name, qualification, registration_number, registration_body,
        registration_date, registration_valid_upto, appointment_details,
        experience_years, bio, photo_path, certificate_path,
        certificate_original_name, certificate_mime, is_primary
      ) VALUES (
        $1, $2, $3, $4,
        $5, $6, $7,
        $8, $9, $10, $11,
        $12, $13, TRUE
      )`,
      [
        "Rakesh Kumar Sharma",
        "D.Pharm",
        "UPPC-78452",
        "Uttar Pradesh Pharmacy Council (UPPC)",
        "2018-08-10",
        "2028-12-31",
        "Appointed Full-Time Registered Pharmacist-in-Charge, Good Health Medical Store (Effective: 01 Feb 2024). Placeholder details — update from Admin Dashboard.",
        7,
        "Qualified Diploma in Pharmacy (D.Pharm) professional registered with the Uttar Pradesh Pharmacy Council. Committed to accurate prescription dispensing, cold-chain storage monitoring, batch-expiry verification, and guiding patients clearly on label usage strictly as prescribed by licensed physicians.",
        "/images/pharmacist-portrait.jpg",
        "/samples/sample-uppc-certificate.pdf",
        "sample-uppc-certificate.pdf",
        "application/pdf",
      ]
    );
  }

  // Seed 24 medicines
  const { rows: mRows } = await pool.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM medicines"
  );
  if (Number(mRows[0]?.count || 0) === 0) {
    const seedMeds: Array<
      [string, string, string, string, string, string, number, number, number, number, boolean, boolean, string, string]
    > = [
      ["GHM-001", "Dolo 650 Tablet", "Paracetamol (650mg)", "Micro Labs Ltd", "Analgesics & Fever", "Strip of 15 Tablets", 33.8, 24.1, 27.0, 145, false, true, "/images/medicine-tablets.jpg", "Commonly stocked analgesic and antipyretic tablet pack."],
      ["GHM-002", "Augmentin 625 Duo Tablet", "Amoxycillin (500mg) + Clavulanic Acid (125mg)", "GlaxoSmithKline Pharmaceuticals", "Antibiotics", "Strip of 10 Tablets", 223.4, 159.5, 178.7, 8, true, true, "/images/medicine-tablets.jpg", "Schedule H prescription antibiotic — dispensed only against a valid prescription."],
      ["GHM-003", "Pan-D Capsule PR", "Pantoprazole (40mg) + Domperidone (30mg)", "Alkem Laboratories Ltd", "Gastrointestinal", "Strip of 15 Capsules", 218.0, 155.7, 174.4, 62, true, true, "/images/medicine-capsules.jpg", "Sustained-release gastrointestinal capsule formulation."],
      ["GHM-004", "Telma 40 Tablet", "Telmisartan (40mg)", "Glenmark Pharmaceuticals", "Cardiac & Blood Pressure", "Strip of 30 Tablets", 232.0, 165.7, 185.6, 40, true, true, "/images/medicine-tablets.jpg", "Prescription blood pressure management tablet pack."],
      ["GHM-005", "Glycomet-GP 1 Tablet PR", "Glimepiride (1mg) + Metformin (500mg)", "USV Pvt Ltd", "Diabetes Care", "Strip of 15 Tablets", 158.0, 112.8, 126.4, 7, true, true, "/images/medicine-tablets.jpg", "Prescription diabetes management formulation."],
      ["GHM-006", "Ascoril LS Syrup", "Ambroxol + Levosalbutamol + Guaifenesin", "Glenmark Pharmaceuticals", "Respiratory & Allergy", "Bottle of 100 ml", 136.0, 97.1, 108.8, 34, true, true, "/images/medicine-syrup.jpg", "Prescription cough & respiratory expectorant syrup."],
      ["GHM-007", "Shelcal 500 Tablet", "Calcium (500mg) + Vitamin D3 (250 IU)", "Torrent Pharmaceuticals", "Vitamins & Supplements", "Strip of 15 Tablets", 144.0, 102.8, 115.2, 88, false, true, "/images/medicine-capsules.jpg", "Daily calcium and Vitamin D3 nutritional supplement."],
      ["GHM-008", "Becosules Capsules", "Vitamin B-Complex + Vitamin C", "Pfizer Ltd", "Vitamins & Supplements", "Strip of 20 Capsules", 56.5, 40.3, 45.2, 120, false, false, "/images/medicine-capsules.jpg", "Multivitamin B-complex with Vitamin C capsules."],
      ["GHM-009", "Montair LC Tablet", "Montelukast (10mg) + Levocetirizine (5mg)", "Cipla Ltd", "Respiratory & Allergy", "Strip of 15 Tablets", 315.0, 225.0, 252.0, 26, true, false, "/images/medicine-tablets.jpg", "Prescription anti-allergic combination tablets."],
      ["GHM-010", "Ecosprin 75 Tablet", "Aspirin (75mg)", "USV Pvt Ltd", "Cardiac & Blood Pressure", "Strip of 14 Tablets", 5.8, 4.1, 4.65, 200, true, false, "/images/medicine-tablets.jpg", "Low-dose gastro-resistant aspirin tablets."],
      ["GHM-011", "Azee 500 Tablet", "Azithromycin (500mg)", "Cipla Ltd", "Antibiotics", "Strip of 5 Tablets", 131.5, 93.9, 105.2, 0, true, false, "/images/medicine-tablets.jpg", "Schedule H macrolide antibiotic — valid prescription required."],
      ["GHM-012", "Digene Gel Mint", "Aluminium Hydroxide + Magnesium Hydroxide + Simethicone", "Abbott Healthcare", "Gastrointestinal", "Bottle of 200 ml", 172.0, 122.8, 137.6, 18, false, false, "/images/medicine-syrup.jpg", "Antacid liquid suspension in mint flavour."],
      ["GHM-013", "Calpol 250 Paediatric Suspension", "Paracetamol (250mg/5ml)", "GlaxoSmithKline Pharmaceuticals", "Pediatric Care", "Bottle of 60 ml", 49.5, 35.3, 39.6, 6, false, false, "/images/medicine-syrup.jpg", "Paediatric suspension bottle; verify dosing strictly with a physician."],
      ["GHM-014", "Betadine 2% Gargle Mint", "Povidone-Iodine (2% w/v)", "Win-Medicare Pvt Ltd", "Medical Devices & First Aid", "Bottle of 100 ml", 198.0, 141.4, 158.4, 22, false, false, "/images/medicine-syrup.jpg", "Antiseptic mouthwash and gargle solution."],
      ["GHM-015", "Neurobion Forte Tablet", "Vitamin B1 + B2 + B3 + B5 + B6 + B12", "Procter & Gamble Health", "Vitamins & Supplements", "Strip of 30 Tablets", 42.6, 30.4, 34.1, 95, false, false, "/images/medicine-capsules.jpg", "Vitamin B supplement pack."],
      ["GHM-016", "Rosuvas 10 Tablet", "Rosuvastatin (10mg)", "Sun Pharmaceutical Industries", "Cardiac & Blood Pressure", "Strip of 15 Tablets", 268.0, 191.4, 214.4, 0, true, false, "/images/medicine-tablets.jpg", "Prescription lipid-lowering tablet strip."],
      ["GHM-017", "Volini Pain Relief Gel", "Diclofenac + Linseed Oil + Methyl Salicylate + Menthol", "Sun Pharmaceutical Industries", "Orthopedic & Pain Relief", "Tube of 30 g", 135.0, 96.4, 108.0, 38, false, false, "/images/medicine-tablets.jpg", "Topical pain relief gel tube."],
      ["GHM-018", "Refresh Tears Eye Drops", "Carboxymethylcellulose Sodium (0.5% w/v)", "Allergan India Pvt Ltd", "Eye & Ear Care", "Bottle of 10 ml", 159.0, 113.5, 127.2, 9, false, false, "/images/medicine-syrup.jpg", "Lubricating eye drops sterile bottle."],
      ["GHM-019", "Allegra 120 Tablet", "Fexofenadine (120mg)", "Sanofi India Ltd", "Respiratory & Allergy", "Strip of 10 Tablets", 242.0, 172.8, 193.6, 27, true, false, "/images/medicine-tablets.jpg", "Non-drowsy prescription antihistamine strip."],
      ["GHM-020", "Jardiance 10 Tablet", "Empagliflozin (10mg)", "Boehringer Ingelheim India", "Diabetes Care", "Strip of 10 Tablets", 612.0, 437.1, 489.6, 4, true, false, "/images/medicine-tablets.jpg", "Prescription SGLT2 inhibitor formulation."],
      ["GHM-021", "ORS Electral Powder", "Oral Rehydration Salts (WHO Formula)", "FDC Limited", "Gastrointestinal", "Sachet of 21.8 g", 23.5, 16.8, 18.8, 180, false, true, "/images/medicine-capsules.jpg", "Standard WHO-formula oral rehydration sachet."],
      ["GHM-022", "Candid Dusting Powder", "Clotrimazole (1% w/w)", "Glenmark Pharmaceuticals", "Dermatology & Skin Care", "Container of 100 g", 142.0, 101.4, 113.6, 16, false, false, "/images/medicine-capsules.jpg", "Antifungal dusting powder container."],
      ["GHM-023", "Zerodol-SP Tablet", "Aceclofenac + Paracetamol + Serratiopeptidase", "Ipca Laboratories Ltd", "Orthopedic & Pain Relief", "Strip of 10 Tablets", 136.0, 97.1, 108.8, 52, true, false, "/images/medicine-tablets.jpg", "Prescription anti-inflammatory analgesic strip."],
      ["GHM-024", "Digital Clinical Thermometer", "Medical Grade Digital Sensor", "Dr. Morepen", "Medical Devices & First Aid", "1 Unit", 240.0, 171.4, 192.0, 15, false, false, "/images/medicine-capsules.jpg", "Fast-readout digital clinical thermometer."],
    ];

    for (const row of seedMeds) {
      await pool.query(
        `INSERT INTO medicines (
          sku, name, generic_name, manufacturer, category, pack_size,
          mrp, ptr, ptc, quantity, is_prescription_required, is_featured, is_public,
          image_path, description
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,TRUE,$13,$14)
        ON CONFLICT (sku) DO NOTHING`,
        row
      );
    }

    await pool.query(
      `INSERT INTO activity_logs (user_id, user_name, action, entity_type, details)
       VALUES (NULL, 'System Setup', 'SEED_INITIALIZED', 'system',
       'Initial placeholder pharmacy profile, Form 20/21 licences, pharmacist profile, and 24 sample medicines created.')`
    );
  }
}

export async function ensureDbReady(): Promise<Pool> {
  const pool = getPool();
  if (!globalPg.__ghmsPgReadyPromise) {
    globalPg.__ghmsPgReadyPromise = initSchemaAndSeed(pool).catch((err) => {
      globalPg.__ghmsPgReadyPromise = undefined;
      throw err;
    });
  }
  await globalPg.__ghmsPgReadyPromise;
  return pool;
}

export async function dbQuery<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params: unknown[] = []
): Promise<{ rows: T[]; rowCount: number }> {
  const pool = await ensureDbReady();
  const result = await pool.query<T>(sql, params);
  return { rows: result.rows, rowCount: result.rowCount ?? 0 };
}

export async function logActivity(params: {
  userId: number | null;
  userName: string;
  action: string;
  entityType: string;
  entityId?: number | null;
  details?: string | null;
  ipAddress?: string | null;
}): Promise<void> {
  try {
    await dbQuery(
      `INSERT INTO activity_logs (user_id, user_name, action, entity_type, entity_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        params.userId,
        params.userName,
        params.action,
        params.entityType,
        params.entityId ?? null,
        params.details ?? null,
        params.ipAddress ?? null,
      ]
    );
  } catch {
    // Do not break user operation if audit log fails
  }
}
