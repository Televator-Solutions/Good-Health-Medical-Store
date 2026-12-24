# Good Health Medical Store — Pharmacy Website & Admin Dashboard

Full-stack, database-driven pharmacy website and separate Admin Dashboard built with **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS v4**, **PostgreSQL (`pg`)**, and **Vercel Blob (`@vercel/blob`)** — ready to deploy on **Vercel**.

## Brand Palette
- Emerald Green: `#087F5B`
- Deep Navy: `#0B2545`
- Pure White: `#FFFFFF`
- Soft Mint: `#E8F5EF`
- Light Grey: `#F5F7F8`
- Subtle Gold: `#D4A94D`

## Pages & Routes

### Public Website
- `/` — Home (Hero, Quick Info cards, Featured Medicines from DB, Store Information + Google Maps, Quick Access verification cards, Footer)
- `/about` — About Store (History, Proprietor, Address, Contact, Operating Hours, Form 20 & Form 21 Retail Drug Licences with PDF preview & download)
- `/pharmacist` — Registered Pharmacist (Photo, D.Pharm, UPPC Registration Number, appointment details, bio, Certificate Verification preview & PDF download)
- `/medicines` — Medicine Stock (Instant search by name/salt/manufacturer, filters, clear filters, responsive table & cards view, pagination, conditional PTR/PTC columns, Rx indicator, pharmacy disclaimer; exact stock quantities are never exposed publicly)
- `/sitemap.xml` & `/robots.txt` — Dynamically generated SEO files

### Separate Admin Dashboard
- `/admin/login` — Dedicated sign-in page (session cookie + rate limiting + CSRF protection)
- `/admin` — Dashboard (dynamic KPI cards, Recharts status distribution & category charts, recent updates, activity log)
- `/admin/medicines` — Full medicine CRUD, inline quick stock adjust, image upload, public visibility & featured toggles, per-medicine threshold override
- `/admin/bulk-upload` — Sample `.xlsx` template download, `.xlsx`/`.csv` upload & validation preview, duplicate detection, explicit overwrite confirmation, import report
- `/admin/store` — Store identity, proprietor, address, contact, Google Maps, logo upload, PTR/PTC public visibility toggles, low-stock threshold, production domain, JSON backup download, password change
- `/admin/licences` — Form 20 / Form 21 CRUD with PDF/JPG/PNG document upload, preview, replace, and delete confirmation
- `/admin/pharmacist` — Pharmacist profile, photo upload, UPPC registration details, certificate upload/preview/download
- `/admin/qr-code` — Counter QR generator pointing to `<production_domain>/medicines`, PNG download, printable branded A4 PDF poster

## Deploying to Vercel (Step-by-Step)

1. **Push `public_html` to GitHub** (or the full repo and set **Root Directory** to `public_html` in Vercel).
2. **Import project into Vercel** (`https://vercel.com/new`):
   - Framework Preset: `Next.js`
   - Root Directory: `public_html` (if pushing the parent folder)
3. **Add Storage in Vercel Project → Storage**:
   - **Neon Postgres** (or any PostgreSQL database) — automatically injects `DATABASE_URL` / `POSTGRES_URL`.
   - **Vercel Blob** — automatically injects `BLOB_READ_WRITE_TOKEN` for permanent cloud storage of uploaded logos, medicine photos, Form 20/21 PDFs, and pharmacist certificates.
4. **Set Environment Variables** (Settings → Environment Variables):
   - `DATABASE_URL` (set automatically if you attach Neon/Postgres in Vercel)
   - `BLOB_READ_WRITE_TOKEN` (set automatically if you attach Vercel Blob)
   - `SITE_URL` — your live domain (e.g. `https://goodhealthmedical.vercel.app`)
   - `ADMIN_NAME` — e.g. `Store Administrator`
   - `ADMIN_EMAIL` — your real admin email
   - `ADMIN_PASSWORD` — strong unique password (auto-seeded on first request)
5. **Deploy!** Schema tables, sample Form 20/21 PDFs (`/samples/*.pdf`), pharmacist placeholder profile, 24 sample medicines, and your initial admin user are automatically created on first visit (idempotent — never overwrites existing data).

## Reference SQL Schemas
- `database/schema.postgres.sql` (matches runtime `src/lib/db.ts`)
- `database/schema.mysql.sql` (optional MySQL reference)

## Local Development

```bash
npm install
# Copy .env.example to .env.local and add your PostgreSQL DATABASE_URL
npm run dev
```

*(When `BLOB_READ_WRITE_TOKEN` is unset locally, file uploads safely fall back to `./storage/uploads/`.)*

## Security Architecture
- Passwords hashed with `crypto.scryptSync` + 16-byte random salt, verified with `crypto.timingSafeEqual`.
- Random 256-bit session tokens stored as SHA-256 hashes in PostgreSQL; `HttpOnly`, `SameSite=Lax`, `Secure` cookies.
- CSRF token header check + `Origin`/`Host` validation on all mutating Admin API routes.
- Login sliding-window rate limiter.
- Parameterized PostgreSQL queries (`$1, $2, ...`) across all routes.
- Magic-byte file upload validation (PDF, JPG, PNG, WEBP).
- Public medicine endpoints never return exact stock quantities or disabled PTR/PTC values.
