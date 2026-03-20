"use client";

import Link from "next/link";
import type { DashboardOverview } from "@/types/api";

function formatMaybeNumber(n: number | null): string {
  if (typeof n !== "number") return "—";
  return String(n);
}

function SyncStatusBadge({
  syncStatus,
  syncError,
}: {
  syncStatus: string | null;
  syncError: string | null;
}) {
  if (!syncStatus) return null;
  const status = syncStatus.toLowerCase();
  const isSuccess = status === "success";
  const isFailed = status === "failed";
  const isInProgress = status === "in_progress";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
        isSuccess
          ? "bg-green-100 text-green-800"
          : isFailed
            ? "bg-red-100 text-red-800"
            : isInProgress
              ? "bg-amber-100 text-amber-800"
              : "bg-slate-100 text-slate-700"
      }`}
      title={syncError ?? undefined}
    >
      {isInProgress && (
        <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-amber-600" />
      )}
      {syncStatus}
    </span>
  );
}

interface LocationOverviewProps {
  locationId: string;
  overview: DashboardOverview;
  latestAuditDate?: string | null;
  onRetrySync?: () => void;
  syncing?: boolean;
}

export function LocationOverview({
  locationId,
  overview,
  latestAuditDate,
  onRetrySync,
  syncing = false,
}: LocationOverviewProps) {
  return (
    <div className="space-y-2">
      <Link href="/locations" className="text-sm text-slate-600 hover:underline">
        ← Locations
      </Link>
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{overview.name}</h1>
          <p className="text-slate-600">{overview.accountName}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {overview.connectionStatus && (
            <span
              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                overview.connectionStatus.toLowerCase() === "active"
                  ? "bg-green-100 text-green-800"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {overview.connectionStatus}
            </span>
          )}
          <SyncStatusBadge
            syncStatus={overview.syncStatus}
            syncError={overview.syncError}
          />
          <span className="inline-flex w-fit items-center justify-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            {overview.status}
          </span>
        </div>
      </div>

      {overview.syncError && (
        <div
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          <div className="flex items-start justify-between gap-2">
            <span><span className="font-medium">Sync error:</span> {overview.syncError}</span>
            {onRetrySync && (
              <button
                type="button"
                onClick={onRetrySync}
                disabled={syncing}
                className="shrink-0 rounded bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {syncing ? "Syncing…" : "Retry sync"}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white p-6">
        {(overview.primaryCategory || overview.lastSyncedAt || onRetrySync) && (
          <div className="mb-4 flex flex-wrap items-center gap-4 text-sm text-slate-600">
            {overview.primaryCategory && (
              <span>
                <span className="font-medium text-slate-500">Primary category:</span>{" "}
                {overview.primaryCategory}
              </span>
            )}
            {overview.lastSyncedAt && (
              <span>
                <span className="font-medium text-slate-500">Last synced:</span>{" "}
                {new Date(overview.lastSyncedAt).toLocaleString()}
              </span>
            )}
            {onRetrySync && !overview.syncError && (
              <button
                type="button"
                onClick={onRetrySync}
                disabled={syncing}
                className="rounded border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                {syncing ? "Syncing…" : "Sync now"}
              </button>
            )}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Optimization</p>
            <p className="mt-1 text-lg font-semibold text-slate-900">
              {formatMaybeNumber(overview.optimizationScore)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Completion</p>
            <p className="mt-1 text-lg font-semibold text-slate-900">
              {overview.completionPct}%
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Pending actions</p>
            <p className="mt-1 text-lg font-semibold text-slate-900">
              {overview.pendingCount}
            </p>
          </div>
        </div>


        {latestAuditDate && (
          <p className="mt-1 text-sm text-slate-500">
            Latest audit: {latestAuditDate}
          </p>
        )}
      </div>
    </div>
  );
}
