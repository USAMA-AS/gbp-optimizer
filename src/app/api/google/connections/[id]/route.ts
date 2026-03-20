import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { revokeConnection } from "@/services/google/google-connection.service";
import { getAuthOptions } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
    }

    const { id } = await params;
    await revokeConnection(id, session.user.id);
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
