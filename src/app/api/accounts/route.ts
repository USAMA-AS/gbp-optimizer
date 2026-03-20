import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { listAccountsForUser } from "@/services/accounts/account.service";
import { getAuthOptions } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const connectionId = searchParams.get("connectionId") ?? undefined;

    const accounts = await listAccountsForUser(session.user.id, { connectionId });
    return NextResponse.json({ data: accounts });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
