"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useLocationContext } from "@/hooks/use-location-context";
import { StatusBadge } from "@/components/shared/status-badge";

interface PostListItem {
  id: string;
  postType: string | null;
  title: string | null;
  body: string | null;
  ctaType: string | null;
  ctaUrl: string | null;
  publishStatus: string | null;
  publishedAt: string | null;
  createdAt: string;
}

interface Location {
  id: string;
  locationName: string;
  businessAccount: { accountName: string };
}

const PUBLISH_STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "needs_review", label: "Needs review" },
  { value: "approved", label: "Approved" },
  { value: "published", label: "Published" },
  { value: "failed", label: "Failed" },
];

function buildQuery(locationId: string, publishStatus?: string) {
  const q = new URLSearchParams({ locationId });
  if (publishStatus) q.set("publishStatus", publishStatus);
  return q.toString();
}

function PostsPageContent() {
  const { context, loading: contextLoading } = useLocationContext();
  const [posts, setPosts] = useState<PostListItem[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [locationId, setLocationId] = useState("");
  const [publishStatus, setPublishStatus] = useState("");
  const [creating, setCreating] = useState(false);

  const searchParams = useSearchParams();
  const initialLocation = searchParams?.get("locationId") ?? "";

  async function fetchLocations() {
    const res = await fetch("/api/locations");
    const data = await res.json();
    setLocations(data.data ?? []);
  }

  async function fetchPosts() {
    if (!locationId) {
      setPosts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const q = buildQuery(locationId, publishStatus || undefined);
      const res = await fetch(`/api/posts?${q}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Failed to load");
      setPosts(data.data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load posts");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchLocations();
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [locationId, publishStatus]);

  useEffect(() => {
    if (contextLoading) return;
    const fromContext = context?.selectedLocationId ?? null;
    const fromUrl = initialLocation || null;
    const preferred = fromUrl || fromContext;
    if (preferred && !locationId) setLocationId(preferred);
  }, [contextLoading, context?.selectedLocationId, initialLocation]);

  async function handleCreatePost(useAi = false) {
    if (!locationId) return;
    setCreating(true);
    setError(null);
    try {
      let title = "Untitled post";
      let body = "";

      if (useAi) {
        const draftRes = await fetch("/api/ai/draft/post", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ locationId }),
        });
        const draftData = await draftRes.json();
        if (draftRes.ok && draftData.data) {
          title = draftData.data.title ?? title;
          body = draftData.data.body ?? body;
        }
      }

      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locationId,
          title,
          body,
          postType: "standard",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Failed to create");
      await fetchPosts();
      if (data.data?.id) {
        window.location.href = `/posts/${data.data.id}`;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create post");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Posts</h1>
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
              value={publishStatus}
              onChange={(e) => setPublishStatus(e.target.value)}
              className="mt-1 rounded border border-slate-300 px-2 py-1.5 text-sm"
            >
              {PUBLISH_STATUS_OPTIONS.map((o) => (
                <option key={o.value || "all"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          {locationId && (
            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={() => handleCreatePost(false)}
                disabled={creating}
                className="rounded border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                {creating ? "Creating…" : "New post"}
              </button>
              <button
                type="button"
                onClick={() => handleCreatePost(true)}
                disabled={creating}
                className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {creating ? "Creating…" : "New post with AI"}
              </button>
            </div>
          )}
        </div>
      </div>

      {!locationId ? (
        <div className="rounded-lg border border-slate-200 bg-white p-12 text-center">
          <p className="text-slate-600">Select a location to view and create posts.</p>
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center rounded-lg border border-slate-200 bg-white p-12">
          <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-12 text-center">
          <p className="text-slate-600">No posts found.</p>
          <p className="mt-2 text-sm text-slate-500">
            Create a new post to get started.
          </p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => handleCreatePost(false)}
              disabled={creating}
              className="rounded border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Create post
            </button>
            <button
              type="button"
              onClick={() => handleCreatePost(true)}
              disabled={creating}
              className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {creating ? "Creating…" : "Create with AI"}
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead>
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">
                    Title
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">
                    Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">
                    Created
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {posts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link
                        href={`/posts/${p.id}`}
                        className="font-medium text-slate-900 hover:underline"
                      >
                        {p.title ?? "Untitled"}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {p.postType ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.publishStatus ?? "draft"} />
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-500">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/posts/${p.id}`}
                        className="text-sm text-blue-600 hover:underline"
                      >
                        Edit
                      </Link>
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

export default function PostsPage() {
  return (
    <Suspense fallback={<div className="text-slate-600">Loading…</div>}>
      <PostsPageContent />
    </Suspense>
  );
}
