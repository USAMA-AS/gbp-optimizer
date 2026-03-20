"use client";

import { SectionWrapper } from "./section-wrapper";
import type { ProfileHealthCard } from "@/types/api";

function formatScore(score: number | null): string {
  if (typeof score !== "number") return "—";
  return String(score);
}

interface ProfileHealthSummaryProps {
  healthCards: ProfileHealthCard[];
  loading?: boolean;
  error?: string | null;
}

export function ProfileHealthSummary({
  healthCards,
  loading,
  error,
}: ProfileHealthSummaryProps) {
  const empty = !loading && !error && healthCards.length === 0;

  return (
    <SectionWrapper
      title="Profile health"
      loading={loading}
      error={error}
      empty={empty}
      emptyMessage="No health scores available yet."
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {healthCards.map((card) => (
          <div
            key={card.key}
            className="rounded-md border border-slate-100 bg-slate-50 p-3"
          >
            <p className="text-xs font-medium text-slate-600">{card.label}</p>
            <p className="mt-1 text-lg font-semibold text-slate-900">
              {formatScore(card.score)}
            </p>
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}
