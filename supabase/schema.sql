-- ============================================================================
-- E-Invite Hub — Supabase PostgreSQL Schema, RLS Policies & Storage Setup
-- Safe & idempotent: preserves existing data when run on an existing project.
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Authorized Admin Users (Allowlist for Supabase Auth)
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique,
  email text not null unique,
  role text not null default 'admin' check (role in ('super_admin', 'admin', 'editor')),
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users au
    where (au.user_id is not null and au.user_id = auth.uid())
       or lower(au.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

drop policy if exists "Admins can view admin_users" on public.admin_users;
create policy "Admins can view admin_users"
  on public.admin_users for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Super admins manage admin_users" on public.admin_users;
create policy "Super admins manage admin_users"
  on public.admin_users for all
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where ((au.user_id = auth.uid()) or lower(au.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
        and au.role = 'super_admin'
    )
  )
  with check (
    exists (
      select 1 from public.admin_users au
      where ((au.user_id = auth.uid()) or lower(au.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
        and au.role = 'super_admin'
    )
  );

-- 2. Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  cover_image text not null default '',
  display_order integer not null default 0,
  is_active boolean not null default true,
  seo_title text not null default '',
  seo_description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.categories enable row level security;

drop policy if exists "Public can read active categories" on public.categories;
create policy "Public can read active categories"
  on public.categories for select
  using (is_active = true or public.is_admin());

drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories"
  on public.categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 3. Demo Templates
create table if not exists public.demo_templates (
  id uuid primary key default gen_random_uuid(),
  demo_code text not null unique,
  name text not null,
  slug text not null unique,
  category_id uuid references public.categories(id) on delete restrict,
  short_description text not null default '',
  description text not null default '',
  cover_image text not null default '',
  gallery_images jsonb not null default '[]'::jsonb,
  preview_url text not null default '',
  price numeric(12,2),
  original_price numeric(12,2),
  currency text not null default 'USD',
  show_price boolean not null default false,
  is_featured boolean not null default false,
  is_published boolean not null default false,
  display_order integer not null default 0,
  seo_title text not null default '',
  seo_description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_demo_templates_category on public.demo_templates(category_id);
create index if not exists idx_demo_templates_published on public.demo_templates(is_published, is_featured, display_order);

alter table public.demo_templates enable row level security;

drop policy if exists "Public can read published demos" on public.demo_templates;
create policy "Public can read published demos"
  on public.demo_templates for select
  using (is_published = true or public.is_admin());

drop policy if exists "Admins manage demos" on public.demo_templates;
create policy "Admins manage demos"
  on public.demo_templates for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Customer Invitations (Private customer contact stays hidden from public!)
create table if not exists public.customer_invitations (
  id uuid primary key default gen_random_uuid(),
  demo_id uuid references public.demo_templates(id) on delete set null,
  demo_code_snapshot text not null default '',
  customer_name text not null,
  customer_contact text not null default '',
  event_type text not null default 'Wedding',
  event_title text not null,
  couple_or_person_names text not null,
  slug text not null unique,
  event_details jsonb not null default '{}'::jsonb,
  venue_details jsonb not null default '{}'::jsonb,
  gallery_images jsonb not null default '[]'::jsonb,
  customization_data jsonb not null default '{}'::jsonb,
  published_url text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  expires_at timestamptz default (now() + interval '1 year'),
  seo_title text not null default '',
  seo_description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customer_invitations_slug on public.customer_invitations(slug);
create index if not exists idx_customer_invitations_status on public.customer_invitations(status);

alter table public.customer_invitations enable row level security;

drop policy if exists "Admins manage customer_invitations" on public.customer_invitations;
create policy "Admins manage customer_invitations"
  on public.customer_invitations for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Public-safe view (omits customer_name, customer_contact, and private admin fields)
create or replace view public.public_customer_invitations as
select
  id,
  demo_id,
  demo_code_snapshot,
  event_type,
  event_title,
  couple_or_person_names,
  slug,
  event_details,
  venue_details,
  gallery_images,
  customization_data,
  published_url,
  status,
  expires_at,
  seo_title,
  seo_description,
  created_at,
  updated_at
from public.customer_invitations
where status = 'published';

grant select on public.public_customer_invitations to anon, authenticated;

-- 5. Guest RSVP Responses (optional per invitation)
create table if not exists public.rsvp_responses (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.customer_invitations(id) on delete cascade,
  guest_name text not null,
  attendance text not null check (attendance in ('attending', 'not_attending', 'maybe')),
  guest_count integer not null default 1,
  message text not null default '',
  created_at timestamptz not null default now()
);

alter table public.rsvp_responses enable row level security;

drop policy if exists "Public can submit RSVP for published invitations" on public.rsvp_responses;
create policy "Public can submit RSVP for published invitations"
  on public.rsvp_responses for insert
  to anon, authenticated
  with check (
    exists (
      select 1 from public.customer_invitations ci
      where ci.id = invitation_id and ci.status = 'published'
    )
  );

drop policy if exists "Admins manage RSVPs" on public.rsvp_responses;
create policy "Admins manage RSVPs"
  on public.rsvp_responses for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 6. Enquiries & Orders (Strictly Admin Only)
create table if not exists public.enquiries_orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  whatsapp_number text not null,
  email text not null default '',
  demo_id uuid references public.demo_templates(id) on delete set null,
  event_type text not null default '',
  event_date text not null default '',
  quoted_price numeric(12,2),
  payment_status text not null default 'Unpaid',
  order_status text not null default 'New Enquiry',
  notes text not null default '',
  invitation_id uuid references public.customer_invitations(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.enquiries_orders enable row level security;

drop policy if exists "Admins manage enquiries_orders" on public.enquiries_orders;
create policy "Admins manage enquiries_orders"
  on public.enquiries_orders for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 7. Testimonials
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  event_label text not null default '',
  quote text not null,
  is_published boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.testimonials enable row level security;

drop policy if exists "Public reads published testimonials" on public.testimonials;
create policy "Public reads published testimonials"
  on public.testimonials for select
  using (is_published = true or public.is_admin());

drop policy if exists "Admins manage testimonials" on public.testimonials;
create policy "Admins manage testimonials"
  on public.testimonials for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 8. FAQs
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  display_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.faqs enable row level security;

drop policy if exists "Public reads published faqs" on public.faqs;
create policy "Public reads published faqs"
  on public.faqs for select
  using (is_published = true or public.is_admin());

drop policy if exists "Admins manage faqs" on public.faqs;
create policy "Admins manage faqs"
  on public.faqs for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 9. Website Settings
create table if not exists public.website_settings (
  id text primary key default 'default',
  business_name text not null default 'E-Invite Hub',
  logo_url text not null default '',
  whatsapp_number text not null default '',
  business_email text not null default '',
  instagram_url text not null default '',
  facebook_url text not null default '',
  youtube_url text not null default '',
  pinterest_url text not null default '',
  custom_social_links jsonb not null default '[]'::jsonb,
  homepage_content jsonb not null default '{}'::jsonb,
  footer_content jsonb not null default '{}'::jsonb,
  seo_defaults jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.website_settings enable row level security;

drop policy if exists "Public reads website_settings" on public.website_settings;
create policy "Public reads website_settings"
  on public.website_settings for select
  using (true);

drop policy if exists "Admins manage website_settings" on public.website_settings;
create policy "Admins manage website_settings"
  on public.website_settings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 10. Updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['categories','demo_templates','customer_invitations','enquiries_orders','testimonials','faqs','website_settings'] loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I;', t, t);
    execute format('create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at();', t, t);
  end loop;
end $$;

-- 11. Initial Category Seeds (ONLY categories; zero fake demos or prices)
insert into public.categories (name, slug, description, display_order, is_active, seo_title, seo_description)
values
  ('Wedding Invitations', 'wedding-invitations', 'Timeless digital wedding suites featuring multi-event schedules, venue directions, galleries, and guest RSVPs.', 1, true, 'Wedding Digital Invitations | E-Invite Hub', 'Explore bespoke digital wedding invitations personalized for your celebration.'),
  ('Muslim / Nikah Invitations', 'muslim-nikah-invitations', 'Graceful Nikah, Walima, and Mehndi digital invitations crafted with traditional elegance and modern polish.', 2, true, 'Muslim & Nikah Digital Invitations | E-Invite Hub', 'Browse refined Muslim and Nikah digital invitation designs.'),
  ('Engagement Invitations', 'engagement-invitations', 'Celebrate your ring ceremony and engagement milestone with an interactive link guests can open anywhere.', 3, true, 'Engagement Digital Invitations | E-Invite Hub', 'Personalized digital engagement invitations for your milestone celebration.'),
  ('Birthday Invitations', 'birthday-invitations', 'Curated birthday invitation experiences for milestone years, intimate dinners, and grand celebrations.', 4, true, 'Birthday Digital Invitations | E-Invite Hub', 'Discover stylish digital birthday invitations customized by our studio.'),
  ('Anniversary Invitations', 'anniversary-invitations', 'Honour years together with bespoke anniversary invitation pages featuring photo memories and event timelines.', 5, true, 'Anniversary Digital Invitations | E-Invite Hub', 'Bespoke digital anniversary invitations personalized for your celebration.'),
  ('Baby Shower Invitations', 'baby-shower-invitations', 'Warm, joyful digital baby shower invitations with effortless RSVP and venue details.', 6, true, 'Baby Shower Digital Invitations | E-Invite Hub', 'Explore charming digital baby shower invitations crafted with care.'),
  ('Housewarming Invitations', 'housewarming-invitations', 'Welcome friends and family to your new home with a clean, interactive Griha Pravesh or housewarming invite.', 7, true, 'Housewarming Digital Invitations | E-Invite Hub', 'Personalized housewarming and Griha Pravesh digital invitations.'),
  ('Save the Date', 'save-the-date', 'Announce your upcoming celebration early with an interactive countdown and calendar-ready Save the Date.', 8, true, 'Digital Save the Date Cards | E-Invite Hub', 'Share your upcoming celebration date through one elegant digital link.'),
  ('Other Celebrations', 'other-celebrations', 'Naming ceremonies, graduations, family gatherings, and custom celebratory occasions.', 9, true, 'Special Celebration Digital Invitations | E-Invite Hub', 'Custom digital invitations for every meaningful gathering.')
on conflict (slug) do nothing;

-- Initial Wedding Demo Template
insert into public.demo_templates (
  demo_code, name, slug, category_id, short_description, description,
  cover_image, gallery_images, preview_url, show_price, is_featured, is_published, display_order,
  seo_title, seo_description
)
select
  'WED001',
  'Royal Ivory Heritage',
  'royal-ivory-heritage-wed001',
  c.id,
  'An heirloom-inspired digital wedding suite with animated seal opening, multi-ceremony schedule, venue maps, and guest RSVP.',
  'Royal Ivory Heritage pairs warm parchment tones and refined serif typography with an interactive envelope reveal, full wedding itinerary, Google Maps directions, photo gallery, and guest RSVP. Personalized by our studio and hosted on your dedicated shareable link for 1 full year.',
  '/src/assets/images/hero_einvite_showcase_1796870454622.webp',
  '["/src/assets/images/experience_mobile_invite_1796870456653.webp"]'::jsonb,
  '/live-demo/royal-ivory-heritage-wed001',
  false,
  true,
  true,
  1,
  'Royal Ivory Heritage (WED001) — Wedding Invitation Demo | E-Invite Hub',
  'Experience the Royal Ivory Heritage interactive wedding invitation demo, personalized by E-Invite Hub and hosted for 1 year.'
from public.categories c
where c.slug = 'wedding-invitations'
on conflict (demo_code) do nothing;

-- Default website settings row
insert into public.website_settings (id, business_name, homepage_content, footer_content, seo_defaults)
values (
  'default',
  'E-Invite Hub',
  '{
    "hero_headline": "Beautiful Invitations. Unforgettable Experiences.",
    "hero_description": "Discover beautifully designed digital invitations for your special moments. Choose your favourite design, personalize every detail with our team and share your celebration through one beautiful link.",
    "hero_primary_cta": "Explore Invitations",
    "hero_secondary_cta": "Chat With Us",
    "hero_image": "/src/assets/images/hero_einvite_showcase_1796870454622.webp",
    "experience_headline": "Designed for Guests to Experience, Not Just Read",
    "experience_description": "Every E-Invite Hub invitation brings together refined typography, smooth motion, interactive ceremony timelines, Google Maps directions, and curated photo galleries in one seamless mobile-first link.",
    "experience_image": "/src/assets/images/experience_mobile_invite_1796870456653.webp",
    "social_headline": "Follow Our Creative Journey",
    "social_description": "Discover beautiful invitation inspiration, new designs and celebration ideas from E-Invite Hub."
  }'::jsonb,
  '{
    "tagline": "Bespoke digital invitations personalized by our design team and shared through one unforgettable link.",
    "copyright": "E-Invite Hub. All rights reserved."
  }'::jsonb,
  '{
    "site_title": "E-Invite Hub — Beautiful Invitations. Unforgettable Experiences.",
    "site_description": "Discover beautifully designed digital invitations for your special moments. Choose your favourite design, personalize every detail with our team and share your celebration through one beautiful link.",
    "canonical_domain": "https://einvitehub.com",
    "og_image": "/src/assets/images/hero_einvite_showcase_1796870454622.webp"
  }'::jsonb
)
on conflict (id) do nothing;

-- Initial FAQs (idempotent: only inserts each default question if missing)
insert into public.faqs (question, answer, display_order, is_published)
select q, a, ord, true
from (
  values
    (
      'How does the personalization process work at E-Invite Hub?',
      'Browse our curated demo invitations and experience them live. Once you find a design you love, click "Personalize This Design" to connect with our team on WhatsApp. After confirming pricing and details, simply send us your names, photographs, dates, ceremony schedule, and venue links—we handle every customization for you.',
      1
    ),
    (
      'Do I need to design or edit the invitation myself?',
      'No. E-Invite Hub is a full-service personalization studio rather than a DIY template tool. Our designers craft and polish your personalized invitation so typography, photographs, animations, and mobile layout look effortless before delivery.',
      2
    ),
    (
      'How will I receive and share my finalized invitation?',
      'Once your invitation is finalized and approved, we publish it under a dedicated, shareable URL (for example, einvitehub.com/invite/couple-names/design-id) that you can forward directly via WhatsApp, SMS, email, or social media.',
      3
    ),
    (
      'Will my guests need to install an app or sign in to view the invite?',
      'Never. Every invitation opens smoothly in any mobile or desktop browser with fast loading, clear typography, Google Maps venue directions, and optional interactive RSVP.',
      4
    ),
    (
      'Can details like timings or venues be updated after publishing?',
      'Yes. Simply message our team on WhatsApp with any schedule, venue, or detail updates, and we update your live invitation link without changing the URL you already shared with guests.',
      5
    ),
    (
      'How long is my personalized invitation hosted and available?',
      'Every personalized invitation link is hosted by E-Invite Hub and remains live and accessible for 1 full year from publication, after which the link expires. If you wish to keep your invitation online beyond 1 year, simply message our team on WhatsApp to extend hosting.',
      6
    )
) as seed(q, a, ord)
where not exists (
  select 1 from public.faqs existing where existing.question = seed.q
);

-- ============================================================================
-- 12. Supabase Storage Bucket & Policies
-- Notes:
--   • The SQL below automatically creates the public `einvite-media` bucket.
--   • If your Supabase SQL editor restricts writes to `storage.buckets`, create
--     a public bucket named `einvite-media` manually in Dashboard -> Storage,
--     then re-run the policy statements below.
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('einvite-media', 'einvite-media', true)
on conflict (id) do nothing;

drop policy if exists "Public can view einvite-media" on storage.objects;
create policy "Public can view einvite-media"
  on storage.objects for select
  using (bucket_id = 'einvite-media');

drop policy if exists "Admins can upload einvite-media" on storage.objects;
create policy "Admins can upload einvite-media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'einvite-media' and public.is_admin());

drop policy if exists "Admins can update einvite-media" on storage.objects;
create policy "Admins can update einvite-media"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'einvite-media' and public.is_admin());

drop policy if exists "Admins can delete einvite-media" on storage.objects;
create policy "Admins can delete einvite-media"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'einvite-media' and public.is_admin());

-- ============================================================================
-- 13. First Administrator Setup Note
-- After running this file:
--   1. Create your admin account in Supabase Dashboard -> Authentication -> Users
--      (disable public signups in Authentication -> Providers -> Email).
--   2. Grant admin access by running:
--      insert into public.admin_users (email, role)
--      values ('your-admin@einvitehub.com', 'super_admin')
--      on conflict (email) do nothing;
-- ============================================================================
