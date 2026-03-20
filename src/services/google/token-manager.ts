import { OAuth2Client } from "google-auth-library";
import { prisma } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { decryptToken, encryptToken } from "@/lib/token-encryption";
import { logger } from "@/lib/logger";
import { Errors } from "@/lib/errors";
import { isGmbConfigured } from "./connection-validation";

const GBP_SCOPES = ["https://www.googleapis.com/auth/business.manage"];
const TOKEN_EXPIRY_BUFFER_MS = 5 * 60 * 1000; // 5 min before expiry

function getEncryptionKey(): string {
  const key = getEnv().TOKEN_ENCRYPTION_KEY;
  if (!key || key.length < 32) {
    throw Errors.BadRequest(
      "TOKEN_ENCRYPTION_KEY must be set and at least 32 characters for GBP connection"
    );
  }
  return key;
}

export function createOAuth2Client(): OAuth2Client {
  const env = getEnv();
  if (!env.GMB_CLIENT_ID || !env.GMB_CLIENT_SECRET || !env.GMB_REDIRECT_URI) {
    throw Errors.BadRequest("GMB OAuth is not configured. Set GMB_CLIENT_ID, GMB_CLIENT_SECRET, GMB_REDIRECT_URI.");
  }
  return new OAuth2Client(
    env.GMB_CLIENT_ID,
    env.GMB_CLIENT_SECRET,
    env.GMB_REDIRECT_URI
  );
}

export function getAuthUrl(state: string): string {
  const client = createOAuth2Client();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent", // Force consent to get refresh token
    scope: GBP_SCOPES,
    state,
  });
}

export async function exchangeCodeForTokens(
  code: string,
  connectionId: string,
  googleAccountEmail?: string
): Promise<void> {
  const client = createOAuth2Client();
  const { tokens } = await client.getToken(code);
  if (!tokens.access_token || !tokens.refresh_token) {
    throw Errors.BadRequest("Google did not return access and refresh tokens.");
  }

  let email = googleAccountEmail ?? "connected@google";
  try {
    client.setCredentials(tokens);
    const { data } = await client.request<{ email?: string }>({
      url: "https://www.googleapis.com/oauth2/v2/userinfo",
    });
    if (data?.email) email = data.email;
  } catch {
    // Use provided or default
  }

  const encryptionKey = getEncryptionKey();
  const encryptedAccess = encryptToken(tokens.access_token, encryptionKey);
  const encryptedRefresh = encryptToken(tokens.refresh_token, encryptionKey);
  const expiry = tokens.expiry_date ? new Date(tokens.expiry_date) : null;

  const maxAccessLen = 500;
  const maxRefreshLen = 500;
  if (encryptedAccess.length > maxAccessLen || encryptedRefresh.length > maxRefreshLen) {
    logger.warn("Encrypted token may exceed DB column size", {
      connectionId,
      accessLen: encryptedAccess.length,
      refreshLen: encryptedRefresh.length,
    });
  }

  await prisma.googleConnection.update({
    where: { id: connectionId },
    data: {
      googleAccountEmail: email,
      accessTokenReference: encryptedAccess.slice(0, 512),
      refreshTokenReference: encryptedRefresh.slice(0, 512),
      tokenExpiry: expiry,
      scopes: GBP_SCOPES,
      status: "active",
    },
  });

  logger.info("Stored tokens for GBP connection", { connectionId, email });
}

export async function getValidAccessToken(connectionId: string): Promise<string> {
  const conn = await prisma.googleConnection.findUnique({
    where: { id: connectionId },
  });
  if (!conn) throw Errors.NotFound("Connection");
  if (conn.status !== "active") throw Errors.BadRequest("Connection is not active.");

  const encryptedAccess = conn.accessTokenReference;
  const encryptedRefresh = conn.refreshTokenReference;
  if (!encryptedAccess || !encryptedRefresh) {
    throw Errors.BadRequest("No tokens stored for this connection.");
  }

  const encryptionKey = getEncryptionKey();
  const now = Date.now();
  const expiry = conn.tokenExpiry?.getTime() ?? 0;
  const isExpired = expiry && expiry - TOKEN_EXPIRY_BUFFER_MS < now;

  if (!isExpired && encryptedAccess) {
    try {
      return decryptToken(encryptedAccess, encryptionKey);
    } catch {
      logger.warn("Failed to decrypt access token, will refresh", { connectionId });
    }
  }

  const refreshToken = decryptToken(encryptedRefresh, encryptionKey);
  const client = createOAuth2Client();
  client.setCredentials({ refresh_token: refreshToken });
  const { credentials } = await client.refreshAccessToken();

  if (!credentials.access_token) {
    throw Errors.BadRequest("Failed to refresh access token.");
  }

  const newEncrypted = encryptToken(credentials.access_token, encryptionKey);
  const newExpiry = credentials.expiry_date ? new Date(credentials.expiry_date) : null;

  await prisma.googleConnection.update({
    where: { id: connectionId },
    data: {
      accessTokenReference: newEncrypted.slice(0, 512),
      tokenExpiry: newExpiry,
    },
  });

  logger.debug("Refreshed access token", { connectionId });
  return credentials.access_token;
}

export function isGmbConnectionConfigured(): boolean {
  return isGmbConfigured();
}

export { isGmbConfigured };
