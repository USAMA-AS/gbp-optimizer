"use client";

type Variant =
  | "draft"
  | "needs_review"
  | "approved"
  | "published"
  | "failed"
  | "pending"
  | "responded"
  | "synced"
  | "default";

const VARIANT_STYLES: Record<Variant, string> = {
  draft: "bg-slate-100 text-slate-700",
  needs_review: "bg-amber-100 text-amber-800",
  approved: "bg-blue-100 text-blue-800",
  published: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800",
  pending: "bg-amber-100 text-amber-800",
  responded: "bg-green-100 text-green-800",
  synced: "bg-slate-100 text-slate-600",
  default: "bg-slate-100 text-slate-700",
};

function mapStatusToVariant(status: string | null | undefined): Variant {
  if (!status) return "default";
  const s = status.toLowerCase().replace(/-/g, "_");
  if (VARIANT_STYLES[s as Variant]) return s as Variant;
  return "default";
}

export interface StatusBadgeProps {
  status: string | null | undefined;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, label, className = "" }: StatusBadgeProps) {
  const variant = mapStatusToVariant(status);
  const displayLabel = label ?? status ?? "—";
  return (
    <span
      className={`inline-flex rounded px-2 py-1 text-xs font-medium ${VARIANT_STYLES[variant]} ${className}`}
    >
      {displayLabel}
    </span>
  );
}
