import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import {
  listConnections,
  initiateConnection,
  checkGmbConfig,
} from "@/services/google/google-connection.service";
import { getAuthOptions } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";

export async function GET() {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
    }

    const connections = await listConnections(session.user.id);
    return NextResponse.json({
      data: connections,
      gmbConfigured: checkGmbConfig(),
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}

export async function POST() {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
    }

    const { redirectUrl, connectionId } = await initiateConnection(session.user.id);
    return NextResponse.json({ redirectUrl, connectionId });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
