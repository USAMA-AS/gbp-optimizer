"use client";

import { SectionWrapper } from "./section-wrapper";
import type { CoreBusinessInfoPayload } from "@/types/api";

interface CoreBusinessInfoProps {
  data: CoreBusinessInfoPayload;
  locationId?: string;
  loading?: boolean;
  error?: string | null;
}

function InfoRow({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-0.5 text-sm text-slate-900">{value}</p>
    </div>
  );
}

export function CoreBusinessInfo({
  data,
  locationId,
  loading,
  error,
}: CoreBusinessInfoProps) {
  const hasAny =
    data.primaryPhone ||
    data.websiteUrl ||
    data.addressFormatted ||
    data.descriptionPreview ||
    data.hasHours ||
    data.hasAttributes ||
    data.categoriesSummary ||
    data.locationType;
  const empty = !loading && !error && !hasAny;

  return (
    <SectionWrapper
      title="Core business info"
      loading={loading}
      error={error}
      empty={empty}
      emptyMessage="No business info available. Sync from Google to populate."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <InfoRow label="Phone" value={data.primaryPhone} />
        {data.websiteUrl && (
          <div>
            <p className="text-xs font-medium text-slate-500">Website</p>
            <a
              href={data.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-0.5 block text-sm text-blue-600 hover:underline"
            >
              {data.websiteUrl}
            </a>
          </div>
        )}
        <InfoRow label="Address" value={data.addressFormatted} />
        <InfoRow label="Location type" value={data.locationType} />
        {data.hasHours && (
          <div>
            <p className="text-xs font-medium text-slate-500">Hours</p>
            <p className="mt-0.5 text-sm text-slate-900">Configured</p>
          </div>
        )}
        {data.hasAttributes && (
          <div>
            <p className="text-xs font-medium text-slate-500">Attributes</p>
            <p className="mt-0.5 text-sm text-slate-900">Configured</p>
          </div>
        )}
      </div>
      {data.categoriesSummary && (
        <div className="mt-4">
          <p className="text-xs font-medium text-slate-500">Categories</p>
          <p className="mt-1 text-sm text-slate-700">{data.categoriesSummary}</p>
        </div>
      )}
      {data.descriptionPreview && (
        <div className="mt-4">
          <p className="text-xs font-medium text-slate-500">Description</p>
          <p className="mt-1 text-sm text-slate-700">{data.descriptionPreview}</p>
        </div>
      )}
      {locationId && (
        <div className="mt-4">
          <a
            href={`/recommendations?locationId=${locationId}`}
            className="text-sm text-blue-600 hover:underline"
          >
            View recommendations
          </a>
        </div>
      )}
    </SectionWrapper>
  );
}
