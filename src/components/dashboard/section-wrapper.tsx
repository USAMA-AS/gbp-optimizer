/**
 * Reusable wrapper for dashboard sections.
 * Handles loading, empty, and error states.
 */

interface SectionWrapperProps {
  title: string;
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyMessage?: string;
  children: React.ReactNode;
  /** Optional link for "View all" or similar */
  actionHref?: string;
  actionLabel?: string;
}

export function SectionWrapper({
  title,
  loading,
  error,
  empty,
  emptyMessage = "No data available.",
  children,
  actionHref,
  actionLabel,
}: SectionWrapperProps) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        {actionHref && actionLabel && (
          <a
            href={actionHref}
            className="text-sm text-blue-600 hover:underline"
          >
            {actionLabel}
          </a>
        )}
      </div>

      {loading && (
        <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
          Loading…
        </div>
      )}

      {!loading && error && (
        <div
          className="mt-4 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          role="alert"
        >
          {error}
        </div>
      )}

      {!loading && !error && empty && (
        <p className="mt-4 text-sm text-slate-500">{emptyMessage}</p>
      )}

      {!loading && !error && !empty && <div className="mt-4">{children}</div>}
    </section>
  );
}
