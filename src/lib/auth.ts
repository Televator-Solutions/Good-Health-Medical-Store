import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { dbQuery } from "./db";
import {
  generateToken,
  SESSION_COOKIE_NAME,
  SESSION_TTL_DAYS,
  sha256,
  timingSafeEquals,
} from "./security";
import type { AdminUser, SessionContext, UserRole } from "./types";

function toIso(v: unknown): string {
  if (!v) return "";
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

export async function getClientIp(): Promise<string> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  if (fwd) {
    return fwd.split(",")[0]?.trim() || "unknown";
  }
  return h.get("x-real-ip") || "local";
}

export async function createSession(userId: number): Promise<{
  rawToken: string;
  csrfToken: string;
  expiresAt: Date;
}> {
  const rawToken = generateToken(32);
  const hashedId = sha256(rawToken);
  const csrfToken = generateToken(24);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  const ip = await getClientIp();
  const h = await headers();
  const ua = (h.get("user-agent") || "").slice(0, 500);

  await dbQuery(
    `INSERT INTO sessions (id, user_id, csrf_token, ip_address, user_agent, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [hashedId, userId, csrfToken, ip, ua, expiresAt.toISOString()]
  );

  await dbQuery("UPDATE users SET last_login_at = NOW() WHERE id = $1", [userId]);
  await dbQuery("DELETE FROM sessions WHERE expires_at <= NOW()");

  return { rawToken, csrfToken, expiresAt };
}

export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (raw) {
    await dbQuery("DELETE FROM sessions WHERE id = $1", [sha256(raw)]);
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export function attachSessionCookie(
  res: NextResponse,
  rawToken: string,
  expiresAt: Date
): void {
  res.cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.FORCE_INSECURE_COOKIES !== "1",
    path: "/",
    expires: expiresAt,
  });
}

export async function getSession(): Promise<SessionContext | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw || raw.length < 32) return null;

  const hashedId = sha256(raw);
  const { rows } = await dbQuery<{
    session_id: string;
    csrf_token: string;
    expires_at: Date | string;
    id: number;
    email: string;
    name: string;
    role: UserRole;
    is_active: boolean | number;
    created_at: Date | string;
    last_login_at: Date | string | null;
  }>(
    `SELECT s.id AS session_id, s.csrf_token, s.expires_at,
            u.id, u.email, u.name, u.role, u.is_active, u.created_at, u.last_login_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.id = $1`,
    [hashedId]
  );

  const row = rows[0];
  if (!row) return null;
  if (!row.is_active) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await dbQuery("DELETE FROM sessions WHERE id = $1", [hashedId]);
    return null;
  }

  return {
    sessionId: row.session_id,
    csrfToken: row.csrf_token,
    user: {
      id: Number(row.id),
      email: row.email,
      name: row.name,
      role: row.role,
      is_active: row.is_active ? 1 : 0,
      created_at: toIso(row.created_at),
      last_login_at: row.last_login_at ? toIso(row.last_login_at) : null,
    } as AdminUser,
  };
}

export function hasRole(userRole: UserRole, allowed: UserRole[]): boolean {
  return allowed.includes(userRole);
}

export async function requireApiAuth(
  req: Request,
  options: { roles?: UserRole[]; checkCsrf?: boolean } = {}
): Promise<{ ok: true; session: SessionContext } | { ok: false; response: NextResponse }> {
  const session = await getSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    };
  }

  const allowedRoles = options.roles ?? ["super_admin", "admin", "staff"];
  if (!hasRole(session.user.role, allowedRoles)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Insufficient permissions." }, { status: 403 }),
    };
  }

  const method = req.method.toUpperCase();
  const isMutating = method !== "GET" && method !== "HEAD" && method !== "OPTIONS";
  if (isMutating && options.checkCsrf !== false) {
    const headerToken = req.headers.get("x-csrf-token") || "";
    if (!headerToken || !timingSafeEquals(headerToken, session.csrfToken)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Invalid CSRF token. Please refresh the page." },
          { status: 403 }
        ),
      };
    }

    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host) {
          return {
            ok: false,
            response: NextResponse.json(
              { error: "Cross-origin request blocked." },
              { status: 403 }
            ),
          };
        }
      } catch {
        return {
          ok: false,
          response: NextResponse.json({ error: "Invalid request origin." }, { status: 403 }),
        };
      }
    }
  }

  return { ok: true, session };
}
