"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Recommendation {
  id: string;
  title: string;
  summary: string | null;
  priority: string;
  status: string;
  recommendationType: string;
  createdAt: string;
  location: {
    id: string;
    locationName: string;
    businessAccount: { accountName: string };
  };
}

interface Permissions {
  canEditRecommendation: boolean;
  canSubmitForReview: boolean;
  canApproveOrReject: boolean;
  canRequestChanges: boolean;
  role: string;
}

export default function ApprovalsPage() {
  const [items, setItems] = useState<Recommendation[]>([]);
  const [permissions, setPermissions] = useState<Permissions | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actioning, setActioning] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const [statusFilter, setStatusFilter] = useState("needs_review");
  const [locationId, setLocationId] = useState("");
  const [locations, setLocations] = useState<{ id: string; locationName: string; businessAccount: { accountName: string } }[]>([]);

  async function fetchLocations() {
    const res = await fetch("/api/locations");
    const data = await res.json();
    setLocations(data.data ?? []);
  }

  async function fetchData() {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter?.trim()) params.set("status", statusFilter.trim());
      if (locationId?.trim()) params.set("locationId", locationId.trim());
      const [recRes, permRes] = await Promise.all([
        fetch(`/api/recommendations?${params.toString()}`),
        fetch("/api/me/permissions"),
      ]);
      const recData = await recRes.json();
      const permData = permRes.ok ? await permRes.json() : null;
      if (!recRes.ok) throw new Error(recData.error?.message ?? "Failed to load");
      setItems(recData.data ?? []);
      setPermissions(permData?.data ?? null);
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
  }, [statusFilter, locationId]);

  async function handleApprove(id: string) {
    setActioning(id);
    try {
      const res = await fetch(`/api/recommendations/${id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewNotes: reviewNotes[id] || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Failed to approve");
      setReviewNotes((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      await fetchData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to approve");
    } finally {
      setActioning(null);
    }
  }

  async function handleReject(id: string) {
    setActioning(id);
    try {
      const res = await fetch(`/api/recommendations/${id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewNotes: reviewNotes[id] || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Failed to reject");
      setReviewNotes((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      await fetchData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to reject");
    } finally {
      setActioning(null);
    }
  }

  async function handleRequestChanges(id: string) {
    setActioning(id);
    try {
      const res = await fetch(`/api/recommendations/${id}/request-changes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewNotes: reviewNotes[id] || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Failed to request changes");
      setReviewNotes((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      await fetchData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to request changes");
    } finally {
      setActioning(null);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">Approvals</h1>
      <p className="text-slate-600">
        Review and approve recommendations before they can be published to Google Business Profile.
      </p>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
          {error}
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-slate-900">Filters</h2>
        <div className="mt-3 flex flex-wrap gap-4">
          <div>
            <label htmlFor="filter-status" className="block text-xs text-slate-500">
              Status
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="mt-1 rounded border border-slate-300 px-2 py-1.5 text-sm"
            >
              <option value="needs_review">Needs review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="">All statuses</option>
            </select>
          </div>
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
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-12">
          <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-12 text-center">
          <p className="text-slate-600">
            No recommendations found{statusFilter ? ` with status "${statusFilter.replace(/_/g, " ")}"` : ""}.
          </p>
          <p className="mt-2 text-sm text-slate-500">
            <Link href="/recommendations" className="text-blue-600 hover:underline">
              View all recommendations
            </Link>
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {!permissions?.canApproveOrReject && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              Your role ({permissions?.role ?? "—"}) does not have permission to approve or reject. Contact an admin or strategist.
            </div>
          )}
          {items.map((r) => (
            <div
              key={r.id}
              className="rounded-lg border border-slate-200 bg-white p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex-1">
                  <Link
                    href={`/recommendations/${r.id}`}
                    className="font-medium text-slate-900 hover:underline"
                  >
                    {r.title}
                  </Link>
                  {r.summary && (
                    <p className="mt-1 text-sm text-slate-600 line-clamp-2">{r.summary}</p>
                  )}
                  <p className="mt-2 text-xs text-slate-500">
                    {r.location.locationName} · {r.recommendationType.replace(/_/g, " ")} ·{" "}
                    <span
                      className={
                        r.priority === "critical"
                          ? "text-red-600"
                          : r.priority === "high"
                            ? "text-amber-600"
                            : ""
                      }
                    >
                      {r.priority}
                    </span>
                  </p>
                </div>
                <div className="flex flex-col gap-2 sm:w-64">
                  <textarea
                    placeholder="Review notes (optional)"
                    value={reviewNotes[r.id] ?? ""}
                    onChange={(e) =>
                      setReviewNotes((prev) => ({ ...prev, [r.id]: e.target.value }))
                    }
                    className="rounded border border-slate-300 px-3 py-2 text-sm"
                    rows={2}
                  />
                  <div className="flex gap-2">
                    <Link
                      href={`/recommendations/${r.id}`}
                      className="flex-1 rounded border border-slate-300 px-3 py-2 text-center text-sm text-slate-700 hover:bg-slate-50"
                    >
                      View details
                    </Link>
                    {permissions?.canApproveOrReject && r.status === "needs_review" && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleApprove(r.id)}
                          disabled={!!actioning}
                          className="rounded bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                        >
                          {actioning === r.id ? "…" : "Approve"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReject(r.id)}
                          disabled={!!actioning}
                          className="rounded bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                        >
                          {actioning === r.id ? "…" : "Reject"}
                        </button>
                        {permissions?.canRequestChanges && (
                          <button
                            type="button"
                            onClick={() => handleRequestChanges(r.id)}
                            disabled={!!actioning}
                            className="rounded bg-amber-600 px-3 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
                          >
                            {actioning === r.id ? "…" : "Request changes"}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
