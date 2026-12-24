import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { dbQuery, logActivity } from "@/lib/db";
import { deleteStoredFileByUrl, saveValidatedFile } from "@/lib/storage";
import { medicineSchema } from "@/lib/validation";

export const runtime = "nodejs";

interface ExistingMed {
  id: number;
  name: string;
  image_path: string | null;
  quantity: number;
  is_public: boolean;
  is_featured: boolean;
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const medId = Number(id);
  if (!Number.isInteger(medId) || medId <= 0) {
    return NextResponse.json({ error: "Invalid medicine ID." }, { status: 400 });
  }

  const { rows } = await dbQuery<ExistingMed>(
    "SELECT id, name, image_path, quantity, is_public, is_featured FROM medicines WHERE id = $1",
    [medId]
  );
  const existing = rows[0];
  if (!existing) {
    return NextResponse.json({ error: "Medicine not found." }, { status: 404 });
  }

  try {
    const form = await req.formData();
    const raw = {
      sku: form.get("sku") ? String(form.get("sku")) : null,
      name: String(form.get("name") || ""),
      generic_name: String(form.get("generic_name") || ""),
      manufacturer: String(form.get("manufacturer") || ""),
      category: String(form.get("category") || ""),
      pack_size: form.get("pack_size") ? String(form.get("pack_size")) : null,
      mrp: form.get("mrp") ?? 0,
      ptr: form.get("ptr") ?? null,
      ptc: form.get("ptc") ?? null,
      quantity: form.get("quantity") ?? 0,
      low_stock_threshold_override: form.get("low_stock_threshold_override") ?? null,
      is_prescription_required:
        form.get("is_prescription_required") === "1" ||
        form.get("is_prescription_required") === "true",
      is_featured:
        form.get("is_featured") === "1" || form.get("is_featured") === "true",
      is_public: form.get("is_public") !== "0" && form.get("is_public") !== "false",
      description: form.get("description") ? String(form.get("description")) : null,
    };

    const parsed = medicineSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed.", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    let imagePath = existing.image_path;
    if (form.get("remove_image") === "1") {
      await deleteStoredFileByUrl(imagePath);
      imagePath = null;
    }

    const file = form.get("image");
    if (file instanceof File && file.size > 0) {
      const saved = await saveValidatedFile(
        Buffer.from(await file.arrayBuffer()),
        "medicines",
        "image",
        file.name
      );
      if (!saved.ok) {
        return NextResponse.json({ error: saved.error }, { status: 400 });
      }
      await deleteStoredFileByUrl(existing.image_path);
      imagePath = saved.publicUrl;
    }

    const d = parsed.data;
    await dbQuery(
      `UPDATE medicines SET
        sku = $1, name = $2, generic_name = $3, manufacturer = $4, category = $5,
        pack_size = $6, mrp = $7, ptr = $8, ptc = $9, quantity = $10,
        low_stock_threshold_override = $11, is_prescription_required = $12,
        is_featured = $13, is_public = $14, image_path = $15, description = $16,
        updated_at = NOW()
       WHERE id = $17`,
      [
        d.sku,
        d.name,
        d.generic_name,
        d.manufacturer,
        d.category,
        d.pack_size || null,
        d.mrp,
        d.ptr,
        d.ptc,
        d.quantity,
        d.low_stock_threshold_override,
        d.is_prescription_required,
        d.is_featured,
        d.is_public,
        imagePath,
        d.description || null,
        medId,
      ]
    );

    await logActivity({
      userId: auth.session.user.id,
      userName: auth.session.user.name,
      action: "MEDICINE_UPDATED",
      entityType: "medicine",
      entityId: medId,
      details: `Updated "${d.name}" (Qty: ${existing.quantity} → ${d.quantity}, Public: ${d.is_public ? "Yes" : "No"}).`,
      ipAddress: await getClientIp(),
    });

    revalidatePath("/");
    revalidatePath("/medicines");
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "23505") {
      return NextResponse.json(
        { error: "A medicine with this SKU already exists." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "Failed to update medicine." }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const medId = Number(id);
  if (!Number.isInteger(medId) || medId <= 0) {
    return NextResponse.json({ error: "Invalid medicine ID." }, { status: 400 });
  }

  const { rows } = await dbQuery<ExistingMed>(
    "SELECT id, name, image_path, quantity, is_public, is_featured FROM medicines WHERE id = $1",
    [medId]
  );
  const existing = rows[0];
  if (!existing) {
    return NextResponse.json({ error: "Medicine not found." }, { status: 404 });
  }

  try {
    const body = (await req.json()) as {
      quantity?: number;
      is_public?: boolean;
      is_featured?: boolean;
    };

    const nextQty =
      typeof body.quantity === "number" && Number.isFinite(body.quantity)
        ? Math.max(0, Math.min(1000000, Math.round(body.quantity)))
        : Number(existing.quantity);
    const nextPublic =
      typeof body.is_public === "boolean" ? body.is_public : Boolean(existing.is_public);
    const nextFeatured =
      typeof body.is_featured === "boolean" ? body.is_featured : Boolean(existing.is_featured);

    await dbQuery(
      "UPDATE medicines SET quantity = $1, is_public = $2, is_featured = $3, updated_at = NOW() WHERE id = $4",
      [nextQty, nextPublic, nextFeatured, medId]
    );

    await logActivity({
      userId: auth.session.user.id,
      userName: auth.session.user.name,
      action: "STOCK_QUICK_UPDATE",
      entityType: "medicine",
      entityId: medId,
      details: `Quick updated "${existing.name}" (Qty: ${existing.quantity} → ${nextQty}, Public: ${nextPublic ? "Yes" : "No"}).`,
      ipAddress: await getClientIp(),
    });

    revalidatePath("/");
    revalidatePath("/medicines");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Quick update failed." }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, { roles: ["super_admin", "admin"] });
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const medId = Number(id);
  if (!Number.isInteger(medId) || medId <= 0) {
    return NextResponse.json({ error: "Invalid medicine ID." }, { status: 400 });
  }

  const { rows } = await dbQuery<{ id: number; name: string; image_path: string | null }>(
    "SELECT id, name, image_path FROM medicines WHERE id = $1",
    [medId]
  );
  const existing = rows[0];
  if (!existing) {
    return NextResponse.json({ error: "Medicine not found." }, { status: 404 });
  }

  await dbQuery("DELETE FROM medicines WHERE id = $1", [medId]);
  await deleteStoredFileByUrl(existing.image_path);

  await logActivity({
    userId: auth.session.user.id,
    userName: auth.session.user.name,
    action: "MEDICINE_DELETED",
    entityType: "medicine",
    entityId: medId,
    details: `Deleted "${existing.name}" from inventory.`,
    ipAddress: await getClientIp(),
  });

  revalidatePath("/");
  revalidatePath("/medicines");
  return NextResponse.json({ ok: true });
}
