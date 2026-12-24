import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Clock,
  FileBadge2,
  MapPin,
  MessageCircle,
  PackageCheck,
  Phone,
  Pill,
  ShieldCheck,
  Stethoscope,
  Mail,
} from "lucide-react";
import { StockBadge } from "@/components/StockBadge";
import {
  ensureSamplesOnce,
  getFeaturedPublicMedicines,
  getLicences,
  getPrimaryPharmacist,
  getStoreSettings,
} from "@/lib/queries";
import {
  escapeJsonLd,
  formatCurrency,
  safeHttpUrl,
  safeImageSrc,
  safeMapEmbedUrl,
  sanitizePhoneForLink,
  sanitizeWhatsApp,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings();
  const base = (safeHttpUrl(settings.production_domain) || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
  return {
    title: `${settings.store_name} | ${settings.tagline}`,
    description: `${settings.store_name} — ${settings.operating_hours}. Licensed retail pharmacy offering genuine medicines, Form 20 & Form 21 compliance, and live medicine stock search.`,
    alternates: { canonical: `${base}/` },
    openGraph: {
      title: `${settings.store_name} | ${settings.tagline}`,
      description: settings.about_intro,
      type: "website",
      url: `${base}/`,
    },
  };
}

export default async function HomePage() {
  await ensureSamplesOnce();
  const [settings, featured, licences, pharmacist] = await Promise.all([
    getStoreSettings(),
    getFeaturedPublicMedicines(6),
    getLicences(),
    getPrimaryPharmacist(),
  ]);

  const telHref = `tel:${sanitizePhoneForLink(settings.phone)}`;
  const waHref = `https://wa.me/${sanitizeWhatsApp(settings.whatsapp_number)}?text=${encodeURIComponent(
    `Hello ${settings.store_name}, I would like to confirm medicine availability.`
  )}`;
  const mapEmbed = safeMapEmbedUrl(settings.google_maps_embed_url);
  const mapLink = safeHttpUrl(settings.google_maps_link);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Pharmacy",
    name: settings.store_name,
    description: settings.about_intro,
    telephone: settings.phone,
    email: settings.email,
    openingHours: "Mo-Su 00:00-23:59",
    address: {
      "@type": "PostalAddress",
      streetAddress: [settings.address_line1, settings.address_line2]
        .filter(Boolean)
        .join(", "),
      addressLocality: settings.city,
      addressRegion: settings.state,
      postalCode: settings.postal_code,
      addressCountry: "IN",
    },
    url: safeHttpUrl(settings.production_domain) || undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: escapeJsonLd(jsonLd) }}
      />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-[#E8F5EF]/55 border-b border-[#C4E5D5]/60">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#066347] shadow-sm ring-1 ring-[#087F5B]/20">
                <span className="inline-block h-2 w-2 rounded-full bg-[#087F5B]" aria-hidden="true" />
                Licensed Retail Pharmacy · {settings.operating_hours}
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-[#0B2545] sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
                Your Trusted Pharmacy,{" "}
                <span className="text-[#087F5B]">Available 24/7</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Genuine, properly stored medicines sourced through authorized
                distributors—backed by verified drug licences, a registered
                pharmacist, and up-to-date medicine stock information.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/medicines"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#087F5B] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#066347]"
                >
                  Explore Medicine Stock
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#store-info"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#0B2545]/20 bg-white px-6 py-3.5 text-sm font-bold text-[#0B2545] transition hover:border-[#087F5B] hover:text-[#087F5B]"
                >
                  Contact Pharmacy
                </a>
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[#C4E5D5] pt-6 text-sm text-slate-700">
                <span className="inline-flex items-center gap-2 font-medium">
                  <ShieldCheck className="h-4 w-4 text-[#087F5B]" aria-hidden="true" />
                  Form 20 &amp; 21 Licensed
                </span>
                {pharmacist ? (
                  <span className="inline-flex items-center gap-2 font-medium">
                    <Stethoscope className="h-4 w-4 text-[#087F5B]" aria-hidden="true" />
                    {pharmacist.qualification} Pharmacist
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-2 font-medium">
                  <Award className="h-4 w-4 text-[#D4A94D]" aria-hidden="true" />
                  100% Genuine Stock
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-xl lg:max-w-none">
                <div className="overflow-hidden rounded-3xl bg-white p-2 shadow-xl ring-1 ring-[#0B2545]/8">
                  <img
                    src="/images/hero-pharmacy.jpg"
                    alt={`Clean modern pharmacy counter and medicine shelves at ${settings.store_name}`}
                    width={1200}
                    height={900}
                    fetchPriority="high"
                    className="aspect-[4/3] w-full rounded-2xl object-cover"
                  />
                </div>
                <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:left-5 rounded-2xl bg-white px-5 py-3.5 shadow-lg ring-1 ring-slate-200/80 flex items-center gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8F5EF] text-[#087F5B]">
                    <Clock className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
                      Always Open
                    </p>
                    <p className="text-sm font-bold text-[#0B2545]">
                      {settings.operating_hours}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK INFORMATION CARDS */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Clock,
                title: "24/7 Availability",
                desc: "Round-the-clock pharmacy counter supporting urgent and routine medicine needs every day.",
              },
              {
                icon: ShieldCheck,
                title: "Licensed Pharmacy",
                desc: "Operating under Form 20 & Form 21 retail drug licences with downloadable verification documents.",
              },
              {
                icon: Stethoscope,
                title: "Qualified Pharmacist",
                desc: pharmacist
                  ? `Supervised by ${pharmacist.full_name} (${pharmacist.qualification}), Reg. ${pharmacist.registration_number}.`
                  : "Dispensing supervised by a state-registered D.Pharm pharmacist.",
              },
              {
                icon: PackageCheck,
                title: "Updated Medicine Stock",
                desc: "Search current availability status online by brand name, generic salt, or manufacturer.",
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="card-elevated card-elevated-hover rounded-2xl border border-slate-200/80 bg-white p-6"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E8F5EF] text-[#087F5B]">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h2 className="mt-5 text-lg font-bold text-[#0B2545]">
                    {card.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {card.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FEATURED MEDICINES */}
      <section className="bg-[#F5F7F8] py-16 sm:py-20 border-y border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#087F5B]">
                Live Inventory Highlights
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0B2545]">
                Featured Medicines
              </h2>
              <p className="mt-2 max-w-xl text-sm text-slate-600">
                Selected medicines from our database. Stock status updates automatically
                whenever our pharmacy team updates inventory.
              </p>
            </div>
            <Link
              href="/medicines"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B2545] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16365E] shrink-0"
            >
              View Full Stock
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((med) => {
              const imgSrc = safeImageSrc(med.image_path);
              return (
                <article
                  key={med.id}
                  className="card-elevated card-elevated-hover flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white"
                >
                  <div className="relative aspect-[16/10] bg-[#E8F5EF]/50 overflow-hidden">
                    {imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={med.name}
                        loading="lazy"
                        width={640}
                        height={400}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#087F5B]/40">
                        <Pill className="h-14 w-14" aria-hidden="true" />
                      </div>
                    )}
                    <div className="absolute right-3 top-3">
                      <StockBadge status={med.stock_status} />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#087F5B]">
                        {med.category}
                      </span>
                      {med.is_prescription_required ? (
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-[#0B2545] ring-1 ring-slate-200">
                          Rx
                        </span>
                      ) : null}
                    </div>
                    <h3 className="mt-1.5 text-lg font-bold text-[#0B2545]">
                      {med.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 line-clamp-1">
                      {med.manufacturer}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 line-clamp-1">
                      Salt: {med.generic_name}
                    </p>

                    <div className="mt-auto pt-4 flex items-center justify-between border-t border-slate-100">
                      <div>
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          MRP
                        </span>
                        <span className="text-lg font-extrabold text-[#0B2545]">
                          {formatCurrency(med.mrp)}
                        </span>
                      </div>
                      <Link
                        href={`/medicines?search=${encodeURIComponent(med.name)}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#E8F5EF] px-3.5 py-2 text-xs font-bold text-[#066347] transition hover:bg-[#087F5B] hover:text-white"
                      >
                        View Stock
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="mt-6 text-center text-xs text-slate-500">
            Stock status is indicative and may change quickly. Prescription-only (Rx) medicines
            are dispensed strictly against a valid registered medical practitioner&apos;s prescription.
          </p>
        </div>
      </section>

      {/* QUICK ACCESS SECTION */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-[#087F5B]">
              Transparency &amp; Verification
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0B2545]">
              Verify Credentials &amp; Availability
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <Link
              href="/about#licences"
              className="card-elevated card-elevated-hover group flex flex-col rounded-2xl border border-slate-200 bg-white p-7"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0B2545] text-[#D4A94D]">
                <FileBadge2 className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-xl font-bold text-[#0B2545] group-hover:text-[#087F5B] transition">
                Drug Licence Details
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Inspect Form 20 &amp; Form 21 licence numbers, validity dates, issuing
                authority, and preview or download verified PDFs.
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#087F5B]">
                View {licences.length} Licence Record(s)
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>

            <Link
              href="/pharmacist"
              className="card-elevated card-elevated-hover group flex flex-col rounded-2xl border border-slate-200 bg-white p-7"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#087F5B] text-white">
                <Stethoscope className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-xl font-bold text-[#0B2545] group-hover:text-[#087F5B] transition">
                Registered Pharmacist
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Meet our qualified D.Pharm pharmacist, review UPPC registration details,
                and verify the uploaded registration certificate.
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#087F5B]">
                View Pharmacist Profile
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>

            <Link
              href="/medicines"
              className="card-elevated card-elevated-hover group flex flex-col rounded-2xl border border-slate-200 bg-white p-7"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E8F5EF] text-[#087F5B]">
                <Pill className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-xl font-bold text-[#0B2545] group-hover:text-[#087F5B] transition">
                Medicine Inventory
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Search instantly by medicine name, generic salt composition, or
                manufacturer with real-time availability badges.
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#087F5B]">
                Search Medicine Stock
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* STORE INFORMATION & MAP */}
      <section
        id="store-info"
        className="bg-[#F5F7F8] py-16 sm:py-20 border-t border-slate-200/70"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl bg-white p-7 sm:p-8 border border-slate-200/80 card-elevated">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#087F5B]">
                  Visit Our Pharmacy
                </p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
                  Store Information
                </h2>

                <ul className="mt-7 space-y-5 text-sm">
                  <li className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F5EF] text-[#087F5B]">
                      <Clock className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-bold text-[#0B2545]">Operating Hours</p>
                      <p className="text-slate-600">{settings.operating_hours}</p>
                      {settings.opening_note ? (
                        <p className="text-xs text-slate-500 mt-0.5">{settings.opening_note}</p>
                      ) : null}
                    </div>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F5EF] text-[#087F5B]">
                      <MapPin className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-bold text-[#0B2545]">Registered Address</p>
                      <p className="text-slate-600">
                        {settings.address_line1}
                        {settings.address_line2 ? `, ${settings.address_line2}` : ""}
                        <br />
                        {settings.city}, {settings.state} – {settings.postal_code}
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F5EF] text-[#087F5B]">
                      <Phone className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-bold text-[#0B2545]">Phone &amp; WhatsApp</p>
                      <a href={telHref} className="text-[#087F5B] font-semibold hover:underline">
                        {settings.phone}
                      </a>
                    </div>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F5EF] text-[#087F5B]">
                      <Mail className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-bold text-[#0B2545]">Email</p>
                      <a
                        href={`mailto:${settings.email}`}
                        className="text-slate-600 hover:text-[#087F5B] break-all"
                      >
                        {settings.email}
                      </a>
                    </div>
                  </li>
                </ul>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#066347]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp Store
                </a>
                {mapLink ? (
                  <a
                    href={mapLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-[#0B2545] transition hover:border-[#087F5B] hover:text-[#087F5B]"
                  >
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    Open in Maps
                  </a>
                ) : null}
              </div>
            </div>

            <div className="lg:col-span-7 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm min-h-[340px]">
              {mapEmbed ? (
                <iframe
                  title={`Map location of ${settings.store_name}`}
                  src={mapEmbed}
                  className="h-full min-h-[340px] w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              ) : (
                <div className="flex h-full min-h-[340px] flex-col items-center justify-center p-8 text-center text-slate-500">
                  <MapPin className="h-10 w-10 text-[#087F5B]" aria-hidden="true" />
                  <p className="mt-3 font-semibold text-[#0B2545]">Map location not configured yet</p>
                  <p className="mt-1 text-xs">Add your Google Maps embed URL from the Admin Dashboard.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
