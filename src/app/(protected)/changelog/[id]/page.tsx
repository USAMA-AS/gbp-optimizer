"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { ErrorAlert } from "@/components/shared/error-alert";
import { StatusBadge } from "@/components/shared/status-badge";

interface ChangelogDetail {
  id: string;
  entityType: string;
  actionType: string;
  entityId: string | null;
  publishResult: string | null;
  publishError: string | null;
  previousValueJson: unknown;
  newValueJson: unknown;
  triggeredBy: string | null;
  createdAt: string;
  publishedAt: string | null;
  location: {
    id: string;
    locationName: string;
    lastSyncedAt: string | null;
    syncStatus: string | null;
    syncError: string | null;
    businessAccount: { id: string; accountName: string };
  };
  recommendation: {
    id: string;
    title: string;
    recommendationType: string;
    status: string;
    summary: string | null;
  } | null;
  approvedByUser: { id: string; name: string | null; email: string } | null;
  publishedByUser: { id: string; name: string | null; email: string } | null;
}

function formatJson(val: unknown): string {
  if (val == null) return "—";
  try {
    return typeof val === "string" ? val : JSON.stringify(val, null, 2);
  } catch {
    return String(val);
  }
}

export default function ChangelogDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [data, setData] = useState<ChangelogDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function fetchData() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/changelog/${id}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to load");
      setData(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, [id]);

  if (!id) {
    router.replace("/changelog");
    return null;
  }

  if (loading && !data) {
    return (
      <div className="flex min-h-[200px] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="space-y-4">
        <Link href="/changelog" className="text-sm text-slate-600 hover:underline">
          ← Changelog
        </Link>
        <ErrorAlert message={error} />
      </div>
    );
  }

  if (!data) return null;

  const hasValues = data.previousValueJson != null || data.newValueJson != null;

  return (
    <div className="space-y-6">
      <Link href="/changelog" className="text-sm text-slate-600 hover:underline">
        ← Changelog
      </Link>

      {error && <ErrorAlert message={error} onDismiss={() => setError(null)} />}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            {data.actionType} · {data.entityType.replace(/_/g, " ")}
          </h1>
          <p className="mt-1 text-slate-600">
            {new Date(data.createdAt).toLocaleString()}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={data.actionType} />
          {data.publishResult && (
            <StatusBadge
              status={data.publishResult}
              label={data.publishResult === "success" ? "Published" : data.publishResult}
            />
          )}
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900">Details</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-slate-500">Location</dt>
            <dd className="mt-1">
              <Link
                href={`/locations/${data.location.id}`}
                className="text-blue-600 hover:underline"
              >
                {data.location.locationName}
              </Link>
              <span className="text-slate-500"> · {data.location.businessAccount.accountName}</span>
            </dd>
          </div>
          {data.recommendation && (
            <div>
              <dt className="text-xs font-medium text-slate-500">Recommendation</dt>
              <dd className="mt-1">
                <Link
                  href={`/recommendations/${data.recommendation.id}`}
                  className="text-blue-600 hover:underline"
                >
                  {data.recommendation.title}
                </Link>
                <span className="text-slate-500"> · {data.recommendation.recommendationType}</span>
              </dd>
            </div>
          )}
          {data.approvedByUser && (
            <div>
              <dt className="text-xs font-medium text-slate-500">Approved by</dt>
              <dd className="mt-1 text-sm text-slate-700">
                {data.approvedByUser.name ?? data.approvedByUser.email}
              </dd>
            </div>
          )}
          {data.publishedByUser && (
            <div>
              <dt className="text-xs font-medium text-slate-500">Published by</dt>
              <dd className="mt-1 text-sm text-slate-700">
                {data.publishedByUser.name ?? data.publishedByUser.email}
              </dd>
            </div>
          )}
          {data.publishedAt && (
            <div>
              <dt className="text-xs font-medium text-slate-500">Published at</dt>
              <dd className="mt-1 text-sm text-slate-700">
                {new Date(data.publishedAt).toLocaleString()}
              </dd>
            </div>
          )}
          {data.publishError && (
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-slate-500">Publish error</dt>
              <dd className="mt-1 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                {data.publishError}
              </dd>
            </div>
          )}
        </dl>
      </div>

      {hasValues && (
        <div className="grid gap-6 lg:grid-cols-2">
          {data.previousValueJson != null && (
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-semibold text-slate-900">Before</h2>
              <pre className="mt-3 max-h-64 overflow-auto rounded border border-slate-100 bg-slate-50 p-3 text-xs text-slate-800">
                {formatJson(data.previousValueJson)}
              </pre>
            </div>
          )}
          {data.newValueJson != null && (
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-semibold text-slate-900">After</h2>
              <pre className="mt-3 max-h-64 overflow-auto rounded border border-slate-100 bg-slate-50 p-3 text-xs text-slate-800">
                {formatJson(data.newValueJson)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
