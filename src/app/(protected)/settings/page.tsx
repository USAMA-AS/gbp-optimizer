"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

interface Permissions {
  role: string;
  canEditRecommendation: boolean;
  canSubmitForReview: boolean;
  canApproveOrReject: boolean;
  canPublishRecommendation: boolean;
}

export default function SettingsPage() {
  const { data: session, status } = useSession();
  const [permissions, setPermissions] = useState<Permissions | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/me/permissions")
      .then((res) => res.json())
      .then((data) => setPermissions(data.data ?? null))
      .catch(() => setPermissions(null))
      .finally(() => setLoading(false));
  }, []);

  const isAdmin = permissions?.role === "admin";

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Settings</h1>
        <p className="mt-1 text-slate-600">
          Manage your account and preferences.
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900">Profile</h2>
        <div className="mt-4 space-y-2">
          <div>
            <p className="text-xs text-slate-500">Name</p>
            <p className="text-sm font-medium text-slate-900">
              {session?.user?.name ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Email</p>
            <p className="text-sm font-medium text-slate-900">
              {session?.user?.email ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Role</p>
            <p className="text-sm font-medium text-slate-900 capitalize">
              {loading ? "…" : permissions?.role ?? "—"}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900">Permissions</h2>
        <p className="mt-1 text-sm text-slate-500">
          Your role determines what actions you can take.
        </p>
        <ul className="mt-4 space-y-2">
          <li className="flex items-center gap-2 text-sm text-slate-700">
            <span
              className={`h-2 w-2 rounded-full ${
                permissions?.canEditRecommendation ? "bg-green-500" : "bg-slate-300"
              }`}
            />
            Edit recommendations
          </li>
          <li className="flex items-center gap-2 text-sm text-slate-700">
            <span
              className={`h-2 w-2 rounded-full ${
                permissions?.canSubmitForReview ? "bg-green-500" : "bg-slate-300"
              }`}
            />
            Submit for review
          </li>
          <li className="flex items-center gap-2 text-sm text-slate-700">
            <span
              className={`h-2 w-2 rounded-full ${
                permissions?.canApproveOrReject ? "bg-green-500" : "bg-slate-300"
              }`}
            />
            Approve or reject
          </li>
          <li className="flex items-center gap-2 text-sm text-slate-700">
            <span
              className={`h-2 w-2 rounded-full ${
                permissions?.canPublishRecommendation ? "bg-green-500" : "bg-slate-300"
              }`}
            />
            Publish to Google
          </li>
        </ul>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900">Quick links</h2>
        <ul className="mt-4 space-y-2">
          <li>
            <Link
              href="/connect"
              className="text-sm text-blue-600 hover:underline"
            >
              Connect Google
            </Link>
          </li>
          <li>
            <Link
              href="/accounts"
              className="text-sm text-blue-600 hover:underline"
            >
              Manage accounts
            </Link>
          </li>
          <li>
            <Link
              href="/locations"
              className="text-sm text-blue-600 hover:underline"
            >
              Locations
            </Link>
          </li>
          <li>
            <Link
              href="/reports"
              className="text-sm text-blue-600 hover:underline"
            >
              Operational reports
            </Link>
          </li>
          <li>
            <Link
              href="/changelog"
              className="text-sm text-blue-600 hover:underline"
            >
              Changelog
            </Link>
          </li>
          {isAdmin && (
            <li>
              <Link
                href="/admin"
                className="text-sm text-blue-600 hover:underline"
              >
                Admin
              </Link>
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
