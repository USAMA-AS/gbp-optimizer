"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Location {
  id: string;
  locationName: string;
  lastSyncedAt: string | null;
  syncStatus: string | null;
  businessAccount: {
    id: string;
    accountName: string;
  };
}

interface UserContext {
  selectedAccountId: string | null;
  selectedLocationId: string | null;
  selectedAccount?: { id: string; accountName: string } | null;
  selectedLocation?: { id: string; locationName: string } | null;
}

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [userContext, setUserContext] = useState<UserContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [settingContext, setSettingContext] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function fetchData() {
    setLoading(true);
    setError(null);
    try {
      const [locRes, ctxRes] = await Promise.all([
        fetch("/api/locations"),
        fetch("/api/user/context"),
      ]);
      const locData = await locRes.json();
      const ctxData = ctxRes.ok ? await ctxRes.json() : null;
      setLocations(locData.data ?? []);
      setUserContext(ctxData?.data ?? null);
    } catch {
      setError("Failed to load locations.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  async function handleSetLocation(accountId: string, locationId: string) {
    setSettingContext(true);
    setError(null);
    try {
      const res = await fetch("/api/user/context", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedAccountId: accountId, selectedLocationId: locationId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Failed to set");
      setUserContext(data.data);
      setMessage("Current location updated.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to set location.");
    } finally {
      setSettingContext(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Locations</h1>
          {userContext?.selectedLocation && (
            <p className="mt-1 text-sm text-slate-500">
              Current: {userContext.selectedAccount?.accountName ?? "—"} → {userContext.selectedLocation.locationName}
            </p>
          )}
        </div>
        <Link
          href="/accounts"
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Manage accounts
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800" role="status">
          {message}
        </div>
      )}

      {loading ? (
        <p className="text-slate-600">Loading…</p>
      ) : locations.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-8 text-center">
          <p className="text-slate-600">No locations yet.</p>
          <p className="mt-1 text-sm text-slate-500">
            <Link href="/accounts" className="text-blue-600 hover:underline">
              Connect Google
            </Link>{" "}
            and sync your Business Profiles to see locations here.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-900">Location</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-900">Account</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-900">Last synced</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-900">Status</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-900">Current</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {locations.map((loc) => (
                <tr key={loc.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{loc.locationName}</td>
                  <td className="px-4 py-3 text-slate-600">{loc.businessAccount.accountName}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {loc.lastSyncedAt ? new Date(loc.lastSyncedAt).toLocaleString() : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {loc.syncStatus ? (
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${
                          loc.syncStatus === "success"
                            ? "bg-green-100 text-green-800"
                            : loc.syncStatus === "failed"
                              ? "bg-red-100 text-red-800"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {loc.syncStatus}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleSetLocation(loc.businessAccount.id, loc.id)}
                      disabled={settingContext || userContext?.selectedLocationId === loc.id}
                      className="text-sm text-blue-600 hover:underline disabled:opacity-50"
                    >
                      {userContext?.selectedLocationId === loc.id ? "Current" : "Set as current"}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/locations/${loc.id}`}
                      className="text-sm text-blue-600 hover:underline"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
