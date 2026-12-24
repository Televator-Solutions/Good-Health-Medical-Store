import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { dbQuery, logActivity } from "@/lib/db";
import { getStoreSettings } from "@/lib/queries";
import { deleteStoredFileByUrl, saveValidatedFile } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const auth = await requireApiAuth(req, { roles: ["super_admin", "admin"] });
  if (!auth.ok) return auth.response;

  try {
    const form = await req.formData();
    const file = form.get("logo");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select a logo image." }, { status: 400 });
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const saved = await saveValidatedFile(buf, "branding", "image", file.name);
    if (!saved.ok) {
      return NextResponse.json({ error: saved.error }, { status: 400 });
    }

    const current = await getStoreSettings();
    await dbQuery(
      "UPDATE store_settings SET logo_path = $1, updated_at = NOW() WHERE id = 1",
      [saved.publicUrl]
    );

    if (current.logo_path) {
      await deleteStoredFileByUrl(current.logo_path);
    }

    await logActivity({
      userId: auth.session.user.id,
      userName: auth.session.user.name,
      action: "LOGO_UPDATED",
      entityType: "store_settings",
      entityId: 1,
      details: `Uploaded new pharmacy logo (${saved.safeOriginalName}).`,
      ipAddress: await getClientIp(),
    });

    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, logo_path: saved.publicUrl });
  } catch {
    return NextResponse.json({ error: "Logo upload failed." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireApiAuth(req, { roles: ["super_admin", "admin"] });
  if (!auth.ok) return auth.response;

  const current = await getStoreSettings();
  await dbQuery("UPDATE store_settings SET logo_path = NULL, updated_at = NOW() WHERE id = 1");
  await deleteStoredFileByUrl(current.logo_path);

  await logActivity({
    userId: auth.session.user.id,
    userName: auth.session.user.name,
    action: "LOGO_REMOVED",
    entityType: "store_settings",
    entityId: 1,
    details: "Reset logo to default medical cross brand mark.",
    ipAddress: await getClientIp(),
  });

  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
