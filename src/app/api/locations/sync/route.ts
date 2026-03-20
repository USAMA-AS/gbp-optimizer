import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { syncLocationsFromGoogle } from "@/services/locations/location-sync.service";
import { getAuthOptions } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const connectionId = body.connectionId as string | undefined;
    const accountIds = body.accountIds as string[] | undefined;

    if (!connectionId) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "connectionId is required" } },
        { status: 400 }
      );
    }

    const result = await syncLocationsFromGoogle(connectionId, session.user.id, accountIds);
    return NextResponse.json({ data: result });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
