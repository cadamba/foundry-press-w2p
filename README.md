# Foundry Press — Custom Web-to-Print Platform

A subscription-free, transactional **Web-to-Print Platform** unifying **six print divisions** under one production engine:

1. **Labels & Stickers**
2. **Race & Event Numbers**
3. **MTB Boards**
4. **Stamps**
5. **Trophies**
6. **Laser-Cut Work**

---

## Core Architecture & Features

- **Parameter-Driven Catalogue (§ 04):** Dynamic millimeter dimensions (`min/max width × height`), orientation flipping, material multipliers, finish addons, and automatic volume discounts — eliminating SKU bloat.
- **Instant Live Pricing & Checkout (§ 05):** Shared deterministic pricing engine (`src/lib/domain/pricing.ts`) calculating unit price, volume tier discounts (`1+`, `25+`, `50+`, `100+`, `250+`, `500+`), setup fees, and VAT-inclusive totals on both client and server. Supports **Stripe Checkout + Signed Webhook** when Stripe keys are configured, and a local test payment mode during offline/sandbox development.
- **Constrained Web-to-Print Designer (§ 06):** Interactive SVG/Canvas editor with live **Bleed**, **Trim**, and **Safe Print Area** guides. Every element (including rotated shapes/text) is clamped inside safe print bounds (`src/lib/domain/constraints.ts`). Supports text editing, font selection, logo uploads, and finished artwork uploads (`PDF`, `SVG`, `AI`, `PNG`) with XSS SVG sanitization & magic-byte validation.
- **Server-Side Print-File & CSV Variable-Data Engine (§ 07):** Generates real **300–600 DPI PNGs (`sharp`)** and **bleed/crop-marked print PDFs (`pdf-lib`)** plus per-row CSV batch files packaged into a `.zip` archive under `OrderID_ProductType_Date_Output`. Shared `fitTextToPlaceholder` engine applies shrink-to-fit and horizontal tracking across preview and print output.
- **Proof Versioning & Approval Gate (§ 08):** Versioned proofs (`v1`, `v2`, ...) with customer approval / change request actions and immutable audit logs. The backend locks production print-file generation and downloads (`HTTP 409`) until a proof is `APPROVED`.
- **Customer Dashboard & One-Click Reorder (§ 09, § 10):** Profile management, order history pipeline view, active proof approvals, saved designs library, one-click reorder, and downloadable PDF tax invoices. Customers never see internal production files or other users' records.
- **Admin Production Dashboard (§ 11):** Searchable job database, ready-for-production lock indicators, pipeline progression (`QUOTE -> ORDER -> ARTWORK -> PROOF -> PRODUCTION -> COMPLETED`), print-file generation & downloads, product pricing controls, user role management, analytics, email notification outbox, and **Xero-ready CSV/JSON invoice export**.

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router, TypeScript), React 19, Tailwind CSS v4, Lucide Icons
- **Backend & Print Processing:** Next.js Route Handlers (Node.js), `sharp`, `pdf-lib`, `papaparse`, `jszip`, `zod`, `stripe`
- **Database, Auth & Storage:** Supabase (`supabase/schema.sql` with Row-Level Security policies) + Local File-Backed Store fallback (`.local-data/`) when Supabase env vars are not set

---

## Local Development & Verification

```bash
npm install
npm run dev
```

Verify lint, types, Jest tests, production build, and Playwright E2E flows:

```bash
npm run lint
npm run typecheck
npm test          # Jest unit, UI component & security layer tests
npm run build
npm run test:e2e  # Playwright Chromium end-to-end browser tests
```

See [`SECURITY.md`](./SECURITY.md) for the full defense-in-depth security architecture (Edge CSP, CSRF, Rate Limiting, RBAC/RLS, Upload Sanitization, and Proof Approval Gate).

---

## Production Setup & Deployment (New Supabase + New Vercel — § 15)

1. **Create a new Supabase project** (separate from any personal projects).
2. Run [`supabase/schema.sql`](./supabase/schema.sql) and [`supabase/seed.sql`](./supabase/seed.sql) in the **Supabase SQL Editor**.
3. Create `.env.local` (or configure Vercel Environment Variables) using [`.env.example`](./.env.example):
   - `NEXT_PUBLIC_APP_URL` (your deployed Vercel URL)
   - `SESSION_SECRET` (generate a strong 32+ char random secret)
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - *(Stripe Test Mode)* `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`
   - *(Email Alerts)* `RESEND_API_KEY`, `EMAIL_FROM`
4. Bootstrap your initial Admin user in Supabase from CLI (never commit passwords):
   ```bash
   BOOTSTRAP_ADMIN_EMAIL=admin@yourdomain.com BOOTSTRAP_ADMIN_PASSWORD=StrongPassword123! node ./node_modules/tsx/dist/cli.mjs scripts/bootstrap-admin.ts
   ```
5. Deploy to a **new Vercel account**, configure the Stripe webhook endpoint (`https://your-domain.vercel.app/api/webhooks/stripe` listening to `checkout.session.completed`), and test end-to-end.
