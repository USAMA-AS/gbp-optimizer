/**
 * Provider interface for fetching locations from a source (Google API or stub).
 * Enables swapping real vs stub implementation based on configuration.
 */

export interface GbpLocation {
  name: string;
  title?: string;
  storeCode?: string;
  storefrontAddress?: Record<string, unknown>;
  languageCode?: string;
  regularHours?: Record<string, unknown>;
}

export interface IGbpLocationProvider {
  listLocations(connectionId: string, accountName: string): Promise<GbpLocation[]>;
}
