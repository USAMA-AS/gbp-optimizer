/**
 * Builds prompt input context from location, categories, services, and prior data.
 */

import type { LocationAnalysisInput } from "@/services/recommendations/types";
import type { RecentProfileData } from "./context-loader";

export interface PromptContextInput {
  location: LocationAnalysisInput;
  /** Optional extra context (e.g. review text, current description) */
  extra?: Record<string, unknown>;
  /** Optional recent profile data for consistency and activity signals */
  recentProfile?: RecentProfileData | null;
}

/**
 * Serialize location context for inclusion in AI prompts.
 */
export function buildLocationContext(input: PromptContextInput): string {
  const { location, extra = {} } = input;
  const parts: string[] = [];

  parts.push(`Business/Location: ${location.locationName}`);
  if (location.primaryPhone) parts.push(`Phone: ${location.primaryPhone}`);
  if (location.websiteUrl) parts.push(`Website: ${location.websiteUrl}`);

  const categories = location.categories.map((c) => c.categoryName).filter(Boolean);
  if (categories.length > 0) {
    parts.push(`Categories: ${categories.join(", ")}`);
  }

  const services = location.services
    .filter((s) => s.status === "active")
    .map((s) => s.serviceName)
    .filter(Boolean);
  if (services.length > 0) {
    parts.push(`Services: ${services.join(", ")}`);
  }

  const desc = location.businessDescription?.currentText?.trim();
  if (desc) {
    parts.push(`Current business description: ${desc.slice(0, 500)}${desc.length > 500 ? "..." : ""}`);
  }

  if (Object.keys(extra).length > 0) {
    parts.push("Additional context: " + JSON.stringify(extra, null, 0).slice(0, 500));
  }

  return parts.join("\n");
}

/**
 * Build enriched context including recent profile data for better AI drafts.
 */
export function buildEnrichedContext(input: PromptContextInput): string {
  const base = buildLocationContext(input);
  const { recentProfile } = input;
  if (!recentProfile) return base;

  const parts: string[] = [base];

  if (recentProfile.recentReviews.length > 0) {
    const samples = recentProfile.recentReviews
      .slice(0, 3)
      .map((r) => {
        const txt = (r.reviewText ?? "").slice(0, 80);
        return `[${r.rating ?? "?"}★] ${txt}${txt.length >= 80 ? "…" : ""}`;
      })
      .join(" | ");
    parts.push(`Recent review samples (for tone reference): ${samples}`);
    parts.push(`Profile: ${recentProfile.reviewCount} reviews, ${recentProfile.respondedCount} responded`);
  }

  if (recentProfile.recentPosts.length > 0) {
    const titles = recentProfile.recentPosts
      .map((p) => p.title ?? "Untitled")
      .filter(Boolean)
      .join("; ");
    parts.push(`Recent post titles (for consistency): ${titles}`);
  }

  return parts.join("\n");
}

/**
 * Build a minimal context object for logging (avoids storing full prompts).
 */
export function buildLoggableContext(input: PromptContextInput): Record<string, unknown> {
  const { location, recentProfile } = input;
  const out: Record<string, unknown> = {
    locationName: location.locationName,
    categoryCount: location.categories.length,
    serviceCount: location.services.filter((s) => s.status === "active").length,
    hasDescription: !!location.businessDescription?.currentText?.trim(),
  };
  if (recentProfile) {
    out.recentReviewsCount = recentProfile.recentReviews.length;
    out.recentPostsCount = recentProfile.recentPosts.length;
  }
  return out;
}
