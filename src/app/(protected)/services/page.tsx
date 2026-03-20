"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useLocationContext } from "@/hooks/use-location-context";
import { StatusBadge } from "@/components/shared/status-badge";

interface ServiceListItem {
  id: string;
  externalServiceId: string | null;
  serviceName: string;
  description: string | null;
  categoryGroup: string | null;
  status: string;
  publishStatus: string | null;
}

interface ServiceSuggestion {
  message: string;
  currentCount: number;
  recommendedCount: number;
  suggestedNames?: string[];
}

interface Location {
  id: string;
  locationName: string;
  businessAccount: { accountName: string };
}

function ServicesPageContent() {
  const [services, setServices] = useState<ServiceListItem[]>([]);
  const [suggestion, setSuggestion] = useState<ServiceSuggestion | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { context, loading: contextLoading } = useLocationContext();
  const [locationId, setLocationId] = useState("");
  const [publishStatusFilter, setPublishStatusFilter] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);

  const searchParams = useSearchParams();
  const initialLocation = searchParams?.get("locationId") ?? "";

  async function fetchLocations() {
    const res = await fetch("/api/locations");
    const data = await res.json();
    setLocations(data.data ?? []);
  }

  async function fetchData() {
    if (!locationId) {
      setServices([]);
      setSuggestion(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const q = new URLSearchParams({ locationId });
      if (publishStatusFilter) q.set("publishStatus", publishStatusFilter);
      const [svcRes, sugRes] = await Promise.all([
        fetch(`/api/services?${q.toString()}`),
        fetch(`/api/services/suggestions?locationId=${locationId}`),
      ]);
      const svcData = await svcRes.json();
      const sugData = await sugRes.json();
      if (!svcRes.ok) throw new Error(svcData.error?.message ?? "Failed to load");
      setServices(svcData.data ?? []);
      setSuggestion(sugData.data ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchLocations();
  }, []);

  useEffect(() => {
    fetchData();
  }, [locationId, publishStatusFilter]);

  useEffect(() => {
    if (contextLoading) return;
    const fromContext = context?.selectedLocationId ?? null;
    const fromUrl = initialLocation || null;
    const preferred = fromUrl || fromContext;
    if (preferred && !locationId) setLocationId(preferred);
  }, [contextLoading, context?.selectedLocationId, initialLocation]);

  async function handleCreate() {
    if (!locationId || !newName.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locationId,
          serviceName: newName.trim(),
          description: newDesc.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Failed to create");
      setNewName("");
      setNewDesc("");
      setShowAddForm(false);
      await fetchData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Services</h1>
        <Link href="/locations" className="text-sm text-slate-600 hover:underline">
          View locations
        </Link>
      </div>

      {error && (
        <div
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          role="alert"
        >
          {error}
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-slate-900">Filters</h2>
        <div className="mt-3 flex flex-wrap gap-4">
          <div>
            <label htmlFor="filter-location" className="block text-xs text-slate-500">
              Location
            </label>
            <select
              id="filter-location"
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="mt-1 rounded border border-slate-300 px-2 py-1.5 text-sm"
            >
              <option value="">Select location</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.locationName} ({loc.businessAccount.accountName})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-status" className="block text-xs text-slate-500">
              Publish status
            </label>
            <select
              id="filter-status"
              value={publishStatusFilter}
              onChange={(e) => setPublishStatusFilter(e.target.value)}
              className="mt-1 rounded border border-slate-300 px-2 py-1.5 text-sm"
            >
              <option value="">All</option>
              <option value="draft">Draft</option>
              <option value="needs_review">Needs review</option>
              <option value="approved">Approved</option>
              <option value="published">Published</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>
      </div>

      {!locationId ? (
        <div className="rounded-lg border border-slate-200 bg-white p-12 text-center">
          <p className="text-slate-600">Select a location to view and manage services.</p>
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center rounded-lg border border-slate-200 bg-white p-12">
          <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
        </div>
      ) : (
        <div className="space-y-6">
          {suggestion && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
              <h3 className="text-sm font-semibold text-amber-900">
                Missing service suggestions
              </h3>
              <p className="mt-1 text-sm text-amber-800">{suggestion.message}</p>
              {suggestion.suggestedNames && suggestion.suggestedNames.length > 0 && (
                <p className="mt-2 text-xs text-amber-700">
                  Example names: {suggestion.suggestedNames.join(", ")}
                </p>
              )}
            </div>
          )}

          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Current services ({services.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowAddForm(!showAddForm)}
                className="rounded bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
              >
                {showAddForm ? "Cancel" : "Add service"}
              </button>
            </div>

            {showAddForm && (
              <div className="border-b border-slate-100 bg-slate-50 p-4">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-slate-500">
                      Service name
                    </label>
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="e.g. Consultation"
                      className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500">
                      Description (optional)
                    </label>
                    <textarea
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                      placeholder="Brief description of this service"
                      className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                      rows={2}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCreate}
                    disabled={creating || !newName.trim()}
                    className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {creating ? "Adding…" : "Add"}
                  </button>
                </div>
              </div>
            )}

            {services.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                <p>No services yet.</p>
                <p className="mt-1 text-sm">
                  Add a service above or sync from Google.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {services.map((s) => (
                  <li key={s.id} className="flex items-start justify-between gap-4 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/services/${s.id}`}
                        className="font-medium text-slate-900 hover:underline"
                      >
                        {s.serviceName}
                      </Link>
                      {s.categoryGroup && (
                        <p className="text-xs text-slate-500">{s.categoryGroup}</p>
                      )}
                      {s.description && (
                        <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                          {s.description}
                        </p>
                      )}
                    </div>
                    <StatusBadge
                      status={
                        s.externalServiceId && !s.publishStatus
                          ? "synced"
                          : s.publishStatus ?? "draft"
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ServicesPage() {
  return (
    <Suspense fallback={<div className="text-slate-600">Loading…</div>}>
      <ServicesPageContent />
    </Suspense>
  );
}
