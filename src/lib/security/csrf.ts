const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export interface CsrfCheckResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Validates Same-Origin on browser-originated state-mutating API requests.
 * Webhooks signed by third-party providers (e.g. Stripe) are excluded here and
 * verified via cryptographic HMAC signatures inside their route handlers.
 */
export function validateSameOriginCsrf(input: {
  method: string;
  pathname: string;
  hostHeader: string | null;
  originHeader: string | null;
  refererHeader: string | null;
  appUrl?: string;
}): CsrfCheckResult {
  if (!MUTATING_METHODS.has(input.method.toUpperCase())) {
    return { allowed: true };
  }

  if (input.pathname === "/api/webhooks/stripe") {
    return { allowed: true };
  }

  const allowedHosts = new Set<string>();
  if (input.hostHeader) {
    allowedHosts.add(input.hostHeader.toLowerCase());
  }
  if (input.appUrl) {
    try {
      allowedHosts.add(new URL(input.appUrl).host.toLowerCase());
    } catch {
      // Ignore invalid configured appUrl
    }
  }

  if (input.originHeader) {
    try {
      const originHost = new URL(input.originHeader).host.toLowerCase();
      if (!allowedHosts.has(originHost)) {
        return {
          allowed: false,
          reason: `CSRF Origin mismatch: ${originHost}`,
        };
      }
      return { allowed: true };
    } catch {
      return { allowed: false, reason: "Malformed Origin header." };
    }
  }

  if (input.refererHeader) {
    try {
      const refererHost = new URL(input.refererHeader).host.toLowerCase();
      if (!allowedHosts.has(refererHost)) {
        return {
          allowed: false,
          reason: `CSRF Referer mismatch: ${refererHost}`,
        };
      }
    } catch {
      return { allowed: false, reason: "Malformed Referer header." };
    }
  }

  return { allowed: true };
}
