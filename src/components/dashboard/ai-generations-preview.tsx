"use client";

import { useEffect, useState } from "react";
import { SectionWrapper } from "./section-wrapper";

interface AiGeneration {
  id: string;
  draftType: string;
  entityType: string;
  entityId: string | null;
  modelUsed: string | null;
  outputPreview: string | null;
  createdAt: string;
}

interface AiGenerationsPreviewProps {
  locationId: string;
}

const DRAFT_TYPE_LABELS: Record<string, string> = {
  business_description: "Business description",
  service_description: "Service description",
  post: "Post",
  review_response: "Review response",
  recommendation_rationale: "Rationale",
};

export function AiGenerationsPreview({ locationId }: AiGenerationsPreviewProps) {
  const [items, setItems] = useState<AiGeneration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!locationId) return;
    setLoading(true);
    fetch(`/api/ai/generations?locationId=${locationId}&limit=5`)
      .then((res) => res.json())
      .then((data) => {
        setItems(data.data ?? []);
      })
      .catch(() => setError("Failed to load"))
      .finally(() => setLoading(false));
  }, [locationId]);

  const empty = !loading && !error && items.length === 0;

  return (
    <SectionWrapper
      title="AI draft history"
      loading={loading}
      error={error}
      empty={empty}
      emptyMessage="No AI-generated drafts yet."
    >
      <ul className="space-y-2">
        {items.slice(0, 5).map((item) => (
          <li key={item.id} className="rounded border border-slate-100 bg-slate-50 p-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-700">
                {DRAFT_TYPE_LABELS[item.draftType] ?? item.draftType}
              </span>
              <span className="text-xs text-slate-500">
                {new Date(item.createdAt).toLocaleDateString()}
              </span>
            </div>
            {item.outputPreview && (
              <p className="mt-1 line-clamp-1 text-xs text-slate-600">
                {item.outputPreview}
              </p>
            )}
          </li>
        ))}
      </ul>
    </SectionWrapper>
  );
}
