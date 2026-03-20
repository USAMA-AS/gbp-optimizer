"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { StatusBadge } from "@/components/shared/status-badge";

interface PostDetail {
  id: string;
  postType: string | null;
  title: string | null;
  body: string | null;
  ctaType: string | null;
  ctaUrl: string | null;
  mediaJson?: unknown;
  publishStatus: string | null;
  publishedAt: string | null;
  location: {
    id: string;
    locationName: string;
    businessAccount: { accountName: string };
  };
}

const CTA_TYPE_OPTIONS = [
  { value: "", label: "None" },
  { value: "call", label: "Call" },
  { value: "book", label: "Book" },
  { value: "order", label: "Order" },
  { value: "learn_more", label: "Learn more" },
];

export default function PostDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [data, setData] = useState<PostDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actioning, setActioning] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");
  const [editCtaType, setEditCtaType] = useState("");
  const [editCtaUrl, setEditCtaUrl] = useState("");
  const [editMode, setEditMode] = useState(false);

  async function fetchData() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/posts/${id}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to load");
      const post = json.data as PostDetail;
      setData(post);
      setEditTitle(post.title ?? "");
      setEditBody(post.body ?? "");
      setEditCtaType(post.ctaType ?? "");
      setEditCtaUrl(post.ctaUrl ?? "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, [id]);

  async function handleSave() {
    if (!id) return;
    setActioning("save");
    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          body: editBody,
          ctaType: editCtaType || null,
          ctaUrl: editCtaUrl.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to save");
      setData(json.data);
      setEditMode(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setActioning(null);
    }
  }

  async function handleAction(action: "submit" | "approve" | "reject" | "publish") {
    if (!id) return;
    setActioning(action);
    try {
      const res = await fetch(`/api/posts/${id}/${action}`, {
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
      setActioning(null);
    }
  }

  if (!id) {
    router.replace("/posts");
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
        <Link href="/posts" className="text-sm text-slate-600 hover:underline">
          ← Posts
        </Link>
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-red-800">
          <p className="font-medium">Could not load post</p>
          <p className="mt-1 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const canEdit = data.publishStatus === "draft" || data.publishStatus === "needs_review";

  return (
    <div className="space-y-6">
      <Link href="/posts" className="text-sm text-slate-600 hover:underline">
        ← Posts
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
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-2 text-lg font-semibold"
              placeholder="Post title"
            />
          ) : (
            <h1 className="text-2xl font-semibold text-slate-900">
              {data.title ?? "Untitled post"}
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
        <StatusBadge status={data.publishStatus ?? "draft"} />
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900">Content</h2>
        {editMode ? (
          <div className="mt-3 space-y-3">
            <textarea
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              rows={8}
              placeholder="Post body..."
            />
            <div>
              <label className="block text-xs font-medium text-slate-500">Call to action</label>
              <div className="mt-1 flex flex-wrap gap-3">
                <select
                  value={editCtaType}
                  onChange={(e) => setEditCtaType(e.target.value)}
                  className="rounded border border-slate-300 px-3 py-2 text-sm"
                >
                  {CTA_TYPE_OPTIONS.map((o) => (
                    <option key={o.value || "none"} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <input
                  type="url"
                  value={editCtaUrl}
                  onChange={(e) => setEditCtaUrl(e.target.value)}
                  placeholder="CTA URL (for Learn more)"
                  className="flex-1 min-w-[200px] rounded border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSave}
                disabled={!!actioning}
                className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {actioning === "save" ? "Saving…" : "Save"}
              </button>
              <button
                type="button"
                onClick={() => {
                setEditMode(false);
                setEditTitle(data.title ?? "");
                setEditBody(data.body ?? "");
                setEditCtaType(data.ctaType ?? "");
                setEditCtaUrl(data.ctaUrl ?? "");
              }}
                className="rounded border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="mt-2 whitespace-pre-wrap text-slate-700">
              {data.body || "—"}
            </p>
            {(data.ctaType || data.ctaUrl) && (
              <div className="mt-3 rounded border border-slate-100 bg-slate-50 p-3">
                <p className="text-xs font-medium text-slate-500">Call to action</p>
                <p className="mt-1 text-sm text-slate-700">
                  {data.ctaType && (
                    <span className="capitalize">{data.ctaType.replace(/_/g, " ")}</span>
                  )}
                  {data.ctaUrl && (
                    <span className="text-blue-600">
                      {data.ctaType ? ` · ` : ""}
                      <a href={data.ctaUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {data.ctaUrl}
                      </a>
                    </span>
                  )}
                </p>
              </div>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={() => setEditMode(true)}
                className="mt-4 text-sm text-blue-600 hover:underline"
              >
                Edit content
              </button>
            )}
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href={`/locations/${data.location.id}`}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          View location
        </Link>
        {data.publishStatus === "draft" && (
          <button
            type="button"
            onClick={() => handleAction("submit")}
            disabled={!!actioning}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {actioning === "submit" ? "Submitting…" : "Submit for review"}
          </button>
        )}
        {data.publishStatus === "needs_review" && (
          <>
            <button
              type="button"
              onClick={() => handleAction("approve")}
              disabled={!!actioning}
              className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
            >
              {actioning === "approve" ? "Approving…" : "Approve"}
            </button>
            <button
              type="button"
              onClick={() => handleAction("reject")}
              disabled={!!actioning}
              className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {actioning === "reject" ? "Rejecting…" : "Reject"}
            </button>
          </>
        )}
        {(data.publishStatus === "approved" || data.publishStatus === "failed") && (
          <button
            type="button"
            onClick={() => handleAction("publish")}
            disabled={!!actioning}
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {actioning === "publish" ? "Publishing…" : data.publishStatus === "failed" ? "Retry publish" : "Publish to Google"}
          </button>
        )}
      </div>
    </div>
  );
}
