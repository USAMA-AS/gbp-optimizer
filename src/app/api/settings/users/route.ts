import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ error: { code: "NOT_IMPLEMENTED", message: "GET /api/settings/users" } }, { status: 501 });
}

export async function POST() {
  return NextResponse.json({ error: { code: "NOT_IMPLEMENTED", message: "POST /api/settings/users" } }, { status: 501 });
}
