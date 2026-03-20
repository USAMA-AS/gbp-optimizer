/**
 * Server-side auth guards for API routes and server actions.
 * Enforce authentication and role checks consistently.
 */

import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { Errors } from "@/lib/errors";
import { logSecurityEvent } from "@/lib/security-logger";
import type { UserRole } from "@prisma/client";
import type { Session } from "next-auth";

export type AuthResult =
  | { ok: true; session: Session }
  | { ok: false; status: number; body: { error: { code: string; message: string } } };

/**
 * Requires an authenticated session. Returns session or error response.
 */
export async function requireAuth(req?: Request): Promise<AuthResult> {
  const session = await getServerSession(getAuthOptions());
  if (!session?.user?.id) {
    logSecurityEvent(
      { type: "UNAUTHORIZED_ACCESS", resource: req?.url },
      req
    );
    return {
      ok: false,
      status: 401,
      body: { error: { code: "UNAUTHORIZED", message: "Authentication required" } },
    };
  }
  return { ok: true, session };
}

const ROLE_HIERARCHY: Record<UserRole, number> = {
  admin: 4,
  strategist: 3,
  specialist: 2,
  viewer: 1,
};

/**
 * Requires at least the given role. Call after requireAuth.
 */
export function requireRole(session: Session, minRole: UserRole, req?: Request): AuthResult {
  const userRole = session.user?.role as UserRole | undefined;
  if (!userRole || ROLE_HIERARCHY[userRole] < ROLE_HIERARCHY[minRole]) {
    logSecurityEvent(
      {
        type: "PERMISSION_DENIED",
        userId: session.user?.id,
        reason: "insufficient_role",
        requiredRole: minRole,
        userRole,
      },
      req
    );
    return {
      ok: false,
      status: 403,
      body: { error: { code: "FORBIDDEN", message: "Insufficient permissions" } },
    };
  }
  return { ok: true, session };
}

/**
 * Requires admin role. Call after requireAuth.
 */
export function requireAdmin(session: Session, req?: Request): AuthResult {
  return requireRole(session, "admin", req);
}
