import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { dbQuery, logActivity } from "@/lib/db";
import { getPrimaryPharmacist } from "@/lib/queries";
import { deleteStoredFileByUrl, saveValidatedFile } from "@/lib/storage";
import { pharmacistSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireApiAuth(req, { checkCsrf: false });
  if (!auth.ok) return auth.response;
  return NextResponse.json(await getPrimaryPharmacist());
}

export async function PUT(req: Request) {
  const auth = await requireApiAuth(req, { roles: ["super_admin", "admin"] });
  if (!auth.ok) return auth.response;

  try {
    const existing = await getPrimaryPharmacist();
    const form = await req.formData();

    const raw = {
      full_name: String(form.get("full_name") || ""),
      qualification: String(form.get("qualification") || ""),
      registration_number: String(form.get("registration_number") || ""),
      registration_body: String(form.get("registration_body") || ""),
      registration_date: String(form.get("registration_date") || ""),
      registration_valid_upto: form.get("registration_valid_upto")
        ? String(form.get("registration_valid_upto"))
        : null,
      appointment_details: String(form.get("appointment_details") || ""),
      experience_years: Number(form.get("experience_years") || 0),
      bio: String(form.get("bio") || ""),
    };

    const parsed = pharmacistSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed.", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    let photoPath = existing?.photo_path ?? null;
    let certPath = existing?.certificate_path ?? null;
    let certName = existing?.certificate_original_name ?? null;
    let certMime = existing?.certificate_mime ?? null;

    const photoFile = form.get("photo");
    if (photoFile instanceof File && photoFile.size > 0) {
      const savedPhoto = await saveValidatedFile(
        Buffer.from(await photoFile.arrayBuffer()),
        "pharmacist",
        "image",
        photoFile.name
      );
      if (!savedPhoto.ok) {
        return NextResponse.json({ error: savedPhoto.error }, { status: 400 });
      }
      await deleteStoredFileByUrl(photoPath);
      photoPath = savedPhoto.publicUrl;
    }

    if (form.get("remove_certificate") === "1") {
      await deleteStoredFileByUrl(certPath);
      certPath = null;
      certName = null;
      certMime = null;
    }

    const certFile = form.get("certificate");
    if (certFile instanceof File && certFile.size > 0) {
      const savedCert = await saveValidatedFile(
        Buffer.from(await certFile.arrayBuffer()),
        "pharmacist",
        "image_or_document",
        certFile.name
      );
      if (!savedCert.ok) {
        return NextResponse.json({ error: savedCert.error }, { status: 400 });
      }
      await deleteStoredFileByUrl(existing?.certificate_path);
      certPath = savedCert.publicUrl;
      certName = savedCert.safeOriginalName;
      certMime = savedCert.mime;
    }

    const d = parsed.data;
    if (existing) {
      await dbQuery(
        `UPDATE pharmacists SET
          full_name = $1, qualification = $2, registration_number = $3,
          registration_body = $4, registration_date = $5, registration_valid_upto = $6,
          appointment_details = $7, experience_years = $8, bio = $9,
          photo_path = $10, certificate_path = $11,
          certificate_original_name = $12, certificate_mime = $13,
          updated_at = NOW()
         WHERE id = $14`,
        [
          d.full_name,
          d.qualification,
          d.registration_number,
          d.registration_body,
          d.registration_date,
          d.registration_valid_upto,
          d.appointment_details,
          d.experience_years,
          d.bio,
          photoPath,
          certPath,
          certName,
          certMime,
          existing.id,
        ]
      );
    } else {
      await dbQuery(
        `INSERT INTO pharmacists (
          full_name, qualification, registration_number, registration_body,
          registration_date, registration_valid_upto, appointment_details,
          experience_years, bio, photo_path, certificate_path,
          certificate_original_name, certificate_mime, is_primary
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,TRUE)`,
        [
          d.full_name,
          d.qualification,
          d.registration_number,
          d.registration_body,
          d.registration_date,
          d.registration_valid_upto,
          d.appointment_details,
          d.experience_years,
          d.bio,
          photoPath,
          certPath,
          certName,
          certMime,
        ]
      );
    }

    await logActivity({
      userId: auth.session.user.id,
      userName: auth.session.user.name,
      action: "PHARMACIST_UPDATED",
      entityType: "pharmacist",
      entityId: existing?.id ?? 1,
      details: `Updated pharmacist profile for ${d.full_name} (${d.registration_number}).`,
      ipAddress: await getClientIp(),
    });

    revalidatePath("/");
    revalidatePath("/pharmacist");
    return NextResponse.json({ ok: true, pharmacist: await getPrimaryPharmacist() });
  } catch {
    return NextResponse.json({ error: "Failed to save pharmacist profile." }, { status: 500 });
  }
}
