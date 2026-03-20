"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

interface Connection {
  id: string;
  googleAccountEmail: string;
  status: string;
  createdAt: string;
}

interface Account {
  id: string;
  accountName: string;
  googleConnection: { id: string; googleAccountEmail: string };
  locations: { id: string; locationName: string; lastSyncedAt: string | null; syncStatus: string | null }[];
}

interface UserContext {
  selectedAccountId: string | null;
  selectedLocationId: string | null;
  selectedAccount?: { id: string; accountName: string } | null;
  selectedLocation?: { id: string; locationName: string } | null;
}

function AccountsPageContent() {
  const searchParams = useSearchParams();
  const [connections, setConnections] = useState<Connection[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [gmbConfigured, setGmbConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [expandedAccounts, setExpandedAccounts] = useState<Set<string>>(new Set());
  const [selectedLocations, setSelectedLocations] = useState<Set<string>>(new Set());
  const [userContext, setUserContext] = useState<UserContext | null>(null);
  const [settingContext, setSettingContext] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const err = searchParams.get("error");
    const connected = searchParams.get("connected");
    if (err) {
      setError(err === "cancelled" ? "Connection was cancelled." : err === "connection_failed" ? "Failed to connect. Please try again." : "An error occurred.");
      window.history.replaceState({}, "", "/accounts");
    } else if (connected) {
      setMessage("Google account connected successfully.");
      window.history.replaceState({}, "", "/accounts");
    }
  }, [searchParams]);

  async function fetchData() {
    setLoading(true);
    setError(null);
    try {
      const [connRes, accRes, ctxRes] = await Promise.all([
        fetch("/api/google/connections"),
        fetch("/api/accounts"),
        fetch("/api/user/context"),
      ]);
      if (!connRes.ok || !accRes.ok) throw new Error("Failed to load");
      const connData = await connRes.json();
      const accData = await accRes.json();
      setConnections(connData.data ?? []);
      setAccounts(accData.data ?? []);
      setGmbConfigured(connData.gmbConfigured ?? false);
      setUserContext(ctxRes.ok ? (await ctxRes.json()).data ?? null : null);
    } catch {
      setError("Failed to load connections and accounts.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  async function handleConnect() {
    setError(null);
    try {
      const res = await fetch("/api/google/connections", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Failed to initiate");
      if (data.redirectUrl) window.location.href = data.redirectUrl;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to connect.");
    }
  }

  async function handleSyncAccounts(connectionId: string) {
    setSyncing(connectionId);
    setError(null);
    try {
      const res = await fetch("/api/accounts/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ connectionId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Sync failed");
      setMessage("Accounts synced.");
      await fetchData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sync failed.");
    } finally {
      setSyncing(null);
    }
  }

  async function handleSyncLocations(connectionId: string, accountIds?: string[]) {
    setSyncing(connectionId);
    setError(null);
    try {
      const res = await fetch("/api/locations/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ connectionId, accountIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Sync failed");
      setMessage("Locations synced.");
      await fetchData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sync failed.");
    } finally {
      setSyncing(null);
    }
  }

  async function handleRevoke(connectionId: string) {
    if (!confirm("Revoke this connection? You will need to reconnect to sync again.")) return;
    setError(null);
    try {
      const res = await fetch(`/api/google/connections/${connectionId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error?.message ?? "Failed to revoke");
      }
      setMessage("Connection revoked.");
      await fetchData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to revoke.");
    }
  }

  function toggleAccount(accountId: string) {
    setExpandedAccounts((prev) => {
      const next = new Set(prev);
      if (next.has(accountId)) next.delete(accountId);
      else next.add(accountId);
      return next;
    });
  }

  function toggleLocation(locationId: string) {
    setSelectedLocations((prev) => {
      const next = new Set(prev);
      if (next.has(locationId)) next.delete(locationId);
      else next.add(locationId);
      return next;
    });
  }

  async function handleSetAccount(accountId: string) {
    setSettingContext(true);
    setError(null);
    try {
      const res = await fetch("/api/user/context", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedAccountId: accountId, selectedLocationId: null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Failed to set");
      setUserContext(data.data);
      setMessage("Current account updated.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to set account.");
    } finally {
      setSettingContext(false);
    }
  }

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
          <h1 className="text-2xl font-semibold text-slate-900">Accounts & Locations</h1>
          {userContext?.selectedAccount && (
            <p className="mt-1 text-sm text-slate-500">
              Current: {userContext.selectedAccount.accountName}
              {userContext.selectedLocation && ` → ${userContext.selectedLocation.locationName}`}
            </p>
          )}
        </div>
        {gmbConfigured && (
          <button
            type="button"
            onClick={handleConnect}
            className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Connect Google
          </button>
        )}
      </div>

      {!gmbConfigured && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Google Business Profile connection is not configured. Set GMB_CLIENT_ID, GMB_CLIENT_SECRET, GMB_REDIRECT_URI, and TOKEN_ENCRYPTION_KEY in your environment.
        </div>
      )}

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
      ) : (
        <div className="space-y-6">
          {connections.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-8 text-center">
              <p className="text-slate-600">No Google connections yet.</p>
              <p className="mt-1 text-sm text-slate-500">Connect a Google account with Business Profile access to manage locations.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {connections.map((conn) => (
                <div key={conn.id} className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-slate-900">{conn.googleAccountEmail}</p>
                      <p className="text-xs text-slate-500">Status: {conn.status}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSyncAccounts(conn.id)}
                        disabled={!!syncing}
                        className="rounded-md bg-slate-900 px-3 py-1.5 text-sm text-white hover:bg-slate-800 disabled:opacity-50"
                      >
                        {syncing === conn.id ? "Syncing…" : "Sync accounts"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRevoke(conn.id)}
                        className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
                      >
                        Revoke
                      </button>
                    </div>
                  </div>

                  {accounts.filter((a) => a.googleConnection.id === conn.id).length === 0 ? (
                    <p className="mt-3 text-sm text-slate-500">Sync accounts to fetch business profiles.</p>
                  ) : (
                    <div className="mt-4 space-y-2">
                      {accounts
                        .filter((a) => a.googleConnection.id === conn.id)
                        .map((account) => (
                          <div key={account.id} className="rounded border border-slate-100 bg-slate-50 p-3">
                            <div className="flex items-center justify-between">
                              <button
                                type="button"
                                onClick={() => toggleAccount(account.id)}
                                className="flex flex-1 items-center justify-between text-left"
                              >
                                <span className="font-medium text-slate-800">{account.accountName}</span>
                                <span className="text-slate-400">
                                  {expandedAccounts.has(account.id) ? "▼" : "▶"} {account.locations.length} locations
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSetAccount(account.id)}
                                disabled={settingContext || userContext?.selectedAccountId === account.id}
                                className="ml-2 rounded px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 disabled:opacity-50"
                              >
                                {userContext?.selectedAccountId === account.id ? "Current" : "Set as current"}
                              </button>
                            </div>
                            {expandedAccounts.has(account.id) && (
                              <div className="mt-3 space-y-2 pl-4">
                                {account.locations.map((loc) => (
                                  <div key={loc.id} className="flex items-center justify-between rounded bg-white p-2">
                                    <label className="flex cursor-pointer items-center gap-2">
                                      <input
                                        type="checkbox"
                                        checked={selectedLocations.has(loc.id)}
                                        onChange={() => toggleLocation(loc.id)}
                                      />
                                      <span>{loc.locationName}</span>
                                      {loc.lastSyncedAt && (
                                        <span className="text-xs text-slate-500">
                                          Last synced: {new Date(loc.lastSyncedAt).toLocaleDateString()}
                                        </span>
                                      )}
                                    </label>
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => handleSetLocation(account.id, loc.id)}
                                        disabled={settingContext || userContext?.selectedLocationId === loc.id}
                                        className="text-xs text-blue-600 hover:underline disabled:opacity-50"
                                      >
                                        {userContext?.selectedLocationId === loc.id ? "Current" : "Set as current"}
                                      </button>
                                      <Link
                                        href={`/locations/${loc.id}`}
                                        className="text-sm text-blue-600 hover:underline"
                                      >
                                        View
                                      </Link>
                                    </div>
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={() => handleSyncLocations(conn.id, [account.id])}
                                  disabled={!!syncing}
                                  className="text-sm text-blue-600 hover:underline disabled:opacity-50"
                                >
                                  {syncing === conn.id ? "Syncing…" : "Sync locations"}
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AccountsPage() {
  return (
    <Suspense fallback={<div className="text-slate-600">Loading…</div>}>
      <AccountsPageContent />
    </Suspense>
  );
}
