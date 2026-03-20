"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorAlert } from "@/components/shared/error-alert";

interface ChangelogEntry {
  id: string;
  entityType: string;
  actionType: string;
  entityId: string | null;
  publishResult: string | null;
  publishError: string | null;
  previousValueJson: unknown;
  newValueJson: unknown;
  createdAt: string;
  publishedAt: string | null;
  location: {
    id: string;
    locationName: string;
    businessAccount: { accountName: string };
  };
  recommendation: { id: string; title: string; recommendationType: string } | null;
  approvedByUser: { id: string; name: string | null; email: string } | null;
  publishedByUser: { id: string; name: string | null; email: string } | null;
}

interface Location {
  id: string;
  locationName: string;
  businessAccount: { accountName: string };
}

const ENTITY_OPTIONS = [
  { value: "", label: "All entities" },
  { value: "recommendation", label: "Recommendation" },
  { value: "business_description", label: "Business description" },
  { value: "service", label: "Service" },
  { value: "post", label: "Post" },
  { value: "review_response", label: "Review response" },
  { value: "attribute", label: "Attribute" },
  { value: "category", label: "Category" },
];

const ACTION_OPTIONS = [
  { value: "", label: "All actions" },
  { value: "submitted", label: "Submitted for review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "request_changes", label: "Request changes" },
  { value: "create", label: "Create" },
  { value: "update", label: "Update" },
  { value: "delete", label: "Delete" },
];

const PUBLISH_RESULT_OPTIONS = [
  { value: "", label: "Any result" },
  { value: "success", label: "Published" },
  { value: "failed", label: "Publish failed" },
  { value: "pending", label: "Pending" },
];

function buildQuery(params: {
  locationId?: string;
  entityType?: string;
  actionType?: string;
  publishResult?: string;
  userId?: string;
  dateFrom?: string;
  dateTo?: string;
}) {
  const q = new URLSearchParams();
  if (params.locationId) q.set("locationId", params.locationId);
  if (params.entityType) q.set("entityType", params.entityType);
  if (params.actionType) q.set("actionType", params.actionType);
  if (params.publishResult) q.set("publishResult", params.publishResult);
  if (params.userId) q.set("userId", params.userId);
  if (params.dateFrom) q.set("dateFrom", params.dateFrom);
  if (params.dateTo) q.set("dateTo", params.dateTo);
  return q.toString();
}

function ChangelogPageContent() {
  const searchParams = useSearchParams();
  const [entries, setEntries] = useState<ChangelogEntry[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [locationId, setLocationId] = useState(searchParams?.get("locationId") ?? "");
  const [entityType, setEntityType] = useState(searchParams?.get("entityType") ?? "");
  const [actionType, setActionType] = useState(searchParams?.get("actionType") ?? "");
  const [publishResult, setPublishResult] = useState(searchParams?.get("publishResult") ?? "");
  const [myActionsOnly, setMyActionsOnly] = useState(searchParams?.get("userId") === "me");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState(searchParams?.get("dateFrom") ?? "");
  const [dateTo, setDateTo] = useState(searchParams?.get("dateTo") ?? "");

  async function fetchLocations() {
    const res = await fetch("/api/locations");
    const data = await res.json();
    setLocations(data.data ?? []);
  }

  async function fetchMe() {
    const res = await fetch("/api/me/permissions");
    const data = await res.json();
    if (data?.data) setCurrentUserId(data.data.userId ?? null);
  }

  async function fetchChangelog() {
    setLoading(true);
    setError(null);
    try {
      const q = buildQuery({
        locationId: locationId || undefined,
        entityType: entityType || undefined,
        actionType: actionType || undefined,
        publishResult: publishResult || undefined,
        userId: myActionsOnly && currentUserId ? currentUserId : undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      const res = await fetch(`/api/changelog${q ? `?${q}` : ""}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Failed to load");
      setEntries(data.data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load changelog");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchLocations();
    fetchMe();
  }, []);

  useEffect(() => {
    fetchChangelog();
  }, [locationId, entityType, actionType, publishResult, myActionsOnly, currentUserId, dateFrom, dateTo]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Changelog</h1>
        <Link href="/locations" className="text-sm text-slate-600 hover:underline">
          View locations
        </Link>
      </div>

      {error && (
        <ErrorAlert message={error} onDismiss={() => setError(null)} />
      )}

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-slate-900">Filters</h2>
        <div className="mt-3 flex flex-wrap gap-4">
          <div>
            <label className="block text-xs text-slate-500">Location</label>
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
            >
              <option value="">All locations</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.locationName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500">Entity type</label>
            <select
              value={entityType}
              onChange={(e) => setEntityType(e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
            >
              {ENTITY_OPTIONS.map((o) => (
                <option key={o.value || "all"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500">Action</label>
            <select
              value={actionType}
              onChange={(e) => setActionType(e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
            >
              {ACTION_OPTIONS.map((o) => (
                <option key={o.value || "all"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500">Publish result</label>
            <select
              value={publishResult}
              onChange={(e) => setPublishResult(e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
            >
              {PUBLISH_RESULT_OPTIONS.map((o) => (
                <option key={o.value || "any"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500">From date</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500">To date</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
            />
          </div>
          <div className="flex items-end">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={myActionsOnly}
                onChange={(e) => setMyActionsOnly(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span className="text-sm text-slate-600">My actions only</span>
            </label>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-lg border border-slate-200 bg-white p-12">
          <LoadingSpinner size="lg" />
        </div>
      ) : entries.length === 0 ? (
        <EmptyState
          title="No changelog entries found"
          message="Published changes and approvals will appear here. Try adjusting filters."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">
                    Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">
                    Action
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">
                    Entity
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">
                    Location
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">
                    Recommendation
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">
                    Result
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">
                    By
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-sm text-slate-600">
                      <Link
                        href={`/changelog/${e.id}`}
                        className="text-blue-600 hover:underline"
                      >
                        {new Date(e.createdAt).toLocaleString()}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        {e.actionType}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-700">
                      {e.entityType.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      <Link
                        href={`/locations/${e.location.id}`}
                        className="text-blue-600 hover:underline"
                      >
                        {e.location.locationName}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {e.recommendation ? (
                        <Link
                          href={`/recommendations/${e.recommendation.id}`}
                          className="text-blue-600 hover:underline"
                        >
                          {e.recommendation.title}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {e.publishResult ? (
                        <span
                          className={`rounded px-2 py-0.5 text-xs font-medium ${
                            e.publishResult === "success"
                              ? "bg-green-100 text-green-800"
                              : e.publishResult === "failed"
                                ? "bg-red-100 text-red-800"
                                : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {e.publishResult}
                          {e.publishError && (
                            <span
                              className="ml-1"
                              title={e.publishError}
                            >
                              (!)
                            </span>
                          )}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-500">
                      {e.approvedByUser?.name ?? e.approvedByUser?.email ?? e.publishedByUser?.name ?? e.publishedByUser?.email ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ChangelogPage() {
  return (
    <Suspense fallback={<div className="text-slate-600">Loading…</div>}>
      <ChangelogPageContent />
    </Suspense>
  );
}
