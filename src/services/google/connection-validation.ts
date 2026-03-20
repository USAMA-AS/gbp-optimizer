/**
 * Connection validation utilities.
 * Centralizes GMB config checks and connection state validation.
 */

import { getEnv } from "@/lib/env";

export function isGmbConfigured(): boolean {
  const env = getEnv();
  return !!(
    env.GMB_CLIENT_ID &&
    env.GMB_CLIENT_SECRET &&
    env.GMB_REDIRECT_URI &&
    env.TOKEN_ENCRYPTION_KEY
  );
}

export function validateConnectionActive(status: string): void {
  if (status !== "active") {
    throw new Error("Connection is not active.");
  }
}
