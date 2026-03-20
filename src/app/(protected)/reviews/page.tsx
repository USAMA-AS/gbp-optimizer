"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useLocationContext } from "@/hooks/use-location-context";
import { StatusBadge } from "@/components/shared/status-badge";

interface ReviewListItem {
  id: string;
  reviewerName: string | null;
  rating: number | null;
  reviewText: string | null;
  reviewDate: string | null;
  responseStatus: string | null;
  responseText: string | null;
  respondedAt: string | null;
  sentimentScore: number | string | null;
  _count: { drafts: number };
}

interface ReviewDetail {
  id: string;
  reviewerName: string | null;
  rating: number | null;
  reviewText: string | null;
  reviewDate: string | null;
  responseStatus: string | null;
  responseText: string | null;
  respondedAt: string | null;
  location: { id: string; locationName: string; businessAccount: { accountName: string } };
  drafts: Array<{
    id: string;
    draftText: string;
    tone: string | null;
    status: string;
    createdAt: string;
    updatedAt: string;
    approvedAt: string | null;
    rejectedAt: string | null;
  }>;
}

interface Location {
  id: string;
  locationName: string;
  businessAccount: { accountName: string };
}

const RESPONSE_STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "pending", label: "Unresponded" },
  { value: "responded", label: "Responded" },
];

const RATING_OPTIONS = [
  { value: "", label: "Any rating" },
  { value: "5", label: "5 stars" },
  { value: "4", label: "4 stars" },
  { value: "3", label: "3 stars" },
  { value: "2", label: "2 stars" },
  { value: "1", label: "1 star" },
];

function buildQuery(
  locationId: string,
  opts?: {
    responseStatus?: string;
    rating?: string;
    ratingMin?: string;
    ratingMax?: string;
    dateFrom?: string;
    dateTo?: string;
    sentimentMin?: string;
    sentimentMax?: string;
  }
) {
  const q = new URLSearchParams({ locationId });
  if (opts?.responseStatus) q.set("responseStatus", opts.responseStatus);
  if (opts?.rating) q.set("rating", opts.rating);
  if (opts?.ratingMin) q.set("ratingMin", opts.ratingMin);
  if (opts?.ratingMax) q.set("ratingMax", opts.ratingMax);
  if (opts?.dateFrom) q.set("dateFrom", opts.dateFrom);
  if (opts?.dateTo) q.set("dateTo", opts.dateTo);
  if (opts?.sentimentMin) q.set("sentimentMin", opts.sentimentMin);
  if (opts?.sentimentMax) q.set("sentimentMax", opts.sentimentMax);
  return q.toString();
}

function ReviewsPageContent() {
  const { context, loading: contextLoading } = useLocationContext();
  const [reviews, setReviews] = useState<ReviewListItem[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [locationId, setLocationId] = useState("");
  const [responseStatus, setResponseStatus] = useState("pending");
  const [rating, setRating] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sentimentMin, setSentimentMin] = useState("");
  const [sentimentMax, setSentimentMax] = useState("");
  const [selectedReview, setSelectedReview] = useState<ReviewDetail | null>(null);
  const [panelLoading, setPanelLoading] = useState(false);
  const [actioning, setActioning] = useState<string | null>(null);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [editDraftText, setEditDraftText] = useState("");

  async function fetchLocations() {
    const res = await fetch("/api/locations");
    const data = await res.json();
    setLocations(data.data ?? []);
  }

  async function fetchReviews() {
    if (!locationId) {
      setReviews([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const q = buildQuery(locationId, {
        responseStatus: responseStatus || undefined,
        rating: rating || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        sentimentMin: sentimentMin || undefined,
        sentimentMax: sentimentMax || undefined,
      });
      const res = await fetch(`/api/reviews?${q}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Failed to load");
      setReviews(data.data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load reviews");
    } finally {
      setLoading(false);
    }
  }

  async function fetchReviewDetail(id: string) {
    setPanelLoading(true);
    try {
      const res = await fetch(`/api/reviews/${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Failed to load");
      setSelectedReview(data.data);
    } catch {
      setSelectedReview(null);
    } finally {
      setPanelLoading(false);
    }
  }

  useEffect(() => {
    fetchLocations();
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [locationId, responseStatus, rating, dateFrom, dateTo, sentimentMin, sentimentMax]);

  const searchParams = useSearchParams();
  const initialLocation = searchParams?.get("locationId") ?? "";

  useEffect(() => {
    if (contextLoading) return;
    const fromContext = context?.selectedLocationId ?? null;
    const fromUrl = initialLocation || null;
    const preferred = fromUrl || fromContext;
    if (preferred && !locationId) setLocationId(preferred);
  }, [contextLoading, context?.selectedLocationId, initialLocation]);

  async function handleCreateDraft(reviewId: string) {
    setActioning(`draft-${reviewId}`);
    try {
      const res = await fetch(`/api/reviews/${reviewId}/draft`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tone: "professional" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Failed to create draft");
      if (selectedReview?.id === reviewId) await fetchReviewDetail(reviewId);
      await fetchReviews();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create draft");
    } finally {
      setActioning(null);
    }
  }

  async function handleDraftAction(
    draftId: string,
    action: "submit" | "approve" | "reject" | "publish",
    extra?: { rejectionNotes?: string }
  ) {
    setActioning(`${action}-${draftId}`);
    try {
      const url = `/api/reviews/drafts/${draftId}/${action}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: action === "reject" ? JSON.stringify(extra ?? {}) : undefined,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? `Failed to ${action}`);
      if (selectedReview) await fetchReviewDetail(selectedReview.id);
      await fetchReviews();
    } catch (e) {
      setError(e instanceof Error ? e.message : `Failed to ${action}`);
    } finally {
      setActioning(null);
    }
  }

  async function handlePublishDraft(draftId: string) {
    setActioning(`publish-${draftId}`);
    try {
      const res = await fetch(`/api/reviews/drafts/${draftId}/publish`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Failed to publish");
      setSelectedReview(null);
      await fetchReviews();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to publish");
    } finally {
      setActioning(null);
    }
  }

  function startEditDraft(draft: { id: string; draftText: string }) {
    setEditingDraftId(draft.id);
    setEditDraftText(draft.draftText);
  }

  function cancelEditDraft() {
    setEditingDraftId(null);
    setEditDraftText("");
  }

  async function handleSaveDraftEdit(draftId: string) {
    setActioning(`edit-${draftId}`);
    try {
      const res = await fetch(`/api/reviews/drafts/${draftId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftText: editDraftText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Failed to save");
      if (selectedReview) await fetchReviewDetail(selectedReview.id);
      await fetchReviews();
      cancelEditDraft();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setActioning(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Reviews</h1>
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
              Response status
            </label>
            <select
              id="filter-status"
              value={responseStatus}
              onChange={(e) => setResponseStatus(e.target.value)}
              className="mt-1 rounded border border-slate-300 px-2 py-1.5 text-sm"
            >
              {RESPONSE_STATUS_OPTIONS.map((o) => (
                <option key={o.value || "all"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-rating" className="block text-xs text-slate-500">
              Rating
            </label>
            <select
              id="filter-rating"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="mt-1 rounded border border-slate-300 px-2 py-1.5 text-sm"
            >
              {RATING_OPTIONS.map((o) => (
                <option key={o.value || "any"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-date-from" className="block text-xs text-slate-500">
              Date from
            </label>
            <input
              id="filter-date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="mt-1 rounded border border-slate-300 px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="filter-date-to" className="block text-xs text-slate-500">
              Date to
            </label>
            <input
              id="filter-date-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="mt-1 rounded border border-slate-300 px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="filter-sentiment" className="block text-xs text-slate-500">
              Sentiment (min–max)
            </label>
            <div className="mt-1 flex gap-1">
              <input
                id="filter-sentiment"
                type="number"
                min={-1}
                max={1}
                step={0.1}
                placeholder="Min"
                value={sentimentMin}
                onChange={(e) => setSentimentMin(e.target.value)}
                className="w-16 rounded border border-slate-300 px-2 py-1.5 text-sm"
              />
              <input
                type="number"
                min={-1}
                max={1}
                step={0.1}
                placeholder="Max"
                value={sentimentMax}
                onChange={(e) => setSentimentMax(e.target.value)}
                className="w-16 rounded border border-slate-300 px-2 py-1.5 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {!locationId ? (
        <div className="rounded-lg border border-slate-200 bg-white p-12 text-center">
          <p className="text-slate-600">Select a location to view reviews.</p>
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center rounded-lg border border-slate-200 bg-white p-12">
          <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-12 text-center">
          <p className="text-slate-600">No reviews found.</p>
          <p className="mt-2 text-sm text-slate-500">
            Sync from Google to pull in reviews, or try different filters.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white">
            <ul className="divide-y divide-slate-100">
              {reviews.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => fetchReviewDetail(r.id)}
                    className="w-full p-4 text-left hover:bg-slate-50 focus:bg-slate-50"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-slate-900">
                          {r.reviewerName ?? "Anonymous"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {r.rating != null ? `${r.rating} stars` : "No rating"}
                          {r.reviewDate &&
                            ` · ${new Date(r.reviewDate).toLocaleDateString()}`}
                        {r.sentimentScore != null &&
                          ` · Sentiment: ${Number(r.sentimentScore).toFixed(1)}`}
                        </p>
                        {r.reviewText && (
                          <p className="mt-1 line-clamp-2 text-sm text-slate-700">
                            {r.reviewText}
                          </p>
                        )}
                      </div>
                      <StatusBadge status={r.responseStatus ?? "pending"} />
                    </div>
                    {r._count.drafts > 0 && (
                      <p className="mt-1 text-xs text-slate-500">
                        {r._count.drafts} draft{r._count.drafts !== 1 ? "s" : ""}
                      </p>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white">
            {selectedReview ? (
              panelLoading ? (
                <div className="flex items-center justify-center p-12">
                  <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
                </div>
              ) : (
                <div className="p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Review detail
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSelectedReview(null)}
                      className="text-sm text-slate-500 hover:text-slate-700"
                    >
                      Close
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="font-medium text-slate-900">
                        {selectedReview.reviewerName ?? "Anonymous"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {selectedReview.rating != null
                          ? `${selectedReview.rating} stars`
                          : "No rating"}
                        {selectedReview.reviewDate &&
                          ` · ${new Date(selectedReview.reviewDate).toLocaleDateString()}`}
                      </p>
                      <p className="mt-2 text-sm text-slate-700">
                        {selectedReview.reviewText ?? "—"}
                      </p>
                    </div>

                    {selectedReview.responseStatus === "responded" && (
                      <div className="rounded border border-slate-100 bg-slate-50 p-3">
                        <p className="text-xs font-medium text-slate-500">
                          Your response
                        </p>
                        <p className="mt-1 text-sm text-slate-700">
                          {selectedReview.responseText ?? "—"}
                        </p>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-medium text-slate-900">
                          Draft responses
                        </h3>
                        {selectedReview.responseStatus !== "responded" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleCreateDraft(selectedReview.id)
                            }
                            disabled={!!actioning}
                            className="rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                          >
                            {actioning === `draft-${selectedReview.id}`
                              ? "Creating…"
                              : "Generate draft"}
                          </button>
                        )}
                      </div>

                      {selectedReview.drafts.length === 0 ? (
                        <p className="mt-2 text-sm text-slate-500">
                          No drafts yet. Generate one to get started.
                        </p>
                      ) : (
                        <ul className="mt-3 space-y-3">
                          {selectedReview.drafts.map((d) => (
                            <li
                              key={d.id}
                              className="rounded border border-slate-200 p-3"
                            >
                              {editingDraftId === d.id ? (
                                <div>
                                  <textarea
                                    value={editDraftText}
                                    onChange={(e) => setEditDraftText(e.target.value)}
                                    className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                                    rows={4}
                                  />
                                  <div className="mt-2 flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleSaveDraftEdit(d.id)}
                                      disabled={!!actioning || !editDraftText.trim()}
                                      className="text-xs font-medium text-blue-600 hover:underline disabled:opacity-50"
                                    >
                                      {actioning === `edit-${d.id}` ? "Saving…" : "Save"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={cancelEditDraft}
                                      className="text-xs text-slate-600 hover:underline"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-sm text-slate-700">
                                  {d.draftText}
                                </p>
                              )}
                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                <StatusBadge status={d.status} />
                                {d.status === "draft" && editingDraftId !== d.id && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => startEditDraft(d)}
                                      disabled={!!actioning}
                                      className="text-xs text-blue-600 hover:underline disabled:opacity-50"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDraftAction(d.id, "submit")
                                      }
                                      disabled={!!actioning}
                                      className="text-xs text-blue-600 hover:underline disabled:opacity-50"
                                    >
                                      Submit
                                    </button>
                                  </>
                                )}
                                {d.status === "needs_review" && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDraftAction(d.id, "approve")
                                      }
                                      disabled={!!actioning}
                                      className="text-xs text-green-600 hover:underline disabled:opacity-50"
                                    >
                                      Approve
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDraftAction(d.id, "reject")
                                      }
                                      disabled={!!actioning}
                                      className="text-xs text-red-600 hover:underline disabled:opacity-50"
                                    >
                                      Reject
                                    </button>
                                  </>
                                )}
                                {d.status === "approved" && (
                                  <button
                                    type="button"
                                    onClick={() => handlePublishDraft(d.id)}
                                    disabled={!!actioning}
                                    className="text-xs font-medium text-indigo-600 hover:underline disabled:opacity-50"
                                  >
                                    Publish to Google
                                  </button>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              )
            ) : (
              <div className="flex flex-col items-center justify-center p-12 text-slate-500">
                <p className="text-sm">Select a review to view details</p>
                <p className="mt-1 text-xs">
                  Create and manage response drafts
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ReviewsPage() {
  return (
    <Suspense fallback={<div className="text-slate-600">Loading…</div>}>
      <ReviewsPageContent />
    </Suspense>
  );
}
