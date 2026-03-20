/**
 * Factory for GBP account/location providers.
 * Returns real or stub implementation based on GMB configuration.
 */

import { isGmbConfigured } from "./connection-validation";
import type { IGbpAccountProvider } from "./gbp-account-provider.interface";
import type { IGbpLocationProvider } from "./gbp-location-provider.interface";
import { realGbpAccountProvider } from "./gbp-account-provider.real";
import { stubGbpAccountProvider } from "./gbp-account-provider.stub";
import { realGbpLocationProvider } from "./gbp-location-provider.real";
import { stubGbpLocationProvider } from "./gbp-location-provider.stub";

export function getAccountProvider(): IGbpAccountProvider {
  return isGmbConfigured() ? realGbpAccountProvider : stubGbpAccountProvider;
}

export function getLocationProvider(): IGbpLocationProvider {
  return isGmbConfigured() ? realGbpLocationProvider : stubGbpLocationProvider;
}
