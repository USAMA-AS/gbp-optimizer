import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { getServiceSuggestions } from "@/services/services/service-manager";
import { handleApiError } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in required" } },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const locationId = searchParams.get("locationId");

    if (!locationId) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "locationId is required" } },
        { status: 400 }
      );
    }

    const suggestion = await getServiceSuggestions(locationId, session.user.id);

    return NextResponse.json({ data: suggestion });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
