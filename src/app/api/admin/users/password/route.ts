import { NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { dbQuery, logActivity } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/security";

export const runtime = "nodejs";

const changePasswordSchema = z.object({
  currentPassword: z.string().min(6),
  newPassword: z
    .string()
    .min(10, "New password must be at least 10 characters long.")
    .max(200),
});

export async function POST(req: Request) {
  const auth = await requireApiAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid password input." },
        { status: 400 }
      );
    }

    const { rows } = await dbQuery<{ password_hash: string }>(
      "SELECT password_hash FROM users WHERE id = $1",
      [auth.session.user.id]
    );

    const row = rows[0];
    if (!row || !verifyPassword(parsed.data.currentPassword, row.password_hash)) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
    }

    await dbQuery("UPDATE users SET password_hash = $1 WHERE id = $2", [
      hashPassword(parsed.data.newPassword),
      auth.session.user.id,
    ]);

    await logActivity({
      userId: auth.session.user.id,
      userName: auth.session.user.name,
      action: "PASSWORD_CHANGED",
      entityType: "auth",
      entityId: auth.session.user.id,
      details: "Admin account password updated.",
      ipAddress: await getClientIp(),
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to change password." }, { status: 500 });
  }
}
