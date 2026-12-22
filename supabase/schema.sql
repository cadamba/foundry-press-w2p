-- ==============================================================================
-- Foundry Press — Multi-Division Web-to-Print Database Schema
-- Target: Supabase PostgreSQL + Auth + Storage + Row-Level Security (RLS)
-- ==============================================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. Profiles & RBAC (Strictly separates 'customer' and 'admin')
-- ------------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null default '',
  company_name text not null default '',
  vat_number text not null default '',
  phone text not null default '',
  shipping_address text not null default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ------------------------------------------------------------------------------
-- 2. Divisions, Parameter-Driven Products & Real-Work Gallery
-- ------------------------------------------------------------------------------
create table if not exists public.divisions (
  slug text primary key,
  name text not null,
  tagline text not null,
  description text not null,
  badge text not null,
  sort_order integer not null default 0
);

create table if not exists public.products (
  id text primary key,
  division_slug text not null references public.divisions(slug) on delete cascade,
  slug text unique not null,
  name text not null,
  summary text not null,
  min_width_mm numeric not null,
  max_width_mm numeric not null,
  min_height_mm numeric not null,
  max_height_mm numeric not null,
  default_width_mm numeric not null,
  default_height_mm numeric not null,
  bleed_mm numeric not null default 3,
  safe_margin_mm numeric not null default 4,
  dpi integer not null default 300,
  allow_orientation_flip boolean not null default true,
  supports_csv_merge boolean not null default false,
  base_setup_fee numeric not null default 12,
  base_unit_cost numeric not null default 0.45,
  area_rate_per_cm2 numeric not null default 0.015,
  min_qty integer not null default 1,
  max_qty integer not null default 10000,
  lead_time_days integer not null default 3,
  xero_account_code text not null default '200',
  materials_json jsonb not null default '[]'::jsonb,
  finishes_json jsonb not null default '[]'::jsonb,
  volume_tiers_json jsonb not null default '[]'::jsonb,
  print_zones_json jsonb not null default '[]'::jsonb,
  default_template_json jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.gallery_items (
  id text primary key,
  division_slug text not null references public.divisions(slug) on delete cascade,
  title text not null,
  client_label text not null,
  specs_text text not null,
  dimensions_label text not null,
  material_label text not null,
  preview_theme jsonb not null default '{}'::jsonb
);

-- ------------------------------------------------------------------------------
-- 3. Saved Designs (Reusable Account Library for 1-Click Reorder)
-- ------------------------------------------------------------------------------
create table if not exists public.saved_designs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id text not null references public.products(id) on delete restrict,
  title text not null,
  config_json jsonb not null,
  design_json jsonb not null,
  csv_rows_json jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_saved_designs_user_id on public.saved_designs(user_id);

-- ------------------------------------------------------------------------------
-- 4. Orders & Production Pipeline
-- ------------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  user_id uuid not null references public.profiles(id) on delete restrict,
  product_id text not null references public.products(id) on delete restrict,
  saved_design_id uuid references public.saved_designs(id) on delete set null,
  pipeline_stage text not null default 'ORDER'
    check (pipeline_stage in ('QUOTE', 'ORDER', 'ARTWORK', 'PROOF', 'PRODUCTION', 'COMPLETED')),
  config_json jsonb not null,
  pricing_snapshot_json jsonb not null,
  payment_status text not null default 'PENDING'
    check (payment_status in ('PENDING', 'PAID', 'FAILED', 'REFUNDED')),
  payment_provider text not null default 'SIMULATED',
  stripe_session_id text,
  xero_export_json jsonb not null,
  output_folder_name text not null,
  reordered_from_order_id uuid references public.orders(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_user_id on public.orders(user_id);
create index if not exists idx_orders_stage on public.orders(pipeline_stage);
create index if not exists idx_orders_created_at on public.orders(created_at desc);

-- ------------------------------------------------------------------------------
-- 5. Proof Versions & Immutable Approval Logs (§ 08 Approval Gate)
-- ------------------------------------------------------------------------------
create table if not exists public.proof_versions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  version integer not null,
  status text not null default 'PENDING_REVIEW'
    check (status in ('PENDING_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'SUPERSEDED')),
  design_json jsonb not null,
  csv_rows_json jsonb,
  preview_storage_path text,
  customer_note text not null default '',
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  unique(order_id, version)
);

create index if not exists idx_proof_versions_order_id on public.proof_versions(order_id);

create table if not exists public.proof_approval_logs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  proof_version_id uuid not null references public.proof_versions(id) on delete cascade,
  version integer not null,
  action text not null check (action in ('SUBMITTED', 'APPROVED', 'CHANGES_REQUESTED', 'REVISION_UPLOADED')),
  actor_user_id uuid not null references public.profiles(id) on delete restrict,
  actor_email text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 6. Production Print Files (Admin-Only — Customers Never Access These)
-- ------------------------------------------------------------------------------
create table if not exists public.production_files (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  proof_version_id uuid not null references public.proof_versions(id) on delete restrict,
  folder_name text not null,
  file_name text not null,
  file_kind text not null check (file_kind in ('MASTER_PDF', 'MASTER_PNG', 'CSV_ROW_PDF', 'CSV_ROW_PNG', 'BUNDLE_ZIP')),
  storage_path text not null,
  mime_type text not null,
  byte_size integer not null default 0,
  dpi integer not null default 300,
  bleed_mm numeric not null default 3,
  row_index integer,
  created_at timestamptz not null default now()
);

create index if not exists idx_production_files_order_id on public.production_files(order_id);

-- ------------------------------------------------------------------------------
-- 7. Notifications Outbox (Order Updates, Proof Status, Completion Alerts)
-- ------------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete set null,
  recipient_email text not null,
  event_type text not null,
  subject text not null,
  body text not null,
  delivery_status text not null default 'LOGGED',
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 8. Row-Level Security (RLS) Policies
-- ------------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.divisions enable row level security;
alter table public.products enable row level security;
alter table public.gallery_items enable row level security;
alter table public.saved_designs enable row level security;
alter table public.orders enable row level security;
alter table public.proof_versions enable row level security;
alter table public.proof_approval_logs enable row level security;
alter table public.production_files enable row level security;
alter table public.notifications enable row level security;

-- Public catalogue read
create policy "Public can read divisions" on public.divisions for select using (true);
create policy "Admin manages divisions" on public.divisions for all using (public.is_admin());

create policy "Public can read active products" on public.products for select using (is_active = true or public.is_admin());
create policy "Admin manages products" on public.products for all using (public.is_admin());

create policy "Public can read gallery" on public.gallery_items for select using (true);
create policy "Admin manages gallery" on public.gallery_items for all using (public.is_admin());

-- Profiles: users read/update own profile; role escalation prevented
create policy "Users read own profile" on public.profiles for select using (auth.uid() = id or public.is_admin());
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));
create policy "Admin manages profiles" on public.profiles for all using (public.is_admin());

-- Saved designs: owner only
create policy "Customers CRUD own saved designs" on public.saved_designs for all
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

-- Orders: owner reads own orders; admin manages all
create policy "Customers read own orders" on public.orders for select
  using (auth.uid() = user_id or public.is_admin());
create policy "Customers insert own orders" on public.orders for insert
  with check (auth.uid() = user_id or public.is_admin());
create policy "Admin updates orders" on public.orders for update using (public.is_admin());

-- Proofs & Logs: customer can view proofs of own orders; admin manages all
create policy "Customers read own order proofs" on public.proof_versions for select
  using (
    public.is_admin() or exists (
      select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()
    )
  );
create policy "Admin manages proofs" on public.proof_versions for all using (public.is_admin());

create policy "Customers read own approval logs" on public.proof_approval_logs for select
  using (
    public.is_admin() or exists (
      select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()
    )
  );
create policy "Admin manages approval logs" on public.proof_approval_logs for all using (public.is_admin());

-- Production files & notifications: STRICTLY ADMIN ONLY
create policy "Admin only production files" on public.production_files for all using (public.is_admin());
create policy "Admin only notifications" on public.notifications for all using (public.is_admin());

-- Storage buckets (create via Supabase dashboard or SQL if storage schema is present)
insert into storage.buckets (id, name, public)
values
  ('customer-uploads', 'customer-uploads', false),
  ('proof-previews', 'proof-previews', false),
  ('production-outputs', 'production-outputs', false)
on conflict (id) do nothing;

-- ------------------------------------------------------------------------------
-- 9. Explicit Role Privileges (Required for Supabase API & New Secret Keys)
-- ------------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant select on public.divisions, public.products, public.gallery_items to anon, authenticated;
grant select, insert, update, delete on
  public.profiles,
  public.saved_designs,
  public.orders,
  public.proof_versions,
  public.proof_approval_logs,
  public.production_files,
  public.notifications
to authenticated;
grant execute on function public.is_admin() to anon, authenticated, service_role;
