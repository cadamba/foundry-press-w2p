import { signSessionToken, verifySessionToken } from "@/lib/auth/session";
import { LocalFileDataStore } from "@/lib/data/local-store";
import { hashPassword, verifyPassword } from "@/lib/domain/security";
import { validateSameOriginCsrf } from "@/lib/security/csrf";
import { checkRateLimit, resetRateLimiter } from "@/lib/security/rate-limiter";

describe("Defense-in-Depth Security Layers", () => {
  beforeEach(() => {
    resetRateLimiter();
  });

  test("Rate Limiter enforces sliding window quota and computes Retry-After", () => {
    const prevDisable = process.env.DISABLE_RATE_LIMIT;
    delete process.env.DISABLE_RATE_LIMIT;

    try {
      const t0 = 1_700_000_000_000;
      expect(checkRateLimit("ip:1.2.3.4", 3, 60_000, t0).allowed).toBe(true);
      expect(checkRateLimit("ip:1.2.3.4", 3, 60_000, t0 + 100).allowed).toBe(
        true
      );
      expect(checkRateLimit("ip:1.2.3.4", 3, 60_000, t0 + 200).allowed).toBe(
        true
      );

      const blocked = checkRateLimit("ip:1.2.3.4", 3, 60_000, t0 + 300);
      expect(blocked.allowed).toBe(false);
      expect(blocked.remaining).toBe(0);
      expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(59);

      // After window expires, requests are allowed again
      const afterWindow = checkRateLimit("ip:1.2.3.4", 3, 60_000, t0 + 61_000);
      expect(afterWindow.allowed).toBe(true);
    } finally {
      process.env.DISABLE_RATE_LIMIT = prevDisable;
    }
  });

  test("CSRF Origin Guard allows same-origin & Stripe webhook, blocks cross-origin mutations", () => {
    expect(
      validateSameOriginCsrf({
        method: "GET",
        pathname: "/api/orders",
        hostHeader: "foundrypress.io",
        originHeader: "https://evil.example",
        refererHeader: null,
      }).allowed
    ).toBe(true);

    expect(
      validateSameOriginCsrf({
        method: "POST",
        pathname: "/api/orders",
        hostHeader: "foundrypress.io",
        originHeader: "https://foundrypress.io",
        refererHeader: null,
      }).allowed
    ).toBe(true);

    expect(
      validateSameOriginCsrf({
        method: "POST",
        pathname: "/api/orders",
        hostHeader: "foundrypress.io",
        originHeader: "https://attacker.com",
        refererHeader: null,
      }).allowed
    ).toBe(false);

    expect(
      validateSameOriginCsrf({
        method: "POST",
        pathname: "/api/webhooks/stripe",
        hostHeader: "foundrypress.io",
        originHeader: "https://api.stripe.com",
        refererHeader: null,
      }).allowed
    ).toBe(true);
  });

  test("Session tokens reject tampering and malformed signatures", () => {
    const token = signSessionToken({
      userId: "user-123",
      email: "user@foundrypress.io",
      role: "customer",
    });
    const verified = verifySessionToken(token);
    expect(verified?.userId).toBe("user-123");
    expect(verified?.role).toBe("customer");

    const [payloadB64, sig] = token.split(".");
    const tamperedPayload = Buffer.from(
      JSON.stringify({
        userId: "user-123",
        email: "user@foundrypress.io",
        role: "admin",
        exp: Date.now() + 999_999,
      })
    ).toString("base64url");

    expect(verifySessionToken(`${tamperedPayload}.${sig}`)).toBeNull();
    expect(verifySessionToken(`${payloadB64}.invalid-sig`)).toBeNull();
    expect(verifySessionToken("garbage")).toBeNull();
  });

  test("scrypt password hashing uses per-user random salt and timing-safe verify", () => {
    const h1 = hashPassword("StrongPass#2026");
    const h2 = hashPassword("StrongPass#2026");
    expect(h1).not.toBe(h2);
    expect(verifyPassword("StrongPass#2026", h1)).toBe(true);
    expect(verifyPassword("WrongPass#2026", h1)).toBe(false);
  });

  test("Local storage blocks directory path traversal attempts", async () => {
    const store = new LocalFileDataStore();
    await expect(
      store.saveStorageObject(
        "customer-uploads",
        "../../outside-escape.txt",
        Buffer.from("bad"),
        "text/plain"
      )
    ).rejects.toThrow(/path traversal/i);
  });
});
