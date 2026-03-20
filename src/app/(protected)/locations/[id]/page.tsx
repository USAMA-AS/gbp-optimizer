"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  LocationOverview,
  ProfileHealthSummary,
  CoreBusinessInfo,
  ServicesSummary,
  ReviewsSummary,
  PostsSummary,
  RecommendationsSummary,
  ChangelogPreview,
} from "@/components/dashboard";
import type { DashboardPayload } from "@/types/api";

export default function LocationDashboardPage() {
  const params = useParams();
  const router = useRouter();
  const locationId = params.id as string;

  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [syncing, setSyncing] = useState(false);

  async function fetchDashboard() {
    if (!locationId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/locations/${locationId}/dashboard`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to load dashboard");
      setData(json.data as DashboardPayload);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  async function handleRetrySync() {
    if (!locationId) return;
    setSyncing(true);
    setError(null);
    try {
      const res = await fetch(`/api/locations/${locationId}/sync`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Sync failed");
      await fetchDashboard();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  }

  async function handleGenerate() {
    if (!locationId) return;
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/recommendations/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locationId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Generation failed");
      await fetchDashboard();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  }

  useEffect(() => {
    fetchDashboard();
  }, [locationId]);

  if (!locationId) {
    router.replace("/locations");
    return null;
  }

  if (loading && !data) {
    return (
      <div className="flex min-h-[200px] items-center justify-center">
        <div className="flex items-center gap-2 text-slate-600">
          <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
          Loading dashboard…
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="space-y-4">
        <a href="/locations" className="text-sm text-slate-600 hover:underline">
          ← Locations
        </a>
        <div
          className="rounded-lg border border-red-200 bg-red-50 p-6 text-red-800"
          role="alert"
        >
          <p className="font-medium">Could not load dashboard</p>
          <p className="mt-1 text-sm">{error}</p>
          <a
            href="/locations"
            className="mt-4 inline-block text-sm font-medium text-red-700 underline hover:no-underline"
          >
            Back to locations
          </a>
        </div>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const {
    overview,
    healthCards,
    coreBusinessInfo,
    servicesSummary,
    reviewsSummary,
    postsSummary,
    recommendationsSummary,
    changelogPreview,
    latestAudit,
  } = data;

  return (
    <div className="space-y-6">
      <LocationOverview
        locationId={locationId}
        overview={overview}
        latestAuditDate={latestAudit?.auditDate}
        onRetrySync={handleRetrySync}
        syncing={syncing}
      />

      <ProfileHealthSummary
        healthCards={healthCards}
        loading={loading}
        error={error}
      />

      <CoreBusinessInfo
        data={coreBusinessInfo}
        locationId={locationId}
        loading={loading}
        error={error}
      />

      <ServicesSummary
        data={servicesSummary}
        locationId={locationId}
        loading={loading}
        error={error}
      />

      <ReviewsSummary
        data={reviewsSummary}
        locationId={locationId}
        loading={loading}
        error={error}
      />

      <PostsSummary
        data={postsSummary}
        locationId={locationId}
        loading={loading}
        error={error}
      />

      <RecommendationsSummary
        data={recommendationsSummary}
        locationId={locationId}
        loading={loading}
        error={error}
        onGenerate={handleGenerate}
        generating={generating}
      />

      <ChangelogPreview
        data={changelogPreview}
        locationId={locationId}
        loading={loading}
        error={error}
      />
    </div>
  );
}
