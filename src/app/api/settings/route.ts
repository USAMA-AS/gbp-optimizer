import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ error: { code: "NOT_IMPLEMENTED", message: "GET /api/settings" } }, { status: 501 });
}

export async function PATCH() {
  return NextResponse.json({ error: { code: "NOT_IMPLEMENTED", message: "PATCH /api/settings" } }, { status: 501 });
}
