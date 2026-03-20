"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

interface Approval {
  id: string;
  decision: string;
  reviewNotes: string | null;
  reviewedAt: string | null;
  reviewedByUser: { id: string; name: string | null; email: string } | null;
}

interface RecommendationDetail {
  id: string;
  recommendationType: string;
  title: string;
  summary: string | null;
  rationale: string | null;
  priority: string;
  status: string;
  estimatedImpact: string | null;
  currentValueJson: unknown;
  proposedValueJson: unknown;
  originalProposedValueJson?: unknown;
  createdAt: string;
  editedAt: string | null;
  submittedAt: string | null;
  location: {
    id: string;
    locationName: string;
    businessAccount: { accountName: string };
  };
  approvals?: Approval[];
}

interface Permissions {
  canEditRecommendation: boolean;
  canSubmitForReview: boolean;
  canApproveOrReject: boolean;
  canRequestChanges: boolean;
  canPublishRecommendation: boolean;
}

const EDITABLE_STATUSES = ["new", "drafted"];
const SUBMITTABLE_STATUSES = ["new", "drafted"];
const REVIEWABLE_STATUSES = ["needs_review"];
const PUBLISHABLE_STATUSES = ["approved", "failed"];

export default function RecommendationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [data, setData] = useState<RecommendationDetail | null>(null);
  const [permissions, setPermissions] = useState<Permissions | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actioning, setActioning] = useState<string | null>(null);
  const [improvingRationale, setImprovingRationale] = useState(false);

  const [editMode, setEditMode] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editSummary, setEditSummary] = useState("");
  const [editRationale, setEditRationale] = useState("");
  const [editProposedJson, setEditProposedJson] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");

  async function fetchData() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const recRes = await fetch(`/api/recommendations/${id}`);
      const recJson = await recRes.json();
      if (!recRes.ok) throw new Error(recJson.error?.message ?? "Failed to load");
      const rec = recJson.data as RecommendationDetail;
      setData(rec);
      const permRes = await fetch("/api/me/permissions");
      const permData = permRes.ok ? await permRes.json() : null;
      setPermissions(permData?.data ?? null);
      setEditTitle(rec.title);
      setEditSummary(rec.summary ?? "");
      setEditRationale(rec.rationale ?? "");
      setEditProposedJson(
        rec.proposedValueJson && typeof rec.proposedValueJson === "object"
          ? JSON.stringify(rec.proposedValueJson, null, 2)
          : "{}"
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, [id]);

  async function handleSaveEdit() {
    if (!id) return;
    setActioning("edit");
    try {
      let proposedValueJson: unknown;
      try {
        proposedValueJson = JSON.parse(editProposedJson || "{}");
      } catch {
        setError("Invalid JSON in proposed value");
        setActioning(null);
        return;
      }
      const res = await fetch(`/api/recommendations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          summary: editSummary || null,
          rationale: editRationale || null,
          proposedValueJson,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to save");
      setEditMode(false);
      await fetchData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setActioning(null);
    }
  }

  async function handleSubmit() {
    if (!id) return;
    setActioning("submit");
    try {
      const res = await fetch(`/api/recommendations/${id}/submit`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to submit");
      await fetchData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to submit");
    } finally {
      setActioning(null);
    }
  }

  async function handleApprove() {
    if (!id) return;
    setActioning("approve");
    try {
      const res = await fetch(`/api/recommendations/${id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewNotes: reviewNotes || null }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to approve");
      setReviewNotes("");
      await fetchData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to approve");
    } finally {
      setActioning(null);
    }
  }

  async function handleReject() {
    if (!id) return;
    setActioning("reject");
    try {
      const res = await fetch(`/api/recommendations/${id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewNotes: reviewNotes || null }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to reject");
      setReviewNotes("");
      await fetchData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to reject");
    } finally {
      setActioning(null);
    }
  }

  async function handleRequestChanges() {
    if (!id) return;
    setActioning("request-changes");
    try {
      const res = await fetch(`/api/recommendations/${id}/request-changes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewNotes: reviewNotes || null }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to request changes");
      setReviewNotes("");
      await fetchData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to request changes");
    } finally {
      setActioning(null);
    }
  }

  async function handlePublish() {
    if (!id) return;
    setActioning("publish");
    try {
      const res = await fetch(`/api/recommendations/${id}/publish`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to publish");
      await fetchData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to publish");
    } finally {
      setActioning(null);
    }
  }

  if (!id) {
    router.replace("/recommendations");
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
        <Link href="/recommendations" className="text-sm text-slate-600 hover:underline">
          ← Recommendations
        </Link>
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-red-800" role="alert">
          <p className="font-medium">Could not load recommendation</p>
          <p className="mt-1 text-sm">{error}</p>
          <Link href="/recommendations" className="mt-4 inline-block text-sm font-medium underline">
            Back to recommendations
          </Link>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const currentValue =
    data.currentValueJson && typeof data.currentValueJson === "object"
      ? JSON.stringify(data.currentValueJson, null, 2)
      : null;
  const proposedValue =
    data.proposedValueJson && typeof data.proposedValueJson === "object"
      ? JSON.stringify(data.proposedValueJson, null, 2)
      : null;
  const originalProposedValue =
    data.originalProposedValueJson && typeof data.originalProposedValueJson === "object"
      ? JSON.stringify(data.originalProposedValueJson, null, 2)
      : null;

  const canEdit = permissions?.canEditRecommendation && EDITABLE_STATUSES.includes(data.status);
  const canSubmit = permissions?.canSubmitForReview && SUBMITTABLE_STATUSES.includes(data.status);
  const canReview = permissions?.canApproveOrReject && REVIEWABLE_STATUSES.includes(data.status);
  const canRequestChanges = permissions?.canRequestChanges && REVIEWABLE_STATUSES.includes(data.status);
  const canPublish = permissions?.canPublishRecommendation && PUBLISHABLE_STATUSES.includes(data.status);

  return (
    <div className="space-y-6">
      <Link href="/recommendations" className="text-sm text-slate-600 hover:underline">
        ← Recommendations
      </Link>

      {error && data && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          {editMode ? (
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-2 text-lg font-semibold"
            />
          ) : (
            <h1 className="text-2xl font-semibold text-slate-900">{data.title}</h1>
          )}
          <p className="mt-1 text-slate-600">
            <Link href={`/locations/${data.location.id}`} className="hover:underline">
              {data.location.locationName}
            </Link>
            {" · "}
            {data.location.businessAccount.accountName}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex rounded px-2 py-1 text-xs font-medium ${
              data.priority === "critical"
                ? "bg-red-100 text-red-800"
                : data.priority === "high"
                  ? "bg-amber-100 text-amber-800"
                  : data.priority === "medium"
                    ? "bg-blue-100 text-blue-800"
                    : "bg-slate-100 text-slate-700"
            }`}
          >
            {data.priority}
          </span>
          <span className="inline-flex rounded bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
            {data.status}
          </span>
          <span className="inline-flex rounded bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">
            {data.recommendationType.replace(/_/g, " ")}
          </span>
          {data.estimatedImpact && (
            <span className="inline-flex rounded bg-slate-100 px-2 py-1 text-xs text-slate-600">
              Impact: {data.estimatedImpact}
            </span>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900">Summary</h2>
        {editMode ? (
          <textarea
            value={editSummary}
            onChange={(e) => setEditSummary(e.target.value)}
            className="mt-2 w-full rounded border border-slate-300 px-3 py-2 text-sm"
            rows={3}
          />
        ) : (
          <p className="mt-2 text-slate-700">{data.summary ?? "—"}</p>
        )}

        <h2 className="mt-6 text-sm font-semibold text-slate-900">Rationale</h2>
        <div className="mt-2 flex items-start gap-2">
          {editMode ? (
            <textarea
              value={editRationale}
              onChange={(e) => setEditRationale(e.target.value)}
              className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm"
              rows={3}
            />
          ) : (
            <p className="flex-1 text-slate-700">{data.rationale ?? "—"}</p>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={async () => {
                setImprovingRationale(true);
                try {
                  const res = await fetch("/api/ai/draft/recommendation-rationale", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ recommendationId: id }),
                  });
                  const json = await res.json();
                  if (res.ok && json.data?.text) {
                    setEditRationale(json.data.text);
                    setEditMode(true);
                  }
                } finally {
                  setImprovingRationale(false);
                }
              }}
              disabled={improvingRationale}
              className="shrink-0 rounded border border-slate-300 px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              {improvingRationale ? "…" : "Improve with AI"}
            </button>
          )}
        </div>

        {(currentValue || proposedValue || originalProposedValue || editMode) && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {currentValue && !editMode && (
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Current value</h2>
                <pre className="mt-2 overflow-x-auto rounded border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800">
                  {currentValue}
                </pre>
              </div>
            )}
            {originalProposedValue && !editMode && originalProposedValue !== proposedValue && (
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Original AI-generated value</h2>
                <p className="mt-1 text-xs text-slate-500">Preserved before edits</p>
                <pre className="mt-2 overflow-x-auto rounded border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  {originalProposedValue}
                </pre>
              </div>
            )}
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Proposed value</h2>
              {editMode ? (
                <textarea
                  value={editProposedJson}
                  onChange={(e) => setEditProposedJson(e.target.value)}
                  className="mt-2 w-full rounded border border-slate-300 p-3 font-mono text-xs"
                  rows={8}
                />
              ) : (
                <pre className="mt-2 overflow-x-auto rounded border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800">
                  {proposedValue ?? "{}"}
                </pre>
              )}
            </div>
          </div>
        )}

        {canReview && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold text-slate-900">Review notes</h2>
            <textarea
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="Optional notes for the approval record"
              className="mt-2 w-full rounded border border-slate-300 px-3 py-2 text-sm"
              rows={2}
            />
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2 text-xs text-slate-500">
          <span>Created {new Date(data.createdAt).toLocaleString()}</span>
          {data.editedAt && <span>· Edited {new Date(data.editedAt).toLocaleString()}</span>}
          {data.submittedAt && <span>· Submitted {new Date(data.submittedAt).toLocaleString()}</span>}
        </div>
      </div>

      {data.approvals && data.approvals.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-slate-900">Approval history</h2>
          <ul className="mt-3 space-y-2">
            {data.approvals.map((a) => (
              <li key={a.id} className="rounded border border-slate-100 bg-slate-50 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">
                    {a.decision.replace(/_/g, " ")}
                  </span>
                  <span className="text-xs text-slate-500">
                    {a.reviewedAt ? new Date(a.reviewedAt).toLocaleString() : "—"} by{" "}
                    {a.reviewedByUser?.name ?? a.reviewedByUser?.email ?? "—"}
                  </span>
                </div>
                {a.reviewNotes && <p className="mt-1 text-sm text-slate-600">{a.reviewNotes}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Link
          href={`/locations/${data.location.id}`}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          View location dashboard
        </Link>
        {editMode ? (
          <>
            <button
              type="button"
              onClick={handleSaveEdit}
              disabled={!!actioning}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {actioning === "edit" ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => setEditMode(false)}
              disabled={!!actioning}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            {canEdit && (
              <button
                type="button"
                onClick={() => setEditMode(true)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Edit
              </button>
            )}
            {canSubmit && (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!!actioning}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {actioning === "submit" ? "Submitting…" : "Submit for review"}
              </button>
            )}
            {canReview && (
              <>
                <button
                  type="button"
                  onClick={handleApprove}
                  disabled={!!actioning}
                  className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                >
                  {actioning === "approve" ? "Approving…" : "Approve"}
                </button>
                <button
                  type="button"
                  onClick={handleReject}
                  disabled={!!actioning}
                  className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {actioning === "reject" ? "Rejecting…" : "Reject"}
                </button>
              </>
            )}
            {canRequestChanges && (
              <button
                type="button"
                onClick={handleRequestChanges}
                disabled={!!actioning}
                className="rounded-md bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
              >
                {actioning === "request-changes" ? "Sending…" : "Request changes"}
              </button>
            )}
            {canPublish && (
              <button
                type="button"
                onClick={handlePublish}
                disabled={!!actioning}
                className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {actioning === "publish"
                  ? "Publishing…"
                  : data.status === "failed"
                    ? "Retry publish"
                    : "Publish"}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
