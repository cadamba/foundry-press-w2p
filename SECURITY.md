# Foundry Press — Defense-in-Depth Security Architecture & Implementation Plan

This document defines all security layers enforced across the **Foundry Press** Web-to-Print platform, mapping threat vectors to concrete technical controls across Edge/Network, Auth, Authorization, Data/File Processing, Business Logic, and Secrets/Ops.

---

## Security Layers Overview

| Layer | Threat Vectors Mitigated | Implemented Controls | Source Files |
| :--- | :--- | :--- | :--- |
| **1. Edge & Transport** | Clickjacking, MIME sniffing, XSS injection, CSRF, brute-force / DoS floods | `src/middleware.ts` (CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Permissions-Policy`), Same-Origin CSRF check on mutations, sliding-window IP rate limiter (`429 Retry-After`) | `src/middleware.ts`, `src/lib/security/rate-limiter.ts`, `src/lib/security/csrf.ts`, `next.config.ts` |
| **2. Authentication & Sessions** | Weak passwords, credential stuffing, session forgery, XSS cookie theft, account enumeration | `scrypt` salted hashes + `timingSafeEqual`, HMAC-SHA256 signed `HttpOnly`/`SameSite=Lax` cookies, strong password policy (`8+` chars, upper/lower/digit), generic login failure messages | `src/lib/auth/session.ts`, `src/lib/domain/security.ts`, `src/app/api/auth/*` |
| **3. Authorization (RBAC & RLS)** | Privilege escalation, IDOR (reading other users' orders/invoices), customer access to internal print files | Edge + API `requireUser()` / `requireAdmin()` guards, ownership checks per resource, Admin self-demotion guard, Supabase PostgreSQL Row-Level Security (`is_admin()`), private Storage buckets | `src/lib/auth/server-auth.ts`, `src/app/api/admin/*`, `supabase/schema.sql` |
| **4. Input, File & CSV Validation** | Stored XSS via SVG, spoofed file uploads, EXIF exploits, path traversal, CSV formula injection | Zod schemas on all routes, binary magic-byte validation (`PNG`, `JPEG`, `PDF`, `AI`, `SVG`), `sharp` raster sanitization, SVG `<script>`/`on*`/`foreignObject` stripping, `resolveSafeLocalPath()`, `neutralizeCsvCell()` | `src/lib/domain/security.ts`, `src/app/api/uploads/*`, `src/lib/data/local-store.ts` |
| **5. Business & Payment Integrity** | Client price tampering, bypassing proof sign-off, fake payment callbacks | Server-recalculated unit pricing/discounts/VAT, Stripe HMAC webhook verification + server session retrieval, **Proof Approval Gate (`409 Conflict`)** before pipeline advance or print-file generation | `src/lib/domain/pricing.ts`, `src/app/api/checkout/route.ts`, `src/app/api/webhooks/stripe/route.ts`, `src/lib/print/print-engine.ts` |
| **6. Auditability & Secrets** | Untraceable approvals, leaked credentials/stack traces | Immutable `proof_approval_logs` & `notifications` audit log, sanitized API error responses, `.env.local` & `.local-data/` excluded via `.gitignore`, zero hardcoded secrets | `supabase/schema.sql`, `src/lib/services/order-service.ts`, `.gitignore` |

---

## Detailed Layer Specifications

### Layer 1: Edge Middleware, CSP, CSRF & Rate Limiting
1. **Security Headers (`src/middleware.ts` & `next.config.ts`):**
   - `Content-Security-Policy`: Restricts `default-src 'self'`, allows controlled fonts/styles/inline image data URIs for live SVG proof previews, sets `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`.
   - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
   - `Strict-Transport-Security` applied automatically on HTTPS requests.
2. **CSRF Origin Protection (`src/lib/security/csrf.ts`):**
   - Enforced on state-changing API requests (`POST`, `PUT`, `PATCH`, `DELETE`) except signed third-party webhooks (`/api/webhooks/stripe`).
   - Validates that `Origin` (or fallback `Referer`) matches the request `Host` / `NEXT_PUBLIC_APP_URL` when present.
3. **Rate Limiting (`src/lib/security/rate-limiter.ts`):**
   - In-memory sliding-window limiter (with clean interface for Redis/Upstash swap in multi-region clusters):
     - Auth endpoints (`/api/auth/login`, `/api/auth/register`): strict threshold (`20 req / 60s` per IP, bypassable in automated test mode via env flag `DISABLE_RATE_LIMIT=true` only during controlled test runs).
     - Upload & Checkout endpoints (`/api/uploads/*`, `/api/checkout`): `30 req / 60s` per IP.
   - Emits `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `Retry-After` on `429`.

### Layer 2 & 3: Auth, Session & RBAC / RLS
- **Edge Route Guard (`src/middleware.ts`):**
  - Verifies session cookie presence/format on `/dashboard`, `/admin`, and `/api/admin/*` at the edge before page render.
- **Server Authority (`src/lib/auth/server-auth.ts`):**
  - Re-validates HMAC signature, expiration, and fresh user role from Postgres (`profiles.role`) on every sensitive server route so demoted/revoked admins lose access immediately.
- **Supabase RLS (`supabase/schema.sql`):**
  - `production_files` and `notifications` grant zero customer access (`is_admin()` only).
  - `profiles` update policy blocks `role` self-escalation at the SQL layer.

### Layer 4 & 5: Uploads, Print Pipeline & Payment Integrity
- **SVG / Raster Hardening:** Uploaded SVGs strip `<script>`, `<foreignObject>`, `<iframe>`, `<object>`, `<embed>`, inline `on*` handlers, and `javascript:` URIs, then rasterize cleanly through `sharp`.
- **Approval Gate:** Both `/api/admin/orders/[id]/production-files`, `/api/admin/orders/[id]/pipeline`, and `generateOrderProductionOutputs()` independently reject unapproved proofs with `409 Conflict`.
