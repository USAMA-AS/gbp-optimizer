/**
 * Real Google Business Profile API location provider.
 * Requires GMB credentials and valid connection tokens.
 */

import type { IGbpLocationProvider, GbpLocation } from "./gbp-location-provider.interface";
import { getValidAccessToken } from "./token-manager";
import { logger } from "@/lib/logger";
import { Errors } from "@/lib/errors";

const BUSINESS_INFO_BASE = "https://mybusinessbusinessinformation.googleapis.com/v1";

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

export const realGbpLocationProvider: IGbpLocationProvider = {
  async listLocations(connectionId: string, accountName: string): Promise<GbpLocation[]> {
    const locations: GbpLocation[] = [];
    let pageToken: string | undefined;

    do {
      const params = new URLSearchParams({
        readMask: "name,title,storeCode,storefrontAddress,languageCode,regularHours",
        pageSize: "100",
      });
      if (pageToken) params.set("pageToken", pageToken);

      const data = await gbpFetch<{
        locations?: GbpLocation[];
        nextPageToken?: string;
      }>(
        connectionId,
        `${BUSINESS_INFO_BASE}/${accountName}/locations?${params}`
      );

      if (data.locations) locations.push(...data.locations);
      pageToken = data.nextPageToken;
    } while (pageToken);

    return locations;
  },
};
