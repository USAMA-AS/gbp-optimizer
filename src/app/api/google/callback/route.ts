import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { completeConnection } from "@/services/google/google-connection.service";
import { getAuthOptions } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.redirect(new URL("/login?error=SessionRequired", req.url));
    }

    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const error = searchParams.get("error");

    if (error) {
      const errorUrl = new URL("/accounts", req.url);
      errorUrl.searchParams.set("error", error === "access_denied" ? "cancelled" : error);
      return NextResponse.redirect(errorUrl);
    }

    if (!code || !state) {
      const errorUrl = new URL("/accounts", req.url);
      errorUrl.searchParams.set("error", "invalid_callback");
      return NextResponse.redirect(errorUrl);
    }

    const { connectionId } = await completeConnection(code, state, session.user.id);
    const successUrl = new URL("/accounts", req.url);
    successUrl.searchParams.set("connected", connectionId);
    return NextResponse.redirect(successUrl);
  } catch (e) {
    const { status, body } = handleApiError(e);
    const errorUrl = new URL("/accounts", req.url);
    errorUrl.searchParams.set("error", "connection_failed");
    return NextResponse.redirect(errorUrl);
  }
}
