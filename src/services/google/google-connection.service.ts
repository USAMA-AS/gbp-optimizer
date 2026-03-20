import { logger } from "@/lib/logger";
import { logSecurityEvent } from "@/lib/security-logger";
import { Errors } from "@/lib/errors";
import { exchangeCodeForTokens, getAuthUrl } from "./token-manager";
import { isGmbConfigured } from "./connection-validation";
import { googleConnectionRepository } from "./google-connection.repository";
import { randomBytes } from "crypto";

export async function listConnections(userId: string) {
  return googleConnectionRepository.findByUserId(userId);
}

export async function getConnection(connectionId: string, userId: string) {
  const conn = await googleConnectionRepository.findByIdAndUserId(connectionId, userId);
  if (!conn) throw Errors.NotFound("Connection");
  return conn;
}

export async function initiateConnection(userId: string): Promise<{ redirectUrl: string; connectionId: string }> {
  if (!isGmbConfigured()) {
    throw Errors.BadRequest(
      "Google Business Profile connection is not configured. Set GMB_CLIENT_ID, GMB_CLIENT_SECRET, GMB_REDIRECT_URI, and TOKEN_ENCRYPTION_KEY."
    );
  }

  const conn = await googleConnectionRepository.create({
    userId,
    googleAccountEmail: "pending@connection",
    scopes: [],
    status: "active" as const,
  });

  const state = Buffer.from(
    JSON.stringify({ userId, connectionId: conn.id, nonce: randomBytes(16).toString("hex") })
  ).toString("base64url");
  const redirectUrl = getAuthUrl(state);

  return { redirectUrl, connectionId: conn.id };
}

export async function completeConnection(
  code: string,
  stateB64: string,
  sessionUserId: string
): Promise<{ connectionId: string }> {
  let state: { userId: string; connectionId: string; nonce: string };
  try {
    state = JSON.parse(Buffer.from(stateB64, "base64url").toString("utf8"));
  } catch {
    throw Errors.BadRequest("Invalid OAuth state.");
  }

  if (state.userId !== sessionUserId) {
    throw Errors.BadRequest("Session mismatch. Please try connecting again.");
  }

  const conn = await googleConnectionRepository.findByIdAndUserId(state.connectionId, state.userId);
  if (!conn) throw Errors.NotFound("Connection");

  await exchangeCodeForTokens(code, conn.id);

  return { connectionId: conn.id };
}

export async function revokeConnection(connectionId: string, userId: string): Promise<void> {
  const conn = await googleConnectionRepository.findByIdAndUserId(connectionId, userId);
  if (!conn) throw Errors.NotFound("Connection");

  await googleConnectionRepository.revoke(connectionId);
  logger.info("Revoked GBP connection", { connectionId, userId });
  logSecurityEvent({
    type: "CONNECTION_CHANGED",
    userId,
    resource: connectionId,
    action: "revoked",
  });
}

export async function getTokenStatus(connectionId: string, userId: string) {
  const conn = await getConnection(connectionId, userId);
  const hasTokens = !!(conn.accessTokenReference && conn.refreshTokenReference);
  const isExpired = conn.tokenExpiry ? conn.tokenExpiry.getTime() < Date.now() : true;
  return {
    valid: hasTokens && conn.status === "active",
    expiresAt: conn.tokenExpiry?.toISOString() ?? null,
    scopes: conn.scopes,
    needsRefresh: hasTokens && isExpired,
  };
}

export function checkGmbConfig(): boolean {
  return isGmbConfigured();
}
