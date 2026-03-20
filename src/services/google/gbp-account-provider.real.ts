/**
 * Real Google Business Profile API account provider.
 * Requires GMB credentials and valid connection tokens.
 */

import type { IGbpAccountProvider, GbpAccount } from "./gbp-account-provider.interface";
import { getValidAccessToken } from "./token-manager";
import { logger } from "@/lib/logger";
import { Errors } from "@/lib/errors";

const ACCOUNT_MANAGEMENT_BASE = "https://mybusinessaccountmanagement.googleapis.com/v1";

async function gbpFetch<T>(connectionId: string, url: string): Promise<T> {
  const accessToken = await getValidAccessToken(connectionId);
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const body = await res.text();
    logger.error("GBP API error", { url, status: res.status, body });
    if (res.status === 401) {
      throw Errors.BadRequest("Google token expired or invalid. Try reconnecting.");
    }
    if (res.status === 403) {
      throw Errors.Forbidden("Missing Business Profile API access or scope.");
    }
    throw Errors.BadRequest(`Google API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

export const realGbpAccountProvider: IGbpAccountProvider = {
  async listAccounts(connectionId: string): Promise<GbpAccount[]> {
    const data = await gbpFetch<{ accounts?: GbpAccount[] }>(
      connectionId,
      `${ACCOUNT_MANAGEMENT_BASE}/accounts`
    );
    return data.accounts ?? [];
  },
};
