import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { getOperationalReport } from "@/services/reports/operational-report.service";
import { handleApiError } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(getAuthOptions());
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in required" } },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const locationId = searchParams.get("locationId") ?? undefined;
    const dateFrom = searchParams.get("dateFrom") ?? undefined;
    const dateTo = searchParams.get("dateTo") ?? undefined;

    const report = await getOperationalReport(session.user.id, {
      locationId,
      dateFrom,
      dateTo,
    });

    if (!report) {
      return NextResponse.json({
        data: null,
        message: "No locations accessible. Connect Google and sync to see reports.",
      });
    }

    return NextResponse.json({
      data: {
        ...report,
        locationHealth: report.locationHealth.map((loc) => ({
          ...loc,
          lastSyncedAt: loc.lastSyncedAt?.toISOString() ?? null,
        })),
      },
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
