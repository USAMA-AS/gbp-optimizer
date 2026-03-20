/**
 * Security event logging with redaction of sensitive data.
 * Use for login, unauthorized access, permission denials, and sensitive actions.
 * Never logs secrets, tokens, or passwords.
 */

import { logger } from "./logger";

const SENSITIVE_KEYS = new Set([
  "password",
  "passwordHash",
  "token",
  "accessToken",
  "refreshToken",
  "access_token",
  "refresh_token",
  "secret",
  "authorization",
  "cookie",
  "code",
  "state",
  "apiKey",
  "api_key",
]);

function redact(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    const lower = k.toLowerCase();
    if (SENSITIVE_KEYS.has(lower) || lower.includes("token") || lower.includes("secret")) {
      out[k] = "[REDACTED]";
    } else if (v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date)) {
      out[k] = redact(v as Record<string, unknown>);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export type SecurityEventType =
  | "LOGIN_SUCCESS"
  | "LOGIN_FAILURE"
  | "LOGIN_DENIED_ALLOWLIST"
  | "LOGIN_DENIED_DISABLED"
  | "LOGOUT"
  | "UNAUTHORIZED_ACCESS"
  | "FORBIDDEN"
  | "PERMISSION_DENIED"
  | "APPROVAL_ACTION"
  | "PUBLISH_ATTEMPT"
  | "CONNECTION_CHANGED"
  | "ROLE_CHANGED"
  | "USER_DEACTIVATED"
  | "SESSION_EXPIRED";

export interface SecurityEvent {
  type: SecurityEventType;
  userId?: string;
  email?: string;
  resource?: string;
  action?: string;
  reason?: string;
  ip?: string;
  userAgent?: string;
  [key: string]: unknown;
}

export function logSecurityEvent(event: SecurityEvent, req?: Request): void {
  const ctx = redact(event as unknown as Record<string, unknown>);
  if (req) {
    const forwarded = req.headers.get("x-forwarded-for");
    ctx.ip = forwarded?.split(",")[0]?.trim() ?? undefined;
    ctx.userAgent = req.headers.get("user-agent") ?? undefined;
  }
  logger.info(`[SECURITY] ${event.type}`, ctx);
}
