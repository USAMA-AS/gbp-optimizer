"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Recommendation {
  id: string;
  recommendationType: string;
  title: string;
  summary: string | null;
  priority: string;
  status: string;
  estimatedImpact: string | null;
  createdAt: string;
  location: {
    id: string;
    locationName: string;
    businessAccount: { accountName: string };
  };
}

interface Location {
  id: string;
  locationName: string;
  businessAccount: { accountName: string };
}

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "new", label: "New" },
  { value: "drafted", label: "Drafted" },
  { value: "needs_review", label: "Needs review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "published", label: "Published" },
  { value: "failed", label: "Failed" },
];

const TYPE_OPTIONS = [
  { value: "", label: "All types" },
  { value: "category", label: "Category" },
  { value: "service", label: "Service" },
  { value: "description", label: "Description" },
  { value: "post", label: "Post" },
  { value: "review_response", label: "Review response" },
  { value: "media", label: "Media" },
  { value: "attribute", label: "Attribute" },
  { value: "core_info", label: "Core info" },
];

const PRIORITY_OPTIONS = [
  { value: "", label: "All priorities" },
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const DEFAULT_ACTIONABLE_STATUSES = "new,drafted,needs_review";

function buildQuery(params: {
  locationId?: string;
  status?: string;
  statusIn?: string;
  type?: string;
  priority?: string;
}) {
  const q = new URLSearchParams();
  if (params.locationId) q.set("locationId", params.locationId);
  if (params.status) q.set("status", params.status);
  if (params.statusIn) q.set("statusIn", params.statusIn);
  if (params.type) q.set("type", params.type);
  if (params.priority) q.set("priority", params.priority);
  return q.toString();
}

export default function RecommendationsPage() {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [generating, setGenerating] = useState<string | null>(null);

  const [locationId, setLocationId] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [priority, setPriority] = useState("");

  async function fetchLocations() {
    const res = await fetch("/api/locations");
    const data = await res.json();
    setLocations(data.data ?? []);
  }

  async function fetchRecommendations() {
    setLoading(true);
    setError(null);
    try {
      const q = buildQuery({
        locationId: locationId || undefined,
        status: status || undefined,
        statusIn: !status ? DEFAULT_ACTIONABLE_STATUSES : undefined,
        type: type || undefined,
        priority: priority || undefined,
      });
      const res = await fetch(`/api/recommendations${q ? `?${q}` : ""}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Failed to load");
      setRecommendations(data.data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load recommendations.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchLocations();
  }, []);

  useEffect(() => {
    fetchRecommendations();
  }, [locationId, status, type, priority]);

  async function handleGenerate(locId: string) {
    setGenerating(locId);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/recommendations/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locationId: locId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Generation failed");
      setMessage(`Generated ${data.data?.created ?? 0} recommendations for this location.`);
      await fetchRecommendations();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed.");
    } finally {
      setGenerating(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Recommendations</h1>
        <Link
          href="/locations"
          className="text-sm text-slate-600 hover:underline"
        >
          View locations
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800" role="status">
          {message}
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
              <option value="">All locations</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.locationName} ({loc.businessAccount.accountName})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-status" className="block text-xs text-slate-500">
              Status
            </label>
            <select
              id="filter-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-1 rounded border border-slate-300 px-2 py-1.5 text-sm"
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value || "all"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-type" className="block text-xs text-slate-500">
              Type
            </label>
            <select
              id="filter-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="mt-1 rounded border border-slate-300 px-2 py-1.5 text-sm"
            >
              {TYPE_OPTIONS.map((o) => (
                <option key={o.value || "all"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-priority" className="block text-xs text-slate-500">
              Priority
            </label>
            <select
              id="filter-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="mt-1 rounded border border-slate-300 px-2 py-1.5 text-sm"
            >
              {PRIORITY_OPTIONS.map((o) => (
                <option key={o.value || "all"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
          </div>
        ) : recommendations.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-slate-600">No recommendations found.</p>
            <p className="mt-2 text-sm text-slate-500">
              Generate recommendations for a location from its{" "}
              <Link href="/locations" className="text-blue-600 hover:underline">
                dashboard
              </Link>
              , or use the generate button below.
            </p>
            {locations.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {locations.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => handleGenerate(loc.id)}
                    disabled={!!generating}
                    className="rounded bg-slate-900 px-3 py-2 text-sm text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {generating === loc.id ? "Generating…" : `Generate for ${loc.locationName}`}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">Title</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">Type</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">Priority</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">Location</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {recommendations.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3">
                      <Link
                        href={`/recommendations/${r.id}`}
                        className="font-medium text-slate-900 hover:underline"
                      >
                        {r.title}
                      </Link>
                      {r.summary && (
                        <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{r.summary}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {r.recommendationType.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${
                          r.priority === "critical"
                            ? "bg-red-100 text-red-800"
                            : r.priority === "high"
                              ? "bg-amber-100 text-amber-800"
                              : r.priority === "medium"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {r.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">{r.status}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      <Link href={`/locations/${r.location.id}`} className="hover:underline">
                        {r.location.locationName}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/recommendations/${r.id}`}
                        className="text-sm text-blue-600 hover:underline"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!loading && recommendations.length > 0 && locations.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-medium text-slate-700">Generate new recommendations</p>
          <p className="mt-1 text-xs text-slate-500">
            Replace new/drafted recommendations for a location with a fresh analysis.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {locations.map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => handleGenerate(loc.id)}
                disabled={!!generating}
                className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                {generating === loc.id ? "Generating…" : loc.locationName}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
