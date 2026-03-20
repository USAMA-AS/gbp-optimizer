import type { GbpAccount } from "./gbp-account-provider.interface";
import type { GbpLocation } from "./gbp-location-provider.interface";
import { getAccountProvider } from "./gbp-providers";
import { getLocationProvider } from "./gbp-providers";
import { getValidAccessToken } from "./token-manager";
import { logger } from "@/lib/logger";
import { Errors } from "@/lib/errors";

const BUSINESS_INFO_BASE = "https://mybusinessbusinessinformation.googleapis.com/v1";

export type { GbpAccount, GbpLocation };

export async function listAccounts(connectionId: string): Promise<GbpAccount[]> {
  return getAccountProvider().listAccounts(connectionId);
}

export async function listLocations(
  connectionId: string,
  accountName: string
): Promise<GbpLocation[]> {
  return getLocationProvider().listLocations(connectionId, accountName);
}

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

export async function getLocationDetails(
  connectionId: string,
  locationName: string
): Promise<GbpLocation | null> {
  const readMask = "name,title,storeCode,storefrontAddress,languageCode,regularHours,specialHours,websiteUri,phoneNumbers";
  const data = await gbpFetch<GbpLocation>(
    connectionId,
    `${BUSINESS_INFO_BASE}/${locationName}?readMask=${encodeURIComponent(readMask)}`
  );
  return data;
}
