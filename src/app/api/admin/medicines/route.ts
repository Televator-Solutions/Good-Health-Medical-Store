import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { dbQuery, logActivity } from "@/lib/db";
import { getAllAdminMedicines } from "@/lib/queries";
import { saveValidatedFile } from "@/lib/storage";
import { medicineSchema } from "@/lib/validation";
import type { StockStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireApiAuth(req, { checkCsrf: false });
  if (!auth.ok) return auth.response;

  const url = new URL(req.url);
  const search = url.searchParams.get("search") || "";
  const manufacturer = url.searchParams.get("manufacturer") || "";
  const rawStatus = url.searchParams.get("status") || "";
  const status: StockStatus | "" =
    rawStatus === "In Stock" || rawStatus === "Low Stock" || rawStatus === "Out of Stock"
      ? rawStatus
      : "";
  const rawVis = url.searchParams.get("visibility") || "all";
  const visibility = rawVis === "public" || rawVis === "hidden" ? rawVis : "all";

  const items = await getAllAdminMedicines({ search, manufacturer, status, visibility });
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth(req);
  if (!auth.ok) return auth.response;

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

    let imagePath: string | null = null;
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
      imagePath = saved.publicUrl;
    }

    const d = parsed.data;
    const { rows } = await dbQuery<{ id: number }>(
      `INSERT INTO medicines (
        sku, name, generic_name, manufacturer, category, pack_size,
        mrp, ptr, ptc, quantity, low_stock_threshold_override,
        is_prescription_required, is_featured, is_public, image_path, description
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
      RETURNING id`,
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
      ]
    );

    const newId = Number(rows[0]?.id || 0);
    await logActivity({
      userId: auth.session.user.id,
      userName: auth.session.user.name,
      action: "MEDICINE_CREATED",
      entityType: "medicine",
      entityId: newId,
      details: `Added "${d.name}" (Qty: ${d.quantity}, MRP: ₹${d.mrp.toFixed(2)}).`,
      ipAddress: await getClientIp(),
    });

    revalidatePath("/");
    revalidatePath("/medicines");
    return NextResponse.json({ ok: true, id: newId }, { status: 201 });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "23505") {
      return NextResponse.json(
        { error: "A medicine with this SKU already exists." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "Failed to create medicine." }, { status: 500 });
  }
}
