# Foundry Press — Architecture & Implementation Plan

> **Goal:** Build a subscription-free, transactional, boutique-industrial **Web-to-Print Platform** unifying **6 print divisions** under one backend, with parameter-driven pricing, a constrained in-browser artwork designer, server-side print-file & CSV variable-data generation, versioned proof approvals, customer self-service/reorder, and an internal production pipeline dashboard.

---

## 1. Key Architectural Decisions & Ambiguity Resolutions

Per Section FIN of the PRD (*"Where it is silent, make a reasonable decision, document it, and be ready to defend it"*):

| Area | PRD Requirement | Chosen Decision & Rationale |
| :--- | :--- | :--- |
| **Core Stack (§ 13)** | Next.js, React, Tailwind, Node.js, Supabase, Cloud Storage, Payment Gateway, Xero-ready | **Next.js 15/16 App Router (TypeScript)** + **Tailwind CSS** + **Node.js Route Handlers** + **Supabase (Postgres, Auth, Storage)**. |
| **Zero-Friction Local & Cloud Portability (§ 13, § 15)** | Must connect to a new Supabase project & deploy to a new Vercel account without hardcoded personal credentials | Clean **`DataStore` + `FileStorage` repository layer**: connects to **Supabase** when `NEXT_PUBLIC_SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` are set, and automatically falls back to a **local file-backed store (`.local-data/`)** for instant zero-config local evaluation & automated testing. |
| **6 Print Divisions (§ 01, § 04)** | Labels & Stickers, Race & Event Numbers, MTB Boards, Stamps, Trophies, Laser-Cut Work | One **parameter-driven `products` schema** (min/max width & height in mm, bleed, safe margin, DPI, materials, finishes, print zones, placeholder fitting rules) — zero SKU duplication per size. |
| **Pricing & Tax (§ 05)** | Live per-unit pricing, volume discounts (e.g., 100+ floor), VAT-inclusive totals, transactional checkout | Shared deterministic **`pricing.ts`** engine used by both client calculator (live UX) and server order API (authoritative calculation). Volume tiers: `1+ (0%)`, `25+ (8%)`, `50+ (15%)`, `100+ (24%)`, `250+ (32%)`, `500+ (40%)`. Configurable VAT (default 20%). |
| **Payment & Xero (§ 05, § 14)** | Stripe or equivalent PCI-compliant gateway; Xero-ready export | Full **Stripe Checkout + Webhook** integration when `STRIPE_SECRET_KEY` is configured, plus an explicit **PCI-Safe Test Checkout Mode** for evaluators when keys are omitted. Every order writes Xero-ready invoice fields (`account_code`, `tax_type`, `subtotal_ex_vat`, `vat_amount`, `total_inc_vat`) and supports CSV export + future Xero API adapter. |
| **In-Browser Designer (§ 06)** | Template-driven editing locked to printable zones; upload path (PDF, SVG, AI, PNG) | Interactive mm-accurate **SVG/Canvas Designer** showing Bleed, Trim, and Safe Print Zones. Drag/resize/rotate math clamps all elements strictly inside safe print bounds. Uploaded SVGs are sanitized against XSS; files validated by MIME & magic bytes. |
| **Print-File & CSV Engine (§ 07)** | Server-side high-res PDF & PNG with bleed/DPI, CSV variable-data merge, per-placeholder fitting, `OrderID_ProductType_Date_Output` structure | Pure Node.js server pipeline using **`sharp`** (300/600 DPI raster PNG from composited SVG), **`pdf-lib`** (exact-millimeter vector/high-res print PDFs with crop/bleed marks), **`papaparse`** (CSV merge), and **`jszip`** (per-order ZIP archive). Shared **`fitting.ts`** engine enforces shrink-to-fit, horizontal tracking, and min/max font size identically on browser preview and server print output. |
| **Proof Versioning & Approval Gate (§ 08)** | Revisions `v1, v2...`, approval logs, change requests, print-ready unlock gate | Immutable `proof_versions` & `proof_approval_logs` tables. Server refuses production file generation/download until the latest proof is `APPROVED`. |
| **Security & RBAC (§ 03, § 10, § 13)** | Public visitor, Registered customer, Administrator strictly separated | Server-enforced RBAC + Supabase Row-Level Security (RLS). Customers can never read production print files or other users' orders/invoices. Admin endpoints verify `role === 'admin'` server-side. |

---

## 2. System Architecture & Data Model

### Core Entities (`supabase/schema.sql`)
1. `profiles` — `id`, `email`, `full_name`, `company_name`, `vat_number`, `role` (`customer` | `admin`), `created_at`
2. `divisions` — The 6 print divisions (`slug`, `name`, `tagline`, `sort_order`, `accent_meta`)
3. `products` — Parameter-driven product definitions (`division_slug`, `slug`, `name`, `min_width_mm`, `max_width_mm`, `min_height_mm`, `max_height_mm`, `default_width_mm`, `default_height_mm`, `bleed_mm`, `safe_margin_mm`, `dpi`, `base_setup_fee`, `base_unit_cost`, `area_rate_per_cm2`, `supports_csv_merge`, `materials_json`, `finishes_json`, `print_zones_json`, `default_template_json`)
4. `gallery_items` — Real print work showcase organized by division
5. `saved_designs` — Reusable customer artwork & config snapshots (`user_id`, `product_id`, `title`, `config_json`, `design_json`, `preview_url`)
6. `orders` — Full transactional record (`order_number`, `user_id`, `product_id`, `pipeline_stage`: `QUOTE` | `ORDER` | `ARTWORK` | `PROOF` | `PRODUCTION` | `COMPLETED`, `config_json`, `pricing_snapshot_json`, `payment_status`, `stripe_session_id`, `xero_export_json`, `output_folder_name`)
7. `proof_versions` — `order_id`, `version` (`1, 2, ...`), `status` (`PENDING_REVIEW` | `CHANGES_REQUESTED` | `APPROVED` | `SUPERSEDED`), `design_json`, `csv_data_json`, `preview_path`, `customer_feedback`, `created_at`
8. `proof_approval_logs` — Immutable audit log (`order_id`, `proof_version_id`, `action`, `actor_user_id`, `actor_email`, `note`, `created_at`)
9. `production_files` — Generated print assets (`order_id`, `proof_version_id`, `folder_name`, `file_name`, `file_type`: `PDF` | `PNG` | `CSV_ROW_PDF` | `CSV_ROW_PNG` | `BUNDLE_ZIP`, `storage_path`, `dpi`, `bleed_mm`, `row_index`, `created_at`)
10. `notifications` — Email / audit log for order updates, proof status, and completion alerts (`recipient_email`, `event_type`, `subject`, `body`, `status`, `created_at`)

---

## 3. UI/UX Aesthetic ("Boutique Industrial" — § 12)

- **Palette:** Warm Workshop Bone (`#F5F2EB`), Crisp Card Paper (`#FFFFFF`), Anodized Charcoal (`#121417`), Muted Slate (`#5A606A`), Hairline Rule (`#DFDAD0`), Industrial Forest Accent (`#176B4E`), Signal Copper CTA (`#D65127`).
- **Typography:** `Space Grotesk` (geometric headings), `Plus Jakarta Sans` (dense specs & UI body), `IBM Plex Mono` (dimensions in mm, DPI, order IDs, prices, SKUs).
- **Primary Surfaces:**
  - `/` — Storefront Hero, **6-Division Equal-Weight Product Hub**, Interactive **Live Instant-Price Calculator**, **Gallery of Real Work** (filterable by division), How It Works (Design -> Proof -> Print).
  - `/divisions/[slug]` & `/configure/[productSlug]` — Product configurator + embedded/linked **Web-to-Print Designer** + live proof preview + CSV merge upload + Checkout.
  - `/login` & `/register` — Auth flows + demo credentials helper banner for quick evaluation.
  - `/dashboard` — **Customer Dashboard** (Profile, Order History, Active Proofs with Approve/Request Changes, Saved Designs, One-Click Reorder, Downloadable PDF Invoices).
  - `/admin` — **Production Dashboard** (Pipeline board/table `QUOTE -> ORDER -> ARTWORK -> PROOF -> PRODUCTION -> COMPLETED`, Search/Filters, Approval-Gate lock indicators, One-click Production File Generation & ZIP/PDF/PNG Download, Product/Template management, Users view, Revenue/Throughput Analytics & Xero CSV Export, Completed Archive).

---

## 4. Implementation Roadmap

1. **Step 1 — Environment & Planning:** Inspect workspace tools; establish `PLAN.md`. *(Done)*
2. **Step 2 — Project Scaffold & Schema:** Initialize Next.js (TypeScript, Tailwind CSS), install core libraries (`@supabase/supabase-js`, `@supabase/ssr`, `pdf-lib`, `sharp`, `papaparse`, `jszip`, `lucide-react`, `stripe`), write `supabase/schema.sql`, `.env.example`, and seed catalog data for all 6 divisions.
3. **Step 3 — Domain Engines & Persistence Layer:**
   - `pricing.ts` (parameter-driven unit price, volume tiers, VAT)
   - `fitting.ts` (shrink-to-fit, horizontal tracking, min/max font size)
   - `constraints.ts` (print-zone clamping & validation)
   - `security.ts` (SVG sanitizer, magic-byte validation, CSV injection protection, HMAC cookie auth & password hashing)
   - `DataStore` + `FileStorage` (Supabase adapter + seamless local dev adapter)
4. **Step 4 — Server-Side Print-File, CSV Merge & Invoice Engine:**
   - `print-engine.ts` (`svg-renderer.ts` -> `sharp` 300/600 DPI PNG + `pdf-lib` bleed/crop-marked print PDF + per-row CSV batch output under `OrderID_ProductType_Date_Output` + ZIP bundler)
   - `invoice-engine.ts` (downloadable PDF customer invoice/receipt)
   - `email-notifier.ts` (SMTP/Resend ready + persisted notification outbox log)
5. **Step 5 — Backend APIs (RBAC-Protected):**
   - `/api/auth/*` (register, login, logout, me)
   - `/api/catalog` & `/api/pricing`
   - `/api/designs` (save, list, delete)
   - `/api/uploads` (SVG/PNG/PDF/AI validated upload + CSV preview parser)
   - `/api/orders` & `/api/orders/[id]/reorder`
   - `/api/checkout` & `/api/webhooks/stripe`
   - `/api/orders/[id]/proofs` (submit revision, approve proof, request changes with audit log)
   - `/api/admin/orders`, `/api/admin/orders/[id]/pipeline`, `/api/admin/orders/[id]/production-files`, `/api/admin/products`, `/api/admin/analytics`, `/api/admin/xero-export`
6. **Step 6 — Frontend Surfaces (Mobile-First Boutique Industrial UI):**
   - Storefront, 6-Division Hub, Live Calculator, Work Gallery
   - Interactive Web-to-Print Designer with live proof preview & CSV variable-data preview
   - Customer Dashboard (orders, proofs, saved designs, 1-click reorder, PDF invoices)
   - Admin Production Dashboard (pipeline, gated downloads, analytics, Xero export, catalog/template manager, archive)
7. **Step 7 — End-to-End Verification, Tests & Documentation:**
   - Automated unit/integration test suite (pricing, fitting, constraints, SVG sanitizer, approval gate, print-file PDF/PNG & CSV merge output verification)
   - Full `next build` production build check & live HTTP API smoke verification
   - Complete `README.md` with setup, schema docs, deployment checklist (new Vercel + new Supabase), and test credentials.
