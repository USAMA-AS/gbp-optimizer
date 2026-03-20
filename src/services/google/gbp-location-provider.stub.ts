/**
 * STUB: Returns mock locations when GMB is not configured.
 * Use for development/demo when real Google API credentials are unavailable.
 */

import type { IGbpLocationProvider, GbpLocation } from "./gbp-location-provider.interface";

const STUB_LOCATIONS: GbpLocation[] = [
  {
    name: "accounts/demo-account-1/locations/demo-location-1",
    title: "Demo Location",
    storeCode: "DEMO1",
  },
];

export const stubGbpLocationProvider: IGbpLocationProvider = {
  async listLocations(_connectionId: string, _accountName: string): Promise<GbpLocation[]> {
    return [...STUB_LOCATIONS];
  },
};
