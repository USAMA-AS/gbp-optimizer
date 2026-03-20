import { NextResponse } from "next/server";
import { requireAuth, requireAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { logSecurityEvent } from "@/lib/security-logger";
import type { UserRole } from "@prisma/client";

export async function GET(req: Request) {
  try {
    const auth = await requireAuth(req);
    if (!auth.ok) return NextResponse.json(auth.body, { status: auth.status });
    const roleCheck = requireAdmin(auth.session, req);
    if (!roleCheck.ok) return NextResponse.json(roleCheck.body, { status: roleCheck.status });

    const users = await prisma.user.findMany({
      orderBy: { email: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: { select: { googleConnections: true } },
      },
    });

    return NextResponse.json({
      data: users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        isActive: u.isActive,
        createdAt: u.createdAt.toISOString(),
        connectionCount: u._count.googleConnections,
      })),
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}

export async function PATCH(req: Request) {
  try {
    const auth = await requireAuth(req);
    if (!auth.ok) return NextResponse.json(auth.body, { status: auth.status });
    const roleCheck = requireAdmin(auth.session, req);
    if (!roleCheck.ok) return NextResponse.json(roleCheck.body, { status: roleCheck.status });

    const body = await req.json().catch(() => ({}));
    const userId = body.userId as string | undefined;
    const role = body.role as UserRole | undefined;
    const isActive = body.isActive as boolean | undefined;

    if (!userId) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "userId is required" } },
        { status: 400 }
      );
    }

    if (userId === auth.session.user.id && isActive === false) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Cannot disable your own account" } },
        { status: 400 }
      );
    }

    if (role !== undefined && !["viewer", "specialist", "strategist", "admin"].includes(role)) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid role" } },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { id: userId } });
    if (!existing) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "User not found" } },
        { status: 404 }
      );
    }

    const updates: { role?: UserRole; isActive?: boolean } = {};
    if (role !== undefined) updates.role = role;
    if (isActive !== undefined) updates.isActive = isActive;

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "No updates provided" } },
        { status: 400 }
      );
    }

    await prisma.user.update({ where: { id: userId }, data: updates });

    if (role !== undefined) {
      logSecurityEvent({
        type: "ROLE_CHANGED",
        userId: auth.session.user.id,
        targetUserId: userId,
        targetEmail: existing.email,
        newRole: role,
      });
    }
    if (isActive !== undefined) {
      logSecurityEvent({
        type: "USER_DEACTIVATED",
        userId: auth.session.user.id,
        targetUserId: userId,
        targetEmail: existing.email,
        isActive,
        action: isActive ? "user_reactivated" : "user_deactivated",
      });
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
