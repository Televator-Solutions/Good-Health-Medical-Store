import type { Metadata } from "next";
import {
  Award,
  BadgeCheck,
  BriefcaseMedical,
  Calendar,
  FileCheck2,
  ShieldCheck,
} from "lucide-react";
import { DocumentViewer } from "@/components/DocumentViewer";
import {
  ensureSamplesOnce,
  getPrimaryPharmacist,
  getStoreSettings,
} from "@/lib/queries";
import { formatDate, safeHttpUrl, safeImageSrc } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings();
  const base = (safeHttpUrl(settings.production_domain) || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
  return {
    title: "Registered Pharmacist Details",
    description: `Meet the qualified D.Pharm registered pharmacist at ${settings.store_name}. Verify UPPC registration number and download the registration certificate.`,
    alternates: { canonical: `${base}/pharmacist` },
  };
}

export default async function PharmacistPage() {
  await ensureSamplesOnce();
  const [settings, pharmacist] = await Promise.all([
    getStoreSettings(),
    getPrimaryPharmacist(),
  ]);
  const photoSrc = safeImageSrc(pharmacist?.photo_path) || "/images/pharmacist-portrait.jpg";

  return (
    <div className="bg-white">
      <section className="bg-[#E8F5EF]/50 border-b border-[#C4E5D5]/60">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#087F5B]">
            Qualified Supervision
          </p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-[#0B2545] sm:text-5xl">
            Registered Pharmacist
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Every prescription and medicine at {settings.store_name} is dispensed under the
            supervision of a state-registered pharmacy professional.
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {!pharmacist ? (
            <div className="rounded-3xl border border-slate-200 bg-[#F5F7F8] p-12 text-center">
              <p className="text-lg font-bold text-[#0B2545]">
                Pharmacist profile is being updated.
              </p>
              <p className="mt-2 text-sm text-slate-600">
                Please configure pharmacist details inside the Admin Dashboard.
              </p>
            </div>
          ) : (
            <div className="space-y-12">
              {/* Elegant Profile Card */}
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white card-elevated">
                <div className="grid lg:grid-cols-12">
                  <div className="lg:col-span-4 bg-[#E8F5EF]/60 p-6 sm:p-8 flex items-center justify-center border-b lg:border-b-0 lg:border-r border-[#C4E5D5]/60">
                    <div className="w-full max-w-xs overflow-hidden rounded-2xl bg-white p-2 shadow-md ring-1 ring-[#087F5B]/15">
                      <img
                        src={photoSrc}
                        alt={`Portrait of ${pharmacist.full_name}, Registered Pharmacist`}
                        width={600}
                        height={800}
                        fetchPriority="high"
                        className="aspect-[3/4] w-full rounded-xl object-cover object-top"
                      />
                    </div>
                  </div>

                  <div className="lg:col-span-8 p-7 sm:p-10 flex flex-col justify-center">
                    <div className="inline-flex w-fit items-center gap-2 rounded-full bg-[#E8F5EF] px-3.5 py-1 text-xs font-bold text-[#066347] ring-1 ring-[#087F5B]/20">
                      <BadgeCheck className="h-4 w-4 text-[#087F5B]" aria-hidden="true" />
                      Registered Pharmacist-in-Charge
                    </div>

                    <h2 className="mt-4 text-3xl font-extrabold text-[#0B2545] sm:text-4xl">
                      {pharmacist.full_name}
                    </h2>
                    <p className="mt-1.5 text-base font-semibold text-[#087F5B]">
                      {pharmacist.qualification} · {pharmacist.registration_body}
                    </p>

                    <p className="mt-5 text-sm leading-relaxed text-slate-600 sm:text-base">
                      {pharmacist.bio}
                    </p>

                    <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <div className="rounded-2xl bg-[#F5F7F8] p-4 border border-slate-200/70">
                        <dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                          <ShieldCheck className="h-3.5 w-3.5 text-[#087F5B]" aria-hidden="true" />
                          UPPC Reg. Number
                        </dt>
                        <dd className="mt-1.5 font-mono text-lg font-extrabold text-[#0B2545]">
                          {pharmacist.registration_number}
                        </dd>
                      </div>

                      <div className="rounded-2xl bg-[#F5F7F8] p-4 border border-slate-200/70">
                        <dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                          <Award className="h-3.5 w-3.5 text-[#D4A94D]" aria-hidden="true" />
                          Qualification
                        </dt>
                        <dd className="mt-1.5 text-lg font-bold text-[#0B2545]">
                          {pharmacist.qualification}
                        </dd>
                      </div>

                      <div className="rounded-2xl bg-[#F5F7F8] p-4 border border-slate-200/70">
                        <dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                          <BriefcaseMedical className="h-3.5 w-3.5 text-[#087F5B]" aria-hidden="true" />
                          Experience
                        </dt>
                        <dd className="mt-1.5 text-lg font-bold text-[#0B2545]">
                          {pharmacist.experience_years}+ Years
                        </dd>
                      </div>

                      <div className="rounded-2xl bg-[#F5F7F8] p-4 border border-slate-200/70">
                        <dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                          <Calendar className="h-3.5 w-3.5 text-[#087F5B]" aria-hidden="true" />
                          Registration Date
                        </dt>
                        <dd className="mt-1.5 text-sm font-bold text-[#0B2545]">
                          {formatDate(pharmacist.registration_date)}
                        </dd>
                      </div>

                      <div className="rounded-2xl bg-[#F5F7F8] p-4 border border-slate-200/70 sm:col-span-2">
                        <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Valid Upto
                        </dt>
                        <dd className="mt-1.5 text-sm font-bold text-[#0B2545]">
                          {pharmacist.registration_valid_upto
                            ? formatDate(pharmacist.registration_valid_upto)
                            : "Active / Lifetime"}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-6 rounded-2xl border border-[#C4E5D5] bg-[#E8F5EF]/50 px-5 py-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
                        Appointment Details
                      </p>
                      <p className="mt-1 text-sm text-[#0B2545]">
                        {pharmacist.appointment_details}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* CERTIFICATE VERIFICATION SECTION */}
              <div className="rounded-3xl border border-slate-200 bg-[#F5F7F8] p-7 sm:p-10">
                <div className="grid items-center gap-8 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0B2545] text-[#D4A94D]">
                      <FileCheck2 className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <h2 className="mt-4 text-2xl font-extrabold text-[#0B2545]">
                      Certificate Verification
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Review the official pharmacy council registration certificate for{" "}
                      <strong>{pharmacist.full_name}</strong> ({pharmacist.registration_number}).
                      Documents are uploaded and maintained directly by the store administrator.
                    </p>

                    <div className="mt-6">
                      {pharmacist.certificate_path ? (
                        <DocumentViewer
                          title={`Pharmacist Certificate — ${pharmacist.full_name}`}
                          subtitle={`UPPC Registration: ${pharmacist.registration_number}`}
                          documentUrl={pharmacist.certificate_path}
                          originalName={pharmacist.certificate_original_name}
                          mime={pharmacist.certificate_mime}
                          viewLabel="View Certificate"
                          downloadLabel="Download Certificate PDF"
                        />
                      ) : (
                        <p className="text-sm text-slate-500">
                          Registration certificate not uploaded yet.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-7">
                    <div className="overflow-hidden rounded-2xl border border-slate-300 bg-white h-[300px] sm:h-[360px] shadow-sm flex items-center justify-center">
                      {pharmacist.certificate_path ? (
                        pharmacist.certificate_mime === "application/pdf" ||
                        pharmacist.certificate_path.endsWith(".pdf") ? (
                          <iframe
                            src={`${pharmacist.certificate_path}#toolbar=0&navpanes=0`}
                            title="Pharmacist Certificate Preview"
                            className="h-full w-full pointer-events-none"
                          />
                        ) : (
                          <img
                            src={pharmacist.certificate_path}
                            alt="Pharmacist Registration Certificate"
                            loading="lazy"
                            className="h-full w-full object-contain"
                          />
                        )
                      ) : (
                        <p className="text-sm text-slate-400">Preview unavailable</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
