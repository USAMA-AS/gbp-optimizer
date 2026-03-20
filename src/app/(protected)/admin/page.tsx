"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { ErrorAlert } from "@/components/shared/error-alert";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  connectionCount: number;
}

interface Connection {
  id: string;
  googleAccountEmail: string;
  status: string;
  createdAt: string;
  user: { id: string; name: string; email: string };
  accountCount: number;
  locationCount: number;
}

interface Permissions {
  userId: string;
  role: string;
}

export default function AdminPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [permissions, setPermissions] = useState<Permissions | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);

  async function updateUser(userId: string, updates: { role?: string; isActive?: boolean }) {
    setUpdating(userId);
    setError(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, ...updates }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error?.message ?? "Update failed");
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? { ...u, ...(updates.role && { role: updates.role }), ...(updates.isActive !== undefined && { isActive: updates.isActive }) }
            : u
        )
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setUpdating(null);
    }
  }

  async function fetchData() {
    setLoading(true);
    setError(null);
    try {
      const [permRes, usersRes, connRes] = await Promise.all([
        fetch("/api/me/permissions"),
        fetch("/api/admin/users"),
        fetch("/api/admin/connections"),
      ]);

      const permData = await permRes.json();
      setPermissions(permData?.data ?? null);

      if (permData?.data?.role !== "admin") {
        setError("Admin access required");
        setLoading(false);
        return;
      }

      if (!usersRes.ok) {
        const err = await usersRes.json();
        throw new Error(err.error?.message ?? "Failed to load users");
      }
      const usersData = await usersRes.json();
      setUsers(usersData.data ?? []);

      if (!connRes.ok) {
        const err = await connRes.json();
        throw new Error(err.error?.message ?? "Failed to load connections");
      }
      const connData = await connRes.json();
      setConnections(connData.data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  if (loading && !permissions) {
    return (
      <div className="flex min-h-[200px] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (permissions?.role !== "admin") {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold text-slate-900">Admin</h1>
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-amber-800">
          <p className="font-medium">Access denied</p>
          <p className="mt-1 text-sm">Admin role required to view this page.</p>
          <Link href="/settings" className="mt-4 inline-block text-sm font-medium text-amber-700 underline">
            Back to settings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Admin</h1>
        <Link href="/settings" className="text-sm text-slate-600 hover:underline">
          Settings
        </Link>
      </div>

      {error && <ErrorAlert message={error} onDismiss={() => setError(null)} />}

      <section>
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Users</h2>
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          {loading ? (
            <div className="flex justify-center p-8">
              <LoadingSpinner />
            </div>
          ) : (
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">Name</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">Email</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">Role</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">Connections</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 text-sm font-medium text-slate-900">{u.name}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-medium ${
                          u.isActive ? "bg-green-100 text-green-800" : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {u.isActive ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">{u.connectionCount}</td>
                    <td className="px-4 py-3">
                      {u.id === permissions?.userId ? (
                        <span className="text-xs text-slate-400">—</span>
                      ) : (
                        <button
                          type="button"
                          disabled={!!updating}
                          onClick={() => updateUser(u.id, { isActive: !u.isActive })}
                          className="text-xs font-medium text-slate-600 hover:text-slate-900 disabled:opacity-50"
                        >
                          {updating === u.id ? "…" : u.isActive ? "Disable" : "Enable"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Connection health</h2>
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          {loading ? (
            <div className="flex justify-center p-8">
              <LoadingSpinner />
            </div>
          ) : connections.length === 0 ? (
            <div className="p-8 text-center text-slate-500">No Google connections.</div>
          ) : (
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">User</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">Google account</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">Accounts / Locations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {connections.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 text-sm">
                      <span className="font-medium text-slate-900">{c.user.name}</span>
                      <p className="text-xs text-slate-500">{c.user.email}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">{c.googleAccountEmail}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-medium ${
                          c.status === "active"
                            ? "bg-green-100 text-green-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {c.accountCount} accounts · {c.locationCount} locations
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
