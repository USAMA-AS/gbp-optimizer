import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { getUserContext, setUserContext } from "@/services/user-context";
import { handleApiError } from "@/lib/errors";

export async function GET() {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
    }

    const context = await getUserContext(session.user.id);
    return NextResponse.json({ data: context });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const selectedAccountId = body.selectedAccountId as string | null | undefined;
    const selectedLocationId = body.selectedLocationId as string | null | undefined;

    const context = await setUserContext(session.user.id, {
      ...(selectedAccountId !== undefined && { selectedAccountId }),
      ...(selectedLocationId !== undefined && { selectedLocationId }),
    });

    return NextResponse.json({ data: context });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
