import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { dbQuery, logActivity } from "@/lib/db";
import { getLicences } from "@/lib/queries";
import { saveValidatedFile } from "@/lib/storage";
import { licenceSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireApiAuth(req, { checkCsrf: false });
  if (!auth.ok) return auth.response;
  return NextResponse.json(await getLicences());
}

export async function POST(req: Request) {
  const auth = await requireApiAuth(req, { roles: ["super_admin", "admin"] });
  if (!auth.ok) return auth.response;

  try {
    const form = await req.formData();
    const raw = {
      form_type: String(form.get("form_type") || ""),
      licence_number: String(form.get("licence_number") || ""),
      issuing_authority: String(form.get("issuing_authority") || ""),
      issue_date: String(form.get("issue_date") || ""),
      expiry_date: String(form.get("expiry_date") || ""),
      status: String(form.get("status") || "Active"),
      notes: form.get("notes") ? String(form.get("notes")) : null,
    };

    const parsed = licenceSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed.", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    let documentPath: string | null = null;
    let originalName: string | null = null;
    let mime: string | null = null;

    const file = form.get("document");
    if (file instanceof File && file.size > 0) {
      const saved = await saveValidatedFile(
        Buffer.from(await file.arrayBuffer()),
        "licences",
        "image_or_document",
        file.name
      );
      if (!saved.ok) {
        return NextResponse.json({ error: saved.error }, { status: 400 });
      }
      documentPath = saved.publicUrl;
      originalName = saved.safeOriginalName;
      mime = saved.mime;
    }

    const d = parsed.data;
    const { rows } = await dbQuery<{ id: number }>(
      `INSERT INTO licences (
        form_type, licence_number, issuing_authority, issue_date, expiry_date,
        status, document_path, document_original_name, document_mime, notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      RETURNING id`,
      [
        d.form_type,
        d.licence_number,
        d.issuing_authority,
        d.issue_date,
        d.expiry_date,
        d.status,
        documentPath,
        originalName,
        mime,
        d.notes || null,
      ]
    );

    const newId = Number(rows[0]?.id || 0);
    await logActivity({
      userId: auth.session.user.id,
      userName: auth.session.user.name,
      action: "LICENCE_CREATED",
      entityType: "licence",
      entityId: newId,
      details: `Added ${d.form_type} licence (${d.licence_number}).`,
      ipAddress: await getClientIp(),
    });

    revalidatePath("/");
    revalidatePath("/about");
    return NextResponse.json({ ok: true, id: newId }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to add licence." }, { status: 500 });
  }
}
