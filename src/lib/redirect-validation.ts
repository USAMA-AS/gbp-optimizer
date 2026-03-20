/**
 * Safe redirect validation to prevent open redirect vulnerabilities.
 * Only allows relative paths or same-origin URLs.
 */

export function getSafeRedirectUrl(callbackUrl: string | null | undefined, basePath = "/"): string {
  if (!callbackUrl || typeof callbackUrl !== "string") {
    return basePath;
  }

  const trimmed = callbackUrl.trim();
  if (trimmed === "" || trimmed === "/") {
    return basePath;
  }

  // Only allow relative paths (must start with /)
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    // Reject protocol-relative URLs like //evil.com
    const pathOnly = trimmed.split("?")[0];
    if (!pathOnly.includes("//")) {
      return trimmed;
    }
  }

  return basePath;
}
