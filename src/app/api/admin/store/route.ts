import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { dbQuery, logActivity } from "@/lib/db";
import { getStoreSettings } from "@/lib/queries";
import { storeSettingsSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireApiAuth(req, { checkCsrf: false });
  if (!auth.ok) return auth.response;
  return NextResponse.json(await getStoreSettings());
}

export async function PUT(req: Request) {
  const auth = await requireApiAuth(req, { roles: ["super_admin", "admin"] });
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = storeSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed.", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const d = parsed.data;
    await dbQuery(
      `UPDATE store_settings SET
        store_name = $1, tagline = $2, about_intro = $3, about_history = $4,
        proprietor_name = $5, proprietor_qualification = $6, proprietor_bio = $7,
        address_line1 = $8, address_line2 = $9, city = $10, state = $11, postal_code = $12,
        phone = $13, whatsapp_number = $14, email = $15,
        operating_hours = $16, opening_note = $17,
        google_maps_embed_url = $18, google_maps_link = $19,
        facebook_url = $20, instagram_url = $21, twitter_url = $22,
        show_ptr_public = $23, show_ptc_public = $24,
        low_stock_threshold = $25, production_domain = $26,
        updated_at = NOW()
      WHERE id = 1`,
      [
        d.store_name,
        d.tagline,
        d.about_intro,
        d.about_history,
        d.proprietor_name,
        d.proprietor_qualification || "",
        d.proprietor_bio || "",
        d.address_line1,
        d.address_line2 || null,
        d.city,
        d.state,
        d.postal_code,
        d.phone,
        d.whatsapp_number,
        d.email,
        d.operating_hours,
        d.opening_note || null,
        d.google_maps_embed_url || null,
        d.google_maps_link || null,
        d.facebook_url || null,
        d.instagram_url || null,
        d.twitter_url || null,
        d.show_ptr_public,
        d.show_ptc_public,
        d.low_stock_threshold,
        d.production_domain.replace(/\/+$/, ""),
      ]
    );

    const ip = await getClientIp();
    await logActivity({
      userId: auth.session.user.id,
      userName: auth.session.user.name,
      action: "STORE_UPDATED",
      entityType: "store_settings",
      entityId: 1,
      details: `Updated store settings (threshold=${d.low_stock_threshold}, PTR=${d.show_ptr_public ? "on" : "off"}, PTC=${d.show_ptc_public ? "on" : "off"}).`,
      ipAddress: ip,
    });

    revalidatePath("/", "layout");
    revalidatePath("/about");
    revalidatePath("/medicines");
    revalidatePath("/pharmacist");

    return NextResponse.json({ ok: true, settings: await getStoreSettings() });
  } catch {
    return NextResponse.json({ error: "Failed to save store settings." }, { status: 500 });
  }
}
