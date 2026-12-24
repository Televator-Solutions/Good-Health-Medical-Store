import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { dbQuery, logActivity } from "@/lib/db";
import { medicineSchema } from "@/lib/validation";

export const runtime = "nodejs";

const commitPayloadSchema = z.object({
  overwriteDuplicates: z.boolean().default(false),
  rows: z
    .array(
      z.object({
        rowNumber: z.number().int(),
        existingId: z.number().int().positive().optional(),
        data: medicineSchema,
      })
    )
    .min(1)
    .max(1000),
});

export async function POST(req: Request) {
  const auth = await requireApiAuth(req, { roles: ["super_admin", "admin"] });
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = commitPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid import payload." }, { status: 400 });
    }

    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    let failed = 0;
    const errors: { rowNumber: number; message: string }[] = [];

    for (const row of parsed.data.rows) {
      const d = row.data;
      try {
        let matchId = row.existingId;
        if (!matchId && d.sku) {
          const found = await dbQuery<{ id: number }>(
            "SELECT id FROM medicines WHERE lower(sku) = $1 LIMIT 1",
            [d.sku.toLowerCase()]
          );
          matchId = found.rows[0]?.id;
        }
        if (!matchId) {
          const found = await dbQuery<{ id: number }>(
            "SELECT id FROM medicines WHERE lower(name) = $1 AND lower(manufacturer) = $2 LIMIT 1",
            [d.name.toLowerCase(), d.manufacturer.toLowerCase()]
          );
          matchId = found.rows[0]?.id;
        }

        if (matchId) {
          if (!parsed.data.overwriteDuplicates) {
            skipped += 1;
            continue;
          }
          await dbQuery(
            `UPDATE medicines SET
              sku = COALESCE($1, sku), name = $2, generic_name = $3, manufacturer = $4,
              category = $5, pack_size = $6, mrp = $7, ptr = $8, ptc = $9, quantity = $10,
              is_prescription_required = $11, is_featured = $12, is_public = $13,
              description = $14, updated_at = NOW()
            WHERE id = $15`,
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
              d.is_prescription_required,
              d.is_featured,
              d.is_public,
              d.description || null,
              matchId,
            ]
          );
          updated += 1;
        } else {
          await dbQuery(
            `INSERT INTO medicines (
              sku, name, generic_name, manufacturer, category, pack_size,
              mrp, ptr, ptc, quantity, low_stock_threshold_override,
              is_prescription_required, is_featured, is_public, description
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NULL,$11,$12,$13,$14)`,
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
              d.is_prescription_required,
              d.is_featured,
              d.is_public,
              d.description || null,
            ]
          );
          inserted += 1;
        }
      } catch (err: unknown) {
        failed += 1;
        errors.push({
          rowNumber: row.rowNumber,
          message: err instanceof Error ? err.message : "Database error",
        });
      }
    }

    await logActivity({
      userId: auth.session.user.id,
      userName: auth.session.user.name,
      action: "BULK_IMPORT",
      entityType: "medicine",
      details: `Bulk import completed — Inserted: ${inserted}, Updated: ${updated}, Skipped: ${skipped}, Failed: ${failed}.`,
      ipAddress: await getClientIp(),
    });

    revalidatePath("/");
    revalidatePath("/medicines");
    return NextResponse.json({ ok: true, inserted, updated, skipped, failed, errors });
  } catch {
    return NextResponse.json({ error: "Bulk import failed." }, { status: 500 });
  }
}
