import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { listReviews } from "@/services/reviews/review.service";
import { requireLocationForUser } from "@/services/recommendations/analysis-data-loader";
import { handleApiError } from "@/lib/errors";
import type { ResponseStatus } from "@prisma/client";

const VALID_RESPONSE_STATUSES: ResponseStatus[] = ["responded", "pending"];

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
    const locationId = searchParams.get("locationId");
    const responseStatus = searchParams.get("responseStatus") as ResponseStatus | null;
    const rating = searchParams.get("rating");
    const ratingMin = searchParams.get("ratingMin");
    const ratingMax = searchParams.get("ratingMax");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const sentimentMin = searchParams.get("sentimentMin");
    const sentimentMax = searchParams.get("sentimentMax");

    if (!locationId) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "locationId is required" } },
        { status: 400 }
      );
    }

    if (responseStatus && !VALID_RESPONSE_STATUSES.includes(responseStatus)) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid responseStatus" } },
        { status: 400 }
      );
    }

    await requireLocationForUser(locationId, session.user.id);
    const filters: Parameters<typeof listReviews>[1] = {
      responseStatus: responseStatus ?? undefined,
    };
    if (rating != null && rating !== "") {
      const r = parseInt(rating, 10);
      if (!Number.isNaN(r)) filters.rating = r;
    }
    if (ratingMin != null && ratingMin !== "") {
      const r = parseInt(ratingMin, 10);
      if (!Number.isNaN(r)) filters.ratingMin = r;
    }
    if (ratingMax != null && ratingMax !== "") {
      const r = parseInt(ratingMax, 10);
      if (!Number.isNaN(r)) filters.ratingMax = r;
    }
    if (dateFrom) filters.dateFrom = dateFrom;
    if (dateTo) filters.dateTo = dateTo;
    if (sentimentMin != null && sentimentMin !== "") {
      const s = parseFloat(sentimentMin);
      if (!Number.isNaN(s)) filters.sentimentMin = s;
    }
    if (sentimentMax != null && sentimentMax !== "") {
      const s = parseFloat(sentimentMax);
      if (!Number.isNaN(s)) filters.sentimentMax = s;
    }

    const reviews = await listReviews(locationId, filters);

    return NextResponse.json({
      data: reviews.map((r) => ({
        ...r,
        reviewDate: r.reviewDate?.toISOString() ?? null,
        respondedAt: r.respondedAt?.toISOString() ?? null,
      })),
    });
  } catch (e) {
    const { status, body } = handleApiError(e);
    return NextResponse.json(body, { status });
  }
}
