import { NextResponse } from "next/server";

export async function PATCH(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return NextResponse.json({ error: { code: "NOT_IMPLEMENTED", message: `PATCH /api/settings/users/${id}` } }, { status: 501 });
}
