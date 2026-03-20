import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { getLocationDashboard } from "@/services/locations/location-dashboard.service";
import { handleApiError } from "@/lib/errors";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in required" } },
        { status: 401 }
      );
    }

    const { id } = await params;
    const dashboard = await getLocationDashboard(session.user.id, id);

    if (!dashboard) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Location not found" } },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: dashboard });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
