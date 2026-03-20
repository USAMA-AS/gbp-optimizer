"use client";

import { useEffect, useState } from "react";

export interface LocationContext {
  selectedLocationId: string | null;
  selectedAccountId: string | null;
  selectedLocation: { id: string; locationName: string } | null;
  selectedAccount: { id: string; accountName: string } | null;
}

export function useLocationContext() {
  const [context, setContext] = useState<LocationContext | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/user/context")
      .then((res) => res.json())
      .then((data) => {
        setContext(data.data ?? null);
      })
      .catch(() => setContext(null))
      .finally(() => setLoading(false));
  }, []);

  return { context, loading, selectedLocationId: context?.selectedLocationId ?? null };
}
