import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth/constants";
import { validateSameOriginCsrf } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/rate-limiter";

function buildContentSecurityPolicy(): string {
  const isDev = process.env.NODE_ENV === "development";
  const scriptSrc = isDev
    ? "'self' 'unsafe-inline' 'unsafe-eval'"
    : "'self' 'unsafe-inline'";

  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https://*.supabase.co https://api.stripe.com",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://checkout.stripe.com",
  ].join("; ");
}

function applySecurityHeaders(response: NextResponse, request: NextRequest) {
  response.headers.set("Content-Security-Policy", buildContentSecurityPolicy());
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );

  const proto = request.headers.get("x-forwarded-proto");
  if (proto === "https" || request.nextUrl.protocol === "https:") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains"
    );
  }
  return response;
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") ?? "127.0.0.1";
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. CSRF Same-Origin Check on API mutations
  if (pathname.startsWith("/api/")) {
    const csrf = validateSameOriginCsrf({
      method: request.method,
      pathname,
      hostHeader: request.headers.get("host"),
      originHeader: request.headers.get("origin"),
      refererHeader: request.headers.get("referer"),
      appUrl: process.env.NEXT_PUBLIC_APP_URL,
    });
    if (!csrf.allowed) {
      return applySecurityHeaders(
        NextResponse.json(
          { error: csrf.reason ?? "Cross-origin mutation rejected." },
          { status: 403 }
        ),
        request
      );
    }

    // 2. Sliding-Window Rate Limiting on sensitive routes
    const ip = getClientIp(request);
    if (pathname === "/api/auth/login" || pathname === "/api/auth/register") {
      const rl = checkRateLimit(`auth:${ip}:${pathname}`, 25, 60_000);
      if (!rl.allowed) {
        const res = NextResponse.json(
          { error: "Too many authentication attempts. Please retry shortly." },
          { status: 429 }
        );
        res.headers.set("Retry-After", String(rl.retryAfterSec));
        res.headers.set("X-RateLimit-Limit", String(rl.limit));
        res.headers.set("X-RateLimit-Remaining", "0");
        return applySecurityHeaders(res, request);
      }
    } else if (
      pathname.startsWith("/api/uploads/") ||
      pathname === "/api/checkout"
    ) {
      const rl = checkRateLimit(`heavy:${ip}`, 40, 60_000);
      if (!rl.allowed) {
        const res = NextResponse.json(
          { error: "Rate limit exceeded. Please wait before retrying." },
          { status: 429 }
        );
        res.headers.set("Retry-After", String(rl.retryAfterSec));
        return applySecurityHeaders(res, request);
      }
    }
  }

  // 3. Edge Session Presence Guard for protected routes (full HMAC + DB check in handlers)
  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (pathname.startsWith("/api/admin") && !sessionCookie) {
    return applySecurityHeaders(
      NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
      request
    );
  }

  if (
    (pathname.startsWith("/dashboard") || pathname.startsWith("/admin")) &&
    !sessionCookie
  ) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return applySecurityHeaders(NextResponse.redirect(loginUrl), request);
  }

  const res = NextResponse.next();
  return applySecurityHeaders(res, request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
