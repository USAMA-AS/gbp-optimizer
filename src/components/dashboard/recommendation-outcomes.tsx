"use client";

import Link from "next/link";
import { SectionWrapper } from "./section-wrapper";
import type { RecommendationOutcomeSummary } from "@/types/api";

interface RecommendationOutcomesProps {
  data: RecommendationOutcomeSummary | null;
  locationId: string;
  loading?: boolean;
  error?: string | null;
}

export function RecommendationOutcomes({
  data,
  locationId,
  loading,
  error,
}: RecommendationOutcomesProps) {
  const empty = !loading && !error && (!data || (data.publishedCount === 0 && data.failedCount === 0));

  return (
    <SectionWrapper
      title="Recommendation outcomes"
      loading={loading}
      error={error}
      empty={empty}
      emptyMessage="No published or failed recommendations yet."
      actionHref={`/changelog?locationId=${locationId}`}
      actionLabel="View changelog"
    >
      {data && (data.publishedCount > 0 || data.failedCount > 0) && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-green-100 bg-green-50 p-4">
            <p className="text-xs font-medium text-green-800">Published</p>
            <p className="mt-1 text-2xl font-semibold text-green-900">
              {data.publishedCount}
            </p>
            <p className="mt-1 text-xs text-green-700">Successfully sent to Google</p>
          </div>
          <div className="rounded-lg border border-red-100 bg-red-50 p-4">
            <p className="text-xs font-medium text-red-800">Failed</p>
            <p className="mt-1 text-2xl font-semibold text-red-900">
              {data.failedCount}
            </p>
            <p className="mt-1 text-xs text-red-700">Require retry</p>
          </div>
        </div>
      )}
    </SectionWrapper>
  );
}
