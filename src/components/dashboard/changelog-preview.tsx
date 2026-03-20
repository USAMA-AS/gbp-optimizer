"use client";

import Link from "next/link";
import { SectionWrapper } from "./section-wrapper";
import type { ChangelogPreviewPayload } from "@/types/api";

interface ChangelogPreviewProps {
  data: ChangelogPreviewPayload;
  locationId: string;
  loading?: boolean;
  error?: string | null;
}

export function ChangelogPreview({
  data,
  locationId,
  loading,
  error,
}: ChangelogPreviewProps) {
  const empty = !loading && !error && data.items.length === 0;

  return (
    <SectionWrapper
      title="Changelog"
      loading={loading}
      error={error}
      empty={empty}
      emptyMessage="No changes yet."
      actionHref={`/changelog?locationId=${locationId}`}
      actionLabel="View changelog"
    >
      <p className="text-sm text-slate-600">Recent profile changes</p>
      <ul className="mt-3 space-y-2">
        {data.items.map((c) => (
          <li
            key={c.id}
            className="flex items-start justify-between gap-3 rounded border border-slate-100 bg-slate-50 p-3"
          >
            <div>
              <p className="text-sm font-medium text-slate-900">
                {c.actionType} {c.entityType}
              </p>
              {c.recommendationTitle && (
                <p className="mt-1 text-xs text-slate-500">
                  {c.recommendationTitle}
                </p>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {c.createdAt
                ? new Date(c.createdAt).toLocaleDateString()
                : "—"}
            </p>
          </li>
        ))}
      </ul>
    </SectionWrapper>
  );
}
