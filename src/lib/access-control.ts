/**
 * Team-only access control.
 * Restricts sign-in to allowed emails and/or domains.
 * When configured, only explicitly allowed users can access the system.
 */

import { getEnv } from "./env";

let cachedDomains: string[] | null = null;
let cachedEmails: Set<string> | null = null;

function parseAllowlist(): { domains: string[]; emails: Set<string> } {
  if (cachedDomains !== null && cachedEmails !== null) {
    return { domains: cachedDomains, emails: cachedEmails };
  }

  const env = getEnv();
  const allowedDomains =
    env.ALLOWED_EMAIL_DOMAINS?.split(",")
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean) ?? [];
  const allowedEmails =
    env.ALLOWED_EMAILS?.split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean) ?? [];

  cachedDomains = allowedDomains;
  cachedEmails = new Set(allowedEmails);
  return { domains: cachedDomains, emails: cachedEmails };
}

/**
 * Returns true if the email is allowed to sign in.
 * When no allowlist is configured (both ALLOWED_EMAIL_DOMAINS and ALLOWED_EMAILS empty),
 * all emails are allowed (for development / backward compatibility).
 */
export function isAllowedEmail(email: string | null | undefined): boolean {
  if (!email || typeof email !== "string") return false;

  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;

  const { domains, emails } = parseAllowlist();

  // No allowlist configured: allow all (dev / backward compat)
  if (domains.length === 0 && emails.size === 0) {
    return true;
  }

  // Explicit email match
  if (emails.has(normalized)) return true;

  // Domain match
  const domain = normalized.split("@")[1];
  if (domain && domains.includes(domain)) return true;

  return false;
}

export function isAllowlistConfigured(): boolean {
  const { domains, emails } = parseAllowlist();
  return domains.length > 0 || emails.size > 0;
}
