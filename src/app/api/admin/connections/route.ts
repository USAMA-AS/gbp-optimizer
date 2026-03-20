import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/errors";

export async function GET() {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in required" } },
        { status: 401 }
      );
    }
    if (session.user.role !== "admin") {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Admin access required" } },
        { status: 403 }
      );
    }

    const connections = await prisma.googleConnection.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true } },
        businessAccounts: {
          select: {
            id: true,
            accountName: true,
            _count: { select: { locations: true } },
          },
        },
      },
    });

    return NextResponse.json({
      data: connections.map((c) => ({
        id: c.id,
        googleAccountEmail: c.googleAccountEmail,
        status: c.status,
        createdAt: c.createdAt.toISOString(),
        user: c.user,
        accountCount: c.businessAccounts.length,
        locationCount: c.businessAccounts.reduce((s, a) => s + a._count.locations, 0),
      })),
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
