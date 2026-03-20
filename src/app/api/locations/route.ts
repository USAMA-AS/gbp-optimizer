import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { listLocationsForUser } from "@/services/locations/location.service";
import { getAuthOptions } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const accountId = searchParams.get("accountId") ?? undefined;

    const locations = await listLocationsForUser(session.user.id, { accountId });
    return NextResponse.json({ data: locations });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
