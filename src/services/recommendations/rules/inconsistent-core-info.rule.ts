import type { RecommendationRule } from "../types";

function hasAddress(addressJson: unknown): boolean {
  if (!addressJson || typeof addressJson !== "object") return false;
  const a = addressJson as Record<string, unknown>;
  const lines = a.addressLines as string[] | undefined;
  const locality = a.locality as string | undefined;
  return !!(lines?.length || locality);
}

export const inconsistentCoreInfoRule: RecommendationRule = (input) => {
  const missing: string[] = [];
  if (!input.primaryPhone?.trim()) missing.push("phone");
  if (!input.websiteUrl?.trim()) missing.push("website");
  if (!hasAddress(input.addressJson)) missing.push("address");
  if (!input.hoursJson) missing.push("business hours");

  if (missing.length === 0) return null;

  const critical = missing.filter((m) => m === "phone" || m === "address");
  const priority = critical.length > 0 ? "high" : "medium";

  return {
    recommendationType: "core_info",
    title: "Complete core business info",
    summary: `Missing: ${missing.join(", ")}. Customers need this info to contact and find you.`,
    rationale:
      "Phone, address, website, and hours are essential for local SEO and conversion. Incomplete core info can hurt visibility and cause lost leads.",
    priority: missing.includes("phone") ? "critical" : priority,
    estimatedImpact: "high",
    targetEntityType: "location",
    currentValueJson: { missing, hasPhone: !!input.primaryPhone, hasWebsite: !!input.websiteUrl, hasAddress: hasAddress(input.addressJson), hasHours: !!input.hoursJson },
    proposedValueJson: { missing: [] },
  };
};
