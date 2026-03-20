"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { StatusBadge } from "@/components/shared/status-badge";

interface ServiceDetail {
  id: string;
  externalServiceId: string | null;
  serviceName: string;
  description: string | null;
  categoryGroup: string | null;
  status: string;
  publishStatus: string | null;
  location: {
    id: string;
    locationName: string;
    businessAccount: { accountName: string };
  };
}

export default function ServiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [data, setData] = useState<ServiceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editMode, setEditMode] = useState(false);
  const [generatingDesc, setGeneratingDesc] = useState(false);
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);

  async function fetchData() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/services/${id}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to load");
      const svc = json.data as ServiceDetail;
      setData(svc);
      setEditName(svc.serviceName);
      setEditDesc(svc.description ?? "");
      setEditCategory(svc.categoryGroup ?? "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, [id]);

  async function handleAction(action: "submit" | "approve" | "reject" | "publish") {
    if (!id) return;
    setActionInProgress(action);
    try {
      const res = await fetch(`/api/services/${id}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: action === "reject" ? JSON.stringify({}) : undefined,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? `Failed to ${action}`);
      await fetchData();
    } catch (e) {
      setError(e instanceof Error ? e.message : `Failed to ${action}`);
    } finally {
      setActionInProgress(null);
    }
  }

  async function handleSave() {
    if (!id) return;
    setActionInProgress("save");
    try {
      const res = await fetch(`/api/services/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceName: editName,
          description: editDesc || null,
          categoryGroup: editCategory || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to save");
      setData(json.data);
      setEditMode(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setActionInProgress(null);
    }
  }

  const displayStatus =
    data?.externalServiceId && !data?.publishStatus ? "synced" : data?.publishStatus ?? "draft";
  const canEdit =
    data?.publishStatus === "draft" || data?.publishStatus === "needs_review";

  if (!id) {
    router.replace("/services");
    return null;
  }

  if (loading && !data) {
    return (
      <div className="flex min-h-[200px] items-center justify-center">
        <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="space-y-4">
        <Link href="/services" className="text-sm text-slate-600 hover:underline">
          ← Services
        </Link>
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-red-800">
          <p className="font-medium">Could not load service</p>
          <p className="mt-1 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <Link href="/services" className="text-sm text-slate-600 hover:underline">
        ← Services
      </Link>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="flex items-start justify-between gap-4">
        <div>
          {editMode ? (
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-2 text-lg font-semibold"
              placeholder="Service name"
            />
          ) : (
            <h1 className="text-2xl font-semibold text-slate-900">
              {data.serviceName}
            </h1>
          )}
          <p className="mt-1 text-slate-600">
            <Link href={`/locations/${data.location.id}`} className="hover:underline">
              {data.location.locationName}
            </Link>
            {" · "}
            {data.location.businessAccount.accountName}
          </p>
        </div>
        <StatusBadge status={displayStatus} />
      </div>

      {data.publishStatus && ["draft", "needs_review", "approved", "published", "failed"].includes(data.publishStatus) && (
        <div className="flex flex-wrap gap-2">
          {data.publishStatus === "draft" && (
            <button
              type="button"
              onClick={() => handleAction("submit")}
              disabled={!!actionInProgress}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {actionInProgress === "submit" ? "Submitting…" : "Submit for review"}
            </button>
          )}
          {data.publishStatus === "needs_review" && (
            <>
              <button
                type="button"
                onClick={() => handleAction("approve")}
                disabled={!!actionInProgress}
                className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
              >
                {actionInProgress === "approve" ? "Approving…" : "Approve"}
              </button>
              <button
                type="button"
                onClick={() => handleAction("reject")}
                disabled={!!actionInProgress}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {actionInProgress === "reject" ? "Rejecting…" : "Reject"}
              </button>
            </>
          )}
          {(data.publishStatus === "approved" || data.publishStatus === "failed") && (
            <button
              type="button"
              onClick={() => handleAction("publish")}
              disabled={!!actionInProgress}
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {actionInProgress === "publish" ? "Publishing…" : data.publishStatus === "failed" ? "Retry publish" : "Publish to Google"}
            </button>
          )}
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900">Details</h2>
        {editMode ? (
          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-xs text-slate-500">
                Category group (optional)
              </label>
              <input
                type="text"
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                placeholder="e.g. Plumbing"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs text-slate-500">
                  Description
                </label>
                <button
                  type="button"
                  onClick={async () => {
                    setGeneratingDesc(true);
                    try {
                      const res = await fetch("/api/ai/draft/service-description", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ serviceId: id }),
                      });
                      const json = await res.json();
                      if (res.ok && json.data?.text) {
                        setEditDesc(json.data.text);
                      }
                    } finally {
                      setGeneratingDesc(false);
                    }
                  }}
                  disabled={generatingDesc}
                  className="text-xs text-blue-600 hover:underline disabled:opacity-50"
                >
                  {generatingDesc ? "Generating…" : "Generate with AI"}
                </button>
              </div>
              <textarea
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                rows={4}
                placeholder="Brief description of this service"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSave}
                disabled={!!actionInProgress}
                className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {actionInProgress === "save" ? "Saving…" : "Save"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditMode(false);
                  setEditName(data.serviceName);
                  setEditDesc(data.description ?? "");
                  setEditCategory(data.categoryGroup ?? "");
                }}
                className="rounded border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            {data.categoryGroup && (
              <p className="mt-2 text-sm text-slate-600">
                <span className="font-medium text-slate-500">Category:</span>{" "}
                {data.categoryGroup}
              </p>
            )}
            <p className="mt-2 whitespace-pre-wrap text-slate-700">
              {data.description || "No description."}
            </p>
            <div className="mt-4 flex gap-2">
              {canEdit && (
              <button
                type="button"
                onClick={() => setEditMode(true)}
                className="text-sm text-blue-600 hover:underline"
              >
                Edit
              </button>
            )}
              {!data.description && canEdit && (
                <button
                  type="button"
                  onClick={async () => {
                    setGeneratingDesc(true);
                    try {
                      const res = await fetch("/api/ai/draft/service-description", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ serviceId: id }),
                      });
                      const json = await res.json();
                      if (res.ok && json.data?.text) {
                        setEditDesc(json.data.text);
                        setEditMode(true);
                      }
                    } finally {
                      setGeneratingDesc(false);
                    }
                  }}
                  disabled={generatingDesc}
                  className="text-sm text-blue-600 hover:underline disabled:opacity-50"
                >
                  {generatingDesc ? "Generating…" : "Generate description with AI"}
                </button>
              )}
            </div>
          </>
        )}
      </div>

      <Link
        href={`/services?locationId=${data.location.id}`}
        className="inline-block rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        ← Back to services
      </Link>
    </div>
  );
}
