"use client";

interface EmptyStateProps {
  title: string;
  message?: string;
  action?: { label: string; href?: string; onClick?: () => void };
  className?: string;
}

export function EmptyState({ title, message, action, className = "" }: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-white p-12 text-center ${className}`}
    >
      <p className="font-medium text-slate-900">{title}</p>
      {message && <p className="mt-2 text-sm text-slate-500">{message}</p>}
      {action && (
        <div className="mt-4">
          {action.href ? (
            <a
              href={action.href}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              {action.label}
            </a>
          ) : (
            <button
              type="button"
              onClick={action.onClick}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              {action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
