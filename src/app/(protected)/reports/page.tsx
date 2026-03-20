"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorAlert } from "@/components/shared/error-alert";

interface OperationalReport {
  recommendations: {
    created: number;
    approved: number;
    published: number;
    failed: number;
    pendingApprovals: number;
  };
  reviews: {
    total: number;
    unresponded: number;
    responded: number;
  };
  posts: {
    draft: number;
    needsReview: number;
    approved: number;
    published: number;
    failed: number;
  };
  recentChanges: number;
  locationHealth: Array<{
    locationId: string;
    locationName: string;
    accountName: string;
    lastSyncedAt: string | null;
    syncStatus: string | null;
    syncError: string | null;
  }>;
}

interface Location {
  id: string;
  locationName: string;
  businessAccount: { accountName: string };
}

function StatCard({
  title,
  value,
  sub,
  href,
}: {
  title: string;
  value: number | string;
  sub?: string;
  href?: string;
}) {
  const content = (
    <div className="rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-300">
      <p className="text-xs font-medium text-slate-500">{title}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </div>
  );
  if (href) {
    return <Link href={href} className="block">{content}</Link>;
  }
  return content;
}

export default function ReportsPage() {
  const [report, setReport] = useState<OperationalReport | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [locationId, setLocationId] = useState("");

  async function fetchData() {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (locationId) params.set("locationId", locationId);
      const [reportRes, locRes] = await Promise.all([
        fetch(`/api/reports/operational?${params.toString()}`),
        fetch("/api/locations"),
      ]);
      const reportData = await reportRes.json();
      const locData = await locRes.json();
      if (!reportRes.ok) throw new Error(reportData.error?.message ?? "Failed to load");
      setReport(reportData.data);
      setLocations(locData.data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load reports");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, [locationId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Operational reports</h1>
        <Link href="/changelog" className="text-sm text-slate-600 hover:underline">
          View changelog
        </Link>
      </div>

      {error && <ErrorAlert message={error} onDismiss={() => setError(null)} />}

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <label className="block text-xs font-medium text-slate-500">Location</label>
        <select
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

      {loading ? (
        <div className="flex items-center justify-center rounded-lg border border-slate-200 bg-white p-12">
          <LoadingSpinner size="lg" />
        </div>
      ) : !report ? (
        <EmptyState
          title="No report data"
          message="Connect Google and sync locations to see operational reports."
          action={{ label: "Manage accounts", href: "/accounts" }}
        />
      ) : (
        <div className="space-y-6">
          <section>
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Recommendations</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <StatCard
                title="Pending approvals"
                value={report.recommendations.pendingApprovals}
                href="/approvals"
              />
              <StatCard title="Approved" value={report.recommendations.approved} />
              <StatCard title="Published" value={report.recommendations.published} />
              <StatCard title="Failed publish" value={report.recommendations.failed} />
              <StatCard title="Total created" value={report.recommendations.created} />
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Reviews</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard
                title="Unresponded"
                value={report.reviews.unresponded}
                sub={`of ${report.reviews.total} total`}
                href="/reviews"
              />
              <StatCard title="Responded" value={report.reviews.responded} />
              <StatCard title="Total" value={report.reviews.total} />
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Posts</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <StatCard title="Draft" value={report.posts.draft} href="/posts" />
              <StatCard title="Needs review" value={report.posts.needsReview} />
              <StatCard title="Approved" value={report.posts.approved} />
              <StatCard title="Published" value={report.posts.published} />
              <StatCard title="Failed" value={report.posts.failed} />
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Activity</h2>
            <div className="grid gap-4 sm:grid-cols-1">
              <StatCard
                title="Recent changelog entries"
                value={report.recentChanges}
                href="/changelog"
              />
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Location health</h2>
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">
                      Location
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">
                      Last synced
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">
                      Error
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.locationHealth.map((loc) => (
                    <tr key={loc.locationId}>
                      <td className="px-4 py-3">
                        <Link
                          href={`/locations/${loc.locationId}`}
                          className="font-medium text-blue-600 hover:underline"
                        >
                          {loc.locationName}
                        </Link>
                        <p className="text-xs text-slate-500">{loc.accountName}</p>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {loc.lastSyncedAt
                          ? new Date(loc.lastSyncedAt).toLocaleString()
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded px-2 py-0.5 text-xs font-medium ${
                            loc.syncStatus === "success"
                              ? "bg-green-100 text-green-800"
                              : loc.syncStatus === "failed"
                                ? "bg-red-100 text-red-800"
                                : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {loc.syncStatus ?? "—"}
                        </span>
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-sm text-slate-600" title={loc.syncError ?? undefined}>
                        {loc.syncError ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
