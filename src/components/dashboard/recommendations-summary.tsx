"use client";

import Link from "next/link";
import { SectionWrapper } from "./section-wrapper";
import type { RecommendationsSummaryPayload } from "@/types/api";

interface RecommendationsSummaryProps {
  data: RecommendationsSummaryPayload;
  locationId: string;
  loading?: boolean;
  error?: string | null;
  onGenerate?: () => void;
  generating?: boolean;
}

export function RecommendationsSummary({
  data,
  locationId,
  loading,
  error,
  onGenerate,
  generating,
}: RecommendationsSummaryProps) {
  const empty = !loading && !error && data.items.length === 0;

  return (
    <SectionWrapper
      title="Recommendations"
      loading={loading}
      error={error}
      empty={empty}
      emptyMessage="No pending recommendations. Generate to analyze this location."
      actionHref="/recommendations"
      actionLabel="View all"
    >
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-slate-600">
          {data.pendingCount} pending recommendation{data.pendingCount !== 1 ? "s" : ""}
        </p>
        {onGenerate && (
          <button
            type="button"
            onClick={onGenerate}
            disabled={generating}
            className="rounded bg-slate-900 px-2 py-1 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {generating ? "Generating…" : "Generate"}
          </button>
        )}
      </div>
      <ul className="mt-3 space-y-2">
        {data.items.map((r) => (
          <li
            key={r.id}
            className="rounded border border-slate-100 bg-slate-50 p-3"
          >
            <div className="flex items-start justify-between gap-3">
              <Link
                href={`/recommendations/${r.id}`}
                className="text-sm font-medium text-slate-900 hover:underline"
              >
                {r.title}
              </Link>
              <span className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-700">
                {r.priority}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {r.recommendationType} • {r.status}
            </p>
          </li>
        ))}
      </ul>
    </SectionWrapper>
  );
}
