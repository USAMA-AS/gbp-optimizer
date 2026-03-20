import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ error: { code: "NOT_IMPLEMENTED", message: "GET /api/approvals/pending" } }, { status: 501 });
}
