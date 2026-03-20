"use client";

import { SectionWrapper } from "./section-wrapper";
import type { PerformanceSnapshotPayload } from "@/types/api";

interface PerformanceSnapshotProps {
  data: PerformanceSnapshotPayload | null;
  loading?: boolean;
  error?: string | null;
}

function formatNum(n: number | null): string {
  if (n == null) return "—";
  return n.toLocaleString();
}

export function PerformanceSnapshot({
  data,
  loading,
  error,
}: PerformanceSnapshotProps) {
  const empty = !loading && !error && !data;

  return (
    <SectionWrapper
      title="Performance"
      loading={loading}
      error={error}
      empty={empty}
      emptyMessage="No performance data yet. Sync from Google to populate."
    >
      {data && (
        <div>
          <p className="text-xs text-slate-500">
            Snapshot: {new Date(data.snapshotDate).toLocaleDateString()}
          </p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs font-medium text-slate-500">Calls</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                {formatNum(data.calls)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Website clicks</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                {formatNum(data.websiteClicks)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Direction requests</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                {formatNum(data.directionRequests)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Profile views</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                {formatNum(data.profileViews)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Photo views</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                {formatNum(data.photoViews)}
              </p>
            </div>
          </div>
        </div>
      )}
    </SectionWrapper>
  );
}
