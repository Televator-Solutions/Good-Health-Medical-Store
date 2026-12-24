import { NextResponse } from "next/server";
import { destroyCurrentSession, getClientIp, requireApiAuth } from "@/lib/auth";
import { logActivity } from "@/lib/db";
import { SESSION_COOKIE_NAME } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const auth = await requireApiAuth(req);
  if (auth.ok) {
    const ip = await getClientIp();
    await logActivity({
      userId: auth.session.user.id,
      userName: auth.session.user.name,
      action: "ADMIN_LOGOUT",
      entityType: "auth",
      entityId: auth.session.user.id,
      details: "Signed out of Admin Dashboard.",
      ipAddress: ip,
    });
  }

  await destroyCurrentSession();
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
