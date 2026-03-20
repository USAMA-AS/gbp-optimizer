/**
 * STUB: Returns mock business accounts when GMB is not configured.
 * Use for development/demo when real Google API credentials are unavailable.
 * Replace with realGbpAccountProvider when GMB is configured.
 */

import type { IGbpAccountProvider, GbpAccount } from "./gbp-account-provider.interface";

const STUB_ACCOUNTS: GbpAccount[] = [
  {
    name: "accounts/demo-account-1",
    accountName: "Demo Business Account",
    type: "ORGANIZATION",
  },
];

export const stubGbpAccountProvider: IGbpAccountProvider = {
  async listAccounts(_connectionId: string): Promise<GbpAccount[]> {
    return [...STUB_ACCOUNTS];
  },
};
