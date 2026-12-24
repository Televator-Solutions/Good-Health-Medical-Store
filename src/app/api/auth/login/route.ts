import { NextResponse } from "next/server";
import { dbQuery, logActivity } from "@/lib/db";
import { attachSessionCookie, createSession, getClientIp } from "@/lib/auth";
import {
  checkLoginRateLimit,
  clearLoginFailures,
  recordLoginFailure,
  verifyPassword,
} from "@/lib/security";
import { loginSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials format." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const ip = await getClientIp();
    const rateKey = `${ip}:${email}`;
    const rate = checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Try again in ${Math.ceil(rate.retryAfterSec / 60)} minute(s).`,
        },
        { status: 429 }
      );
    }

    const { rows } = await dbQuery<{
      id: number;
      email: string;
      name: string;
      role: string;
      is_active: boolean;
      password_hash: string;
    }>("SELECT * FROM users WHERE lower(email) = $1 LIMIT 1", [email]);

    const user = rows[0];
    if (!user || !user.is_active || !verifyPassword(parsed.data.password, user.password_hash)) {
      recordLoginFailure(rateKey);
      return NextResponse.json(
        { error: "Invalid email address or password." },
        { status: 401 }
      );
    }

    clearLoginFailures(rateKey);
    const { rawToken, csrfToken, expiresAt } = await createSession(Number(user.id));

    await logActivity({
      userId: Number(user.id),
      userName: user.name,
      action: "ADMIN_LOGIN",
      entityType: "auth",
      entityId: Number(user.id),
      details: "Signed into Admin Dashboard.",
      ipAddress: ip,
    });

    const res = NextResponse.json({
      ok: true,
      csrfToken,
      user: {
        id: Number(user.id),
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
    attachSessionCookie(res, rawToken, expiresAt);
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Unable to process sign-in request." }, { status: 500 });
  }
}
