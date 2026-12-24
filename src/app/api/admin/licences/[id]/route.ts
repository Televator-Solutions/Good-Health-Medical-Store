import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { dbQuery, logActivity } from "@/lib/db";
import { deleteStoredFileByUrl, saveValidatedFile } from "@/lib/storage";
import { licenceSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, { roles: ["super_admin", "admin"] });
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const licenceId = Number(id);
  if (!Number.isInteger(licenceId) || licenceId <= 0) {
    return NextResponse.json({ error: "Invalid licence ID." }, { status: 400 });
  }

  const { rows } = await dbQuery<{
    id: number;
    form_type: string;
    licence_number: string;
    issuing_authority: string;
    issue_date: Date | string;
    expiry_date: Date | string;
    status: string;
    document_path: string | null;
    document_original_name: string | null;
    document_mime: string | null;
    notes: string | null;
  }>("SELECT * FROM licences WHERE id = $1", [licenceId]);

  const existing = rows[0];
  if (!existing) {
    return NextResponse.json({ error: "Licence not found." }, { status: 404 });
  }

  try {
    const form = await req.formData();
    const issueStr =
      existing.issue_date instanceof Date
        ? existing.issue_date.toISOString().slice(0, 10)
        : String(existing.issue_date).slice(0, 10);
    const expiryStr =
      existing.expiry_date instanceof Date
        ? existing.expiry_date.toISOString().slice(0, 10)
        : String(existing.expiry_date).slice(0, 10);

    const raw = {
      form_type: String(form.get("form_type") || existing.form_type),
      licence_number: String(form.get("licence_number") || existing.licence_number),
      issuing_authority: String(form.get("issuing_authority") || existing.issuing_authority),
      issue_date: String(form.get("issue_date") || issueStr),
      expiry_date: String(form.get("expiry_date") || expiryStr),
      status: String(form.get("status") || existing.status),
      notes: form.has("notes") ? String(form.get("notes") || "") : existing.notes,
    };

    const parsed = licenceSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed.", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    let documentPath = existing.document_path;
    let originalName = existing.document_original_name;
    let mime = existing.document_mime;

    if (form.get("remove_document") === "1") {
      await deleteStoredFileByUrl(documentPath);
      documentPath = null;
      originalName = null;
      mime = null;
    }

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
      await deleteStoredFileByUrl(existing.document_path);
      documentPath = saved.publicUrl;
      originalName = saved.safeOriginalName;
      mime = saved.mime;
    }

    const d = parsed.data;
    await dbQuery(
      `UPDATE licences SET
        form_type = $1, licence_number = $2, issuing_authority = $3,
        issue_date = $4, expiry_date = $5, status = $6,
        document_path = $7, document_original_name = $8, document_mime = $9,
        notes = $10, updated_at = NOW()
       WHERE id = $11`,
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
        licenceId,
      ]
    );

    await logActivity({
      userId: auth.session.user.id,
      userName: auth.session.user.name,
      action: "LICENCE_UPDATED",
      entityType: "licence",
      entityId: licenceId,
      details: `Updated ${d.form_type} (${d.licence_number}).`,
      ipAddress: await getClientIp(),
    });

    revalidatePath("/");
    revalidatePath("/about");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to update licence." }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, { roles: ["super_admin", "admin"] });
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const licenceId = Number(id);
  if (!Number.isInteger(licenceId) || licenceId <= 0) {
    return NextResponse.json({ error: "Invalid licence ID." }, { status: 400 });
  }

  const { rows } = await dbQuery<{
    id: number;
    form_type: string;
    licence_number: string;
    document_path: string | null;
  }>("SELECT id, form_type, licence_number, document_path FROM licences WHERE id = $1", [
    licenceId,
  ]);

  const existing = rows[0];
  if (!existing) {
    return NextResponse.json({ error: "Licence not found." }, { status: 404 });
  }

  await dbQuery("DELETE FROM licences WHERE id = $1", [licenceId]);
  await deleteStoredFileByUrl(existing.document_path);

  await logActivity({
    userId: auth.session.user.id,
    userName: auth.session.user.name,
    action: "LICENCE_DELETED",
    entityType: "licence",
    entityId: licenceId,
    details: `Deleted ${existing.form_type} (${existing.licence_number}).`,
    ipAddress: await getClientIp(),
  });

  revalidatePath("/");
  revalidatePath("/about");
  return NextResponse.json({ ok: true });
}
