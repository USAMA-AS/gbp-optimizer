"use client";

import Link from "next/link";
import { SectionWrapper } from "./section-wrapper";
import type { ReviewsSummaryPayload } from "@/types/api";

function formatMaybeNumber(n: number | null): string {
  if (typeof n !== "number") return "—";
  return String(n);
}

interface ReviewsSummaryProps {
  data: ReviewsSummaryPayload;
  locationId: string;
  loading?: boolean;
  error?: string | null;
}

export function ReviewsSummary({
  data,
  locationId,
  loading,
  error,
}: ReviewsSummaryProps) {
  const empty = !loading && !error && data.totalCount === 0;

  return (
    <SectionWrapper
      title="Reviews"
      loading={loading}
      error={error}
      empty={empty}
      emptyMessage="No reviews yet."
      actionHref={`/reviews?locationId=${locationId}`}
      actionLabel="View reviews"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <p className="text-xs font-medium text-slate-500">Pending</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">
            {data.pendingCount}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Total</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">
            {data.totalCount}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Avg rating</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">
            {formatMaybeNumber(data.avgRating)}
          </p>
        </div>
      </div>

      {data.pendingSample.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-medium text-slate-600">Latest pending</p>
          <ul className="mt-2 space-y-2">
            {data.pendingSample.map((r) => (
              <li
                key={r.id}
                className="rounded border border-slate-100 bg-slate-50 p-3"
              >
                <p className="text-sm font-medium text-slate-900">
                  {r.reviewerName ?? "Anonymous"}
                </p>
                <p className="text-xs text-slate-500">
                  {r.rating != null ? `${r.rating} stars` : "No rating"}
                </p>
                {r.reviewDate && (
                  <p className="text-xs text-slate-500">
                    {new Date(r.reviewDate).toLocaleDateString()}
                  </p>
                )}
                {r.reviewText && (
                  <p className="mt-2 text-sm text-slate-700 line-clamp-2">
                    {r.reviewText}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </SectionWrapper>
  );
}
