import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { syncSingleLocation } from "@/services/locations/location-sync.service";
import { getAuthOptions } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
    }

    const { id } = await params;
    const result = await syncSingleLocation(id, session.user.id);
    return NextResponse.json({ data: result });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
