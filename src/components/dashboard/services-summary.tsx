"use client";

import { SectionWrapper } from "./section-wrapper";
import type { ServicesSummaryPayload } from "@/types/api";

interface ServicesSummaryProps {
  data: ServicesSummaryPayload;
  locationId: string;
  loading?: boolean;
  error?: string | null;
}

export function ServicesSummary({
  data,
  locationId,
  loading,
  error,
}: ServicesSummaryProps) {
  const empty = !loading && !error && data.topServices.length === 0;

  return (
    <SectionWrapper
      title="Services"
      loading={loading}
      error={error}
      empty={empty}
      emptyMessage="No services yet. Sync from Google or add manually."
      actionHref={`/services?locationId=${locationId}`}
      actionLabel="View services"
    >
      <p className="text-sm text-slate-600">{data.activeCount} active services</p>
      <ul className="mt-3 space-y-2">
        {data.topServices.map((s) => (
          <li key={s.id} className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-900">{s.serviceName}</p>
              {s.categoryGroup && (
                <p className="text-xs text-slate-500">{s.categoryGroup}</p>
              )}
            </div>
            <span className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-700">
              {s.status}
            </span>
          </li>
        ))}
      </ul>
    </SectionWrapper>
  );
}
