/**
 * Provider interface for fetching business accounts from a source (Google API or stub).
 * Enables swapping real vs stub implementation based on configuration.
 */

export interface GbpAccount {
  name: string;
  accountName?: string;
  type?: string;
  role?: string;
}

export interface IGbpAccountProvider {
  listAccounts(connectionId: string): Promise<GbpAccount[]>;
}
