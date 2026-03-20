import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({ error: { code: "NOT_IMPLEMENTED", message: "POST /api/posts/draft" } }, { status: 501 });
}
