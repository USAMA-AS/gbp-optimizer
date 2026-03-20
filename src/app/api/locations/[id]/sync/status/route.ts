import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getLocation } from "@/services/locations/location.service";
import { getAuthOptions } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
    }

    const { id } = await params;
    const location = await getLocation(id);
    if (!location) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Location not found" } }, { status: 404 });
    }

    if (location.businessAccount.googleConnection.userId !== session.user.id) {
      return NextResponse.json({ error: { code: "FORBIDDEN", message: "Access denied" } }, { status: 403 });
    }

    return NextResponse.json({
      lastSyncedAt: location.lastSyncedAt?.toISOString() ?? null,
      status: location.syncStatus ?? null,
      error: location.syncError ?? null,
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
