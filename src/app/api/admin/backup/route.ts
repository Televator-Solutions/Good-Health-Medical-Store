import { NextResponse } from "next/server";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { dbQuery, logActivity } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireApiAuth(req, { roles: ["super_admin", "admin"], checkCsrf: false });
  if (!auth.ok) return auth.response;

  try {
    const [settings, licences, pharmacists, medicines, activityLogs] = await Promise.all([
      dbQuery("SELECT * FROM store_settings"),
      dbQuery("SELECT * FROM licences ORDER BY id ASC"),
      dbQuery("SELECT * FROM pharmacists ORDER BY id ASC"),
      dbQuery("SELECT * FROM medicines ORDER BY id ASC"),
      dbQuery("SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 500"),
    ]);

    const payload = {
      exported_at: new Date().toISOString(),
      source: "Good Health Medical Store (PostgreSQL)",
      store_settings: settings.rows,
      licences: licences.rows,
      pharmacists: pharmacists.rows,
      medicines: medicines.rows,
      activity_logs: activityLogs.rows,
    };

    const jsonBytes = Buffer.from(JSON.stringify(payload, null, 2), "utf8");

    await logActivity({
      userId: auth.session.user.id,
      userName: auth.session.user.name,
      action: "DATABASE_BACKUP",
      entityType: "system",
      details: `Exported PostgreSQL JSON backup (${(jsonBytes.length / 1024).toFixed(1)} KB).`,
      ipAddress: await getClientIp(),
    });

    const dateStamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(new Uint8Array(jsonBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="good-health-pharmacy-backup-${dateStamp}.json"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to export database backup." }, { status: 500 });
  }
}
