"use client";

import Link from "next/link";
import { SectionWrapper } from "./section-wrapper";
import type { PostsSummaryPayload } from "@/types/api";

interface PostsSummaryProps {
  data: PostsSummaryPayload;
  locationId: string;
  loading?: boolean;
  error?: string | null;
}

export function PostsSummary({
  data,
  locationId,
  loading,
  error,
}: PostsSummaryProps) {
  const empty = !loading && !error && data.topDrafts.length === 0 && data.publishedCount === 0;

  return (
    <SectionWrapper
      title="Posts"
      loading={loading}
      error={error}
      empty={empty}
      emptyMessage="No posts yet."
      actionHref={`/posts?locationId=${locationId}`}
      actionLabel="View posts"
    >
      <p className="text-sm text-slate-600">
        {data.draftOrReviewCount} draft / needs-review • {data.publishedCount} published
      </p>
      <ul className="mt-3 space-y-2">
        {data.topDrafts.map((p) => (
          <li
            key={p.id}
            className="flex items-start justify-between gap-3 rounded border border-slate-100 bg-slate-50 p-3"
          >
            <div>
              <p className="text-sm font-medium text-slate-900">
                {p.title ?? "Untitled post"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {p.createdAt
                  ? new Date(p.createdAt).toLocaleDateString()
                  : "—"}
              </p>
            </div>
            <span className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-700">
              {p.publishStatus ?? "—"}
            </span>
          </li>
        ))}
        {data.topDrafts.length === 0 && data.publishedCount > 0 && (
          <li className="text-sm text-slate-500">No draft posts. All published.</li>
        )}
      </ul>
    </SectionWrapper>
  );
}
