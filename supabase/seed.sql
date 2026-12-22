-- ==============================================================================
-- Foundry Press — Supabase Seed Notes
-- Divisions, Parameter-Driven Products, and Gallery Showcase Items are
-- automatically seeded by SupabaseDataStore on first boot if empty.
--
-- To create demo accounts in a fresh Supabase project:
-- 1. Register via /register on the live app, OR
-- 2. Call POST /api/auth/seed-demo in non-production, OR
-- 3. Create users in Supabase Auth -> Users, then insert matching rows into
--    public.profiles with role = 'customer' or role = 'admin'.
-- ==============================================================================

insert into public.divisions (slug, name, tagline, description, badge, sort_order)
values
  ('labels-stickers', 'Labels & Stickers', 'Weatherproof vinyl, foil seals & roll labels', 'Precision kiss-cut and die-cut adhesive labels engineered for packaging, equipment branding, and outdoor durability.', '300 DPI · 3mm Bleed', 1),
  ('race-event-numbers', 'Race & Event Numbers', 'Tear-proof Tyvek bibs with CSV variable numbering', 'High-contrast marathon, trail, and cycling bibs with automated per-row CSV athlete name & race number merging.', 'CSV Merge Ready', 2),
  ('mtb-boards', 'MTB Boards', 'Rigid handlebar number plates for gravity & enduro', 'Mud-proof rigid PVC & polypropylene fork/bar boards with reinforced zip-tie mounting slots and racer serialization.', 'CSV + Drill Holes', 3),
  ('stamps', 'Stamps', '600 DPI laser-etched rubber & self-inking mounts', 'Crisp workshop, packaging, and compliance stamps calibrated to exact millimeter impression areas with zero bleed distortion.', '600 DPI Vector', 4),
  ('trophies', 'Trophies', 'Optical acrylic & hardwood awards with winner merge', 'Podium plaques and engraved presentation awards supporting single-unit customization or batch CSV category serialization.', 'Engrave & UV', 5),
  ('laser-cut-work', 'Laser-Cut Work', 'Birch ply, cast acrylic & anodized industrial plates', 'Custom-profiled workshop tags, machinery compliance plates, stencils, and wooden finisher medals cut to exact CAD margins.', 'Zero-Kerf CAD', 6)
on conflict (slug) do nothing;
