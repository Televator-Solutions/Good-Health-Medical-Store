import type { Metadata } from "next";
import {
  Building2,
  Calendar,
  Clock,
  FileBadge2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { DocumentViewer } from "@/components/DocumentViewer";
import { ensureSamplesOnce, getLicences, getStoreSettings } from "@/lib/queries";
import {
  formatDate,
  safeHttpUrl,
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
    title: "About Store & Drug Licences",
    description: `Learn about ${settings.store_name}, proprietor details, registered business address, operating hours, and Form 20 & Form 21 retail drug licences.`,
    alternates: { canonical: `${base}/about` },
  };
}

export default async function AboutPage() {
  await ensureSamplesOnce();
  const [settings, licences] = await Promise.all([
    getStoreSettings(),
    getLicences(),
  ]);
  const telHref = `tel:${sanitizePhoneForLink(settings.phone)}`;
  const waHref = `https://wa.me/${sanitizeWhatsApp(settings.whatsapp_number)}`;
  const mapEmbed = safeMapEmbedUrl(settings.google_maps_embed_url);

  return (
    <div className="bg-white">
      {/* Page Hero */}
      <section className="bg-[#E8F5EF]/50 border-b border-[#C4E5D5]/60">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#087F5B]">
            Store Profile &amp; Compliance
          </p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-[#0B2545] sm:text-5xl">
            About {settings.store_name}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600 sm:text-lg">
            {settings.about_intro}
          </p>
        </div>
      </section>

      {/* Store Story & Visual */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-2 shadow-lg">
                <img
                  src="/images/store-interior.jpg"
                  alt={`Modern consultation counter inside ${settings.store_name}`}
                  width={1280}
                  height={720}
                  loading="lazy"
                  className="aspect-[16/10] w-full rounded-2xl object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-6">
              <h2 className="text-2xl font-extrabold text-[#0B2545] sm:text-3xl">
                Our History &amp; Commitment
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base whitespace-pre-line">
                {settings.about_history}
              </p>

              {/* Proprietor Card */}
              <div className="mt-8 rounded-2xl border border-[#C4E5D5] bg-[#E8F5EF]/50 p-6">
                <div className="flex items-start gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#087F5B] text-white">
                    <UserCheck className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
                      Proprietor Details
                    </p>
                    <h3 className="mt-1 text-xl font-bold text-[#0B2545]">
                      {settings.proprietor_name}
                    </h3>
                    {settings.proprietor_qualification ? (
                      <p className="text-sm font-medium text-[#066347]">
                        {settings.proprietor_qualification}
                      </p>
                    ) : null}
                    {settings.proprietor_bio ? (
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {settings.proprietor_bio}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Address, Contact, Operating Hours */}
      <section className="bg-[#F5F7F8] py-14 border-y border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 card-elevated">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5EF] text-[#087F5B]">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-bold text-[#0B2545]">
                Registered Business Address
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {settings.store_name}
                <br />
                {settings.address_line1}
                {settings.address_line2 ? (
                  <>
                    <br />
                    {settings.address_line2}
                  </>
                ) : null}
                <br />
                {settings.city}, {settings.state} – {settings.postal_code}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 card-elevated">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5EF] text-[#087F5B]">
                <Phone className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-bold text-[#0B2545]">
                Contact Information
              </h2>
              <div className="mt-2 space-y-2 text-sm text-slate-600">
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-[#087F5B]" aria-hidden="true" />
                  <a href={telHref} className="font-semibold text-[#0B2545] hover:text-[#087F5B]">
                    {settings.phone}
                  </a>
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-[#087F5B]" aria-hidden="true" />
                  <a href={`mailto:${settings.email}`} className="hover:text-[#087F5B] break-all">
                    {settings.email}
                  </a>
                </p>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-2 rounded-lg bg-[#087F5B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#066347]"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  WhatsApp Enquiry
                </a>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 card-elevated">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5EF] text-[#087F5B]">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-bold text-[#0B2545]">
                Store Operating Hours
              </h2>
              <p className="mt-2 text-base font-bold text-[#087F5B]">
                {settings.operating_hours}
              </p>
              {settings.opening_note ? (
                <p className="mt-1 text-sm text-slate-600">{settings.opening_note}</p>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* DRUG LICENCE SECTION */}
      <section id="licences" className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[#087F5B]">
              Regulatory Compliance
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0B2545]">
              Retail Drug Licence Details
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Official Form 20 and Form 21 licence details managed directly from our Admin
              Dashboard. Click &ldquo;View Document&rdquo; to preview or download the PDF.
            </p>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-2">
            {licences.map((lic) => (
              <article
                key={lic.id}
                className="flex flex-col rounded-3xl border border-slate-200 bg-white overflow-hidden card-elevated"
              >
                <div className="flex items-center justify-between gap-4 bg-[#0B2545] px-6 py-5 text-white">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#D4A94D]">
                      <FileBadge2 className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#C4E5D5]">
                        Retail Drug Licence
                      </p>
                      <h3 className="text-xl font-bold">{lic.form_type}</h3>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      lic.status === "Active"
                        ? "bg-[#087F5B] text-white"
                        : lic.status === "Renewal Pending"
                        ? "bg-amber-400 text-[#0B2545]"
                        : "bg-rose-500 text-white"
                    }`}
                  >
                    {lic.status}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <dl className="grid gap-4 sm:grid-cols-2 text-sm">
                    <div className="sm:col-span-2 rounded-xl bg-[#F5F7F8] px-4 py-3 border border-slate-200/70">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {lic.form_type} Licence Number
                      </dt>
                      <dd className="mt-1 font-mono text-base font-bold text-[#0B2545]">
                        {lic.licence_number}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Issuing Authority
                      </dt>
                      <dd className="mt-1 font-medium text-[#0B2545]">
                        {lic.issuing_authority}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-[#087F5B]" aria-hidden="true" />
                        Issue Date
                      </dt>
                      <dd className="mt-1 font-semibold text-[#0B2545]">
                        {formatDate(lic.issue_date)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#087F5B]" aria-hidden="true" />
                        Valid Upto / Expiry
                      </dt>
                      <dd className="mt-1 font-semibold text-[#0B2545]">
                        {formatDate(lic.expiry_date)}
                      </dd>
                    </div>
                  </dl>

                  {lic.notes ? (
                    <p className="mt-4 rounded-xl bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900 border border-amber-200/70">
                      {lic.notes}
                    </p>
                  ) : null}

                  {/* Preview box & Actions */}
                  <div className="mt-auto pt-6 border-t border-slate-100">
                    {lic.document_path ? (
                      <div className="space-y-4">
                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-[#F5F7F8] h-44 flex items-center justify-center">
                          {lic.document_mime === "application/pdf" ||
                          lic.document_path.endsWith(".pdf") ? (
                            <iframe
                              src={`${lic.document_path}#toolbar=0&navpanes=0&scrollbar=0`}
                              title={`${lic.form_type} preview`}
                              className="h-full w-full pointer-events-none"
                            />
                          ) : (
                            <img
                              src={lic.document_path}
                              alt={`${lic.form_type} document preview`}
                              loading="lazy"
                              className="h-full w-full object-contain"
                            />
                          )}
                        </div>
                        <DocumentViewer
                          title={`${lic.form_type} — ${lic.licence_number}`}
                          subtitle={lic.issuing_authority}
                          documentUrl={lic.document_path}
                          originalName={lic.document_original_name}
                          mime={lic.document_mime}
                        />
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Document copy pending upload from Admin Dashboard.
                      </p>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>

          {mapEmbed ? (
            <div className="mt-14 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-200 bg-[#F5F7F8] px-6 py-4">
                <MapPin className="h-5 w-5 text-[#087F5B]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#0B2545]">Store Location Map</h2>
              </div>
              <iframe
                title={`Location map of ${settings.store_name}`}
                src={mapEmbed}
                className="h-[340px] w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
