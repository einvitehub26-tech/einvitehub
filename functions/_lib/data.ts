import type { SupabaseClient } from '@supabase/supabase-js';
import {
  base64ToUint8Array,
  isUuid,
  nowIso,
  randomHex,
  sanitizeFileStem,
  sanitizeStorageKey,
  slugify,
} from './http';
import { getAnonSupabase, getServiceSupabase } from './supabase';
import type {
  AdminStatsRecord,
  CategoryRecord,
  CustomerInvitationRecord,
  DemoTemplateRecord,
  EnquiryOrderRecord,
  Env,
  FAQRecord,
  MediaAssetRecord,
  RSVPResponseRecord,
  TestimonialRecord,
  WebsiteSettingsRecord,
} from './types';

const DEFAULT_SETTINGS_FALLBACK: WebsiteSettingsRecord = {
  id: 'default',
  business_name: 'E-Invite Hub',
  logo_url: '',
  whatsapp_number: '',
  business_email: '',
  instagram_url: '',
  facebook_url: '',
  youtube_url: '',
  pinterest_url: '',
  custom_social_links: [],
  homepage_content: {
    hero_headline: 'Beautiful Invitations. Unforgettable Experiences.',
    hero_description:
      'Discover beautifully designed digital invitations for your special moments. Choose your favourite design, personalize every detail with our team and share your celebration through one beautiful link.',
    hero_primary_cta: 'Explore Invitations',
    hero_secondary_cta: 'Chat With Us',
    hero_image: '/src/assets/images/hero_einvite_showcase_1796870454622.webp',
    experience_headline: 'Designed for Guests to Experience, Not Just Read',
    experience_description:
      'Every E-Invite Hub invitation brings together refined typography, smooth motion, interactive ceremony timelines, Google Maps directions, and curated photo galleries in one seamless mobile-first link.',
    experience_image: '/src/assets/images/experience_mobile_invite_1796870456653.webp',
    social_headline: 'Follow Our Creative Journey',
    social_description:
      'Discover beautiful invitation inspiration, new designs and celebration ideas from E-Invite Hub.',
  },
  footer_content: {
    tagline:
      'Bespoke digital invitations personalized by our design team and shared through one unforgettable link.',
    copyright: 'E-Invite Hub. All rights reserved.',
  },
  seo_defaults: {
    site_title: 'E-Invite Hub — Beautiful Invitations. Unforgettable Experiences.',
    site_description:
      'Discover beautifully designed digital invitations for your special moments. Choose your favourite design, personalize every detail with our team and share your celebration through one beautiful link.',
    canonical_domain: 'https://einvitehub.com',
    og_image: '/src/assets/images/hero_einvite_showcase_1796870454622.webp',
  },
  updated_at: new Date(0).toISOString(),
};

const BUILT_IN_WEBP_MAP: Record<string, string> = {
  '/src/assets/images/hero_einvite_showcase_1796870454622.jpg':
    '/src/assets/images/hero_einvite_showcase_1796870454622.webp',
  '/src/assets/images/craft_bespoke_studio_1796870455630.jpg':
    '/src/assets/images/craft_bespoke_studio_1796870455630.webp',
  '/src/assets/images/experience_mobile_invite_1796870456653.jpg':
    '/src/assets/images/experience_mobile_invite_1796870456653.webp',
};

function normalizeBuiltInImageUrl(value: string | undefined): string {
  if (!value) return '';
  return BUILT_IN_WEBP_MAP[value] || value;
}

function mergeSettingsRow(row: Partial<WebsiteSettingsRecord> | null | undefined): WebsiteSettingsRecord {
  if (!row) return DEFAULT_SETTINGS_FALLBACK;
  const homepage = {
    ...DEFAULT_SETTINGS_FALLBACK.homepage_content,
    ...(row.homepage_content || {}),
  };
  const seo = {
    ...DEFAULT_SETTINGS_FALLBACK.seo_defaults,
    ...(row.seo_defaults || {}),
  };
  return {
    ...DEFAULT_SETTINGS_FALLBACK,
    ...row,
    id: 'default',
    custom_social_links: Array.isArray(row.custom_social_links)
      ? row.custom_social_links
      : DEFAULT_SETTINGS_FALLBACK.custom_social_links,
    homepage_content: {
      ...homepage,
      hero_image: normalizeBuiltInImageUrl(homepage.hero_image),
      experience_image: normalizeBuiltInImageUrl(homepage.experience_image),
    },
    footer_content: {
      ...DEFAULT_SETTINGS_FALLBACK.footer_content,
      ...(row.footer_content || {}),
    },
    seo_defaults: {
      ...seo,
      og_image: normalizeBuiltInImageUrl(seo.og_image),
    },
  };
}

function getRequiredAnonClient(env: Env): SupabaseClient {
  const client = getAnonSupabase(env);
  if (!client) {
    throw new Error('Supabase public environment variables (SUPABASE_URL / VITE_SUPABASE_ANON_KEY) are not configured.');
  }
  return client;
}

// ============================================================================
// PUBLIC QUERIES (Use Anon Key + Supabase Row Level Security)
// ============================================================================

export async function getPublicSettings(env: Env): Promise<WebsiteSettingsRecord> {
  const sb = getRequiredAnonClient(env);
  const { data, error } = await sb
    .from('website_settings')
    .select('*')
    .eq('id', 'default')
    .maybeSingle();
  if (error) throw new Error(error.message);
  return mergeSettingsRow(data as Partial<WebsiteSettingsRecord> | null);
}

export async function listPublicCategories(env: Env): Promise<CategoryRecord[]> {
  const sb = getRequiredAnonClient(env);
  const [catRes, demoRes] = await Promise.all([
    sb.from('categories').select('*').eq('is_active', true).order('display_order', { ascending: true }),
    sb.from('demo_templates').select('id, category_id').eq('is_published', true),
  ]);
  if (catRes.error) throw new Error(catRes.error.message);
  if (demoRes.error) throw new Error(demoRes.error.message);

  const counts = new Map<string, number>();
  for (const d of demoRes.data || []) {
    if (d.category_id) {
      counts.set(d.category_id, (counts.get(d.category_id) || 0) + 1);
    }
  }
  return ((catRes.data || []) as CategoryRecord[]).map((c) => ({
    ...c,
    demo_count: counts.get(c.id) || 0,
  }));
}

export async function listPublicDemos(
  env: Env,
  opts: {
    categorySlug?: string;
    featuredOnly?: boolean;
    search?: string;
    sort?: string;
  } = {}
): Promise<DemoTemplateRecord[]> {
  const sb = getRequiredAnonClient(env);
  const [demoRes, catRes] = await Promise.all([
    sb
      .from('demo_templates')
      .select('*')
      .eq('is_published', true)
      .order('display_order', { ascending: true }),
    sb.from('categories').select('*').eq('is_active', true),
  ]);
  if (demoRes.error) throw new Error(demoRes.error.message);
  if (catRes.error) throw new Error(catRes.error.message);

  const catMap = new Map(((catRes.data || []) as CategoryRecord[]).map((c) => [c.id, c]));

  let demos = ((demoRes.data || []) as DemoTemplateRecord[])
    .filter((d) => !d.category_id || catMap.has(d.category_id))
    .map((d) => {
      const cat = catMap.get(d.category_id);
      return {
        ...d,
        cover_image: normalizeBuiltInImageUrl(d.cover_image),
        gallery_images: Array.isArray(d.gallery_images)
          ? d.gallery_images.map(normalizeBuiltInImageUrl)
          : [],
        category_name: cat?.name || 'Other Celebrations',
        category_slug: cat?.slug || 'other-celebrations',
      };
    });

  if (opts.categorySlug && opts.categorySlug !== 'all') {
    demos = demos.filter((d) => d.category_slug === opts.categorySlug);
  }
  if (opts.featuredOnly) {
    demos = demos.filter((d) => d.is_featured);
  }
  if (opts.search) {
    const q = opts.search.trim().toLowerCase();
    demos = demos.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.demo_code.toLowerCase().includes(q) ||
        d.short_description.toLowerCase().includes(q) ||
        (d.category_name || '').toLowerCase().includes(q)
    );
  }

  switch (opts.sort) {
    case 'newest':
      demos.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      break;
    case 'price_asc':
      demos.sort(
        (a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER)
      );
      break;
    case 'price_desc':
      demos.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
      break;
    default:
      demos.sort((a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name));
  }

  return demos;
}

export async function getPublicDemoBySlugOrCode(
  env: Env,
  slugOrCode: string
): Promise<DemoTemplateRecord | null> {
  const demos = await listPublicDemos(env);
  const key = slugOrCode.trim().toLowerCase();
  return (
    demos.find(
      (d) =>
        d.slug.toLowerCase() === key ||
        d.demo_code.toLowerCase() === key ||
        d.id === slugOrCode
    ) || null
  );
}

export async function listPublicTestimonials(env: Env): Promise<TestimonialRecord[]> {
  const sb = getRequiredAnonClient(env);
  const { data, error } = await sb
    .from('testimonials')
    .select('*')
    .eq('is_published', true)
    .order('display_order', { ascending: true });
  if (error) throw new Error(error.message);
  return (data || []) as TestimonialRecord[];
}

export async function listPublicFaqs(env: Env): Promise<FAQRecord[]> {
  const sb = getRequiredAnonClient(env);
  const { data, error } = await sb
    .from('faqs')
    .select('*')
    .eq('is_published', true)
    .order('display_order', { ascending: true });
  if (error) throw new Error(error.message);
  return (data || []) as FAQRecord[];
}

export async function getPublicInvitationBySlug(
  env: Env,
  slug: string
): Promise<CustomerInvitationRecord | null> {
  const sb = getRequiredAnonClient(env);
  const cleanSlug = slug.trim().toLowerCase();
  const { data, error } = await sb
    .from('public_customer_invitations')
    .select('*')
    .eq('slug', cleanSlug)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  const inv = data as CustomerInvitationRecord;
  let demoName = inv.demo_code_snapshot || 'Bespoke Design';
  let demoPreviewUrl = '';

  if (inv.demo_id) {
    const { data: demo } = await sb
      .from('demo_templates')
      .select('name, preview_url')
      .eq('id', inv.demo_id)
      .maybeSingle();
    if (demo) {
      demoName = demo.name || demoName;
      demoPreviewUrl = demo.preview_url || '';
    }
  }

  return {
    ...inv,
    gallery_images: Array.isArray(inv.gallery_images) ? inv.gallery_images : [],
    demo_name: demoName,
    demo_preview_url: demoPreviewUrl,
  };
}

function generateSafeInviteCode(length = 6): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const buf = new Uint8Array(length);
  crypto.getRandomValues(buf);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += chars[buf[i] % chars.length];
  }
  return out;
}

export async function submitPublicRsvp(
  env: Env,
  invitationIdOrSlug: string,
  input: {
    guest_name?: unknown;
    attendance?: unknown;
    guest_count?: unknown;
    message?: unknown;
  }
): Promise<{ rsvp: RSVPResponseRecord; whatsapp_url: string | null }> {
  const sb = getRequiredAnonClient(env);
  const target = String(invitationIdOrSlug || '').trim();
  if (!target) throw new Error('Invitation identifier is required.');

  const query = sb.from('public_customer_invitations').select('*');
  const { data: inv, error: invErr } = isUuid(target)
    ? await query.eq('id', target).maybeSingle()
    : await query.eq('slug', target.toLowerCase()).maybeSingle();

  if (invErr || !inv) {
    throw new Error('Published invitation not found.');
  }

  const invitation = inv as CustomerInvitationRecord;
  if (invitation.expires_at && new Date(invitation.expires_at).getTime() < Date.now()) {
    throw new Error('This invitation link has expired.');
  }
  if (invitation.customization_data?.rsvp_enabled === false) {
    throw new Error('RSVP is not enabled for this invitation.');
  }

  const guest_name = String(input.guest_name || '').trim();
  if (!guest_name) throw new Error('Please enter your name.');

  const attendanceRaw = String(input.attendance || '').trim();
  if (!['attending', 'not_attending', 'maybe'].includes(attendanceRaw)) {
    throw new Error('Please select a valid RSVP response.');
  }

  const countNum = Number(input.guest_count ?? 1);
  const guest_count =
    attendanceRaw === 'not_attending'
      ? 0
      : Number.isFinite(countNum)
        ? Math.max(1, Math.min(20, Math.round(countNum)))
        : 1;
  const message = String(input.message || '').slice(0, 500);
  const id = crypto.randomUUID();
  const created_at = nowIso();

  // Do NOT chain .select() here: anon RLS allows INSERT on rsvp_responses, not SELECT.
  const { error: insertErr } = await sb.from('rsvp_responses').insert({
    id,
    invitation_id: invitation.id,
    guest_name,
    attendance: attendanceRaw,
    guest_count,
    message,
    created_at,
  });

  if (insertErr) throw new Error(insertErr.message);

  let whatsapp_url: string | null = null;
  const serviceSb = getServiceSupabase(env);
  if (serviceSb) {
    try {
      const { data: privateInv } = await serviceSb
        .from('customer_invitations')
        .select('customer_contact, couple_or_person_names, event_title')
        .eq('id', invitation.id)
        .maybeSingle();

      const digits = String(privateInv?.customer_contact || '').replace(/[^\d]/g, '');
      if (digits.length >= 7) {
        const attendanceLabel =
          attendanceRaw === 'attending'
            ? 'Joyfully Attending'
            : attendanceRaw === 'maybe'
              ? 'Tentative / Maybe'
              : 'Unable to Attend';
        const lines = [
          `Hello! RSVP for ${privateInv?.couple_or_person_names || invitation.couple_or_person_names} (${privateInv?.event_title || invitation.event_title}):`,
          '',
          `Guest Name: ${guest_name}`,
          `Response: ${attendanceLabel}`,
        ];
        if (attendanceRaw !== 'not_attending') {
          lines.push(`Number of Guests: ${guest_count}`);
        }
        if (message.trim()) {
          lines.push(`Message: ${message.trim()}`);
        }
        whatsapp_url = `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
      }
    } catch {
      // Do not fail RSVP persistence if private contact lookup encounters an error
    }
  }

  return {
    rsvp: {
      id,
      invitation_id: invitation.id,
      guest_name,
      attendance: attendanceRaw as RSVPResponseRecord['attendance'],
      guest_count,
      message,
      created_at,
    },
    whatsapp_url,
  };
}

// ============================================================================
// ADMIN QUERIES & MUTATIONS (Authenticated + Admin Allowlist + Service Client)
// ============================================================================

export async function getAdminSettings(sb: SupabaseClient): Promise<WebsiteSettingsRecord> {
  const { data, error } = await sb
    .from('website_settings')
    .select('*')
    .eq('id', 'default')
    .maybeSingle();
  if (error) throw new Error(error.message);
  return mergeSettingsRow(data as Partial<WebsiteSettingsRecord> | null);
}

export async function updateAdminSettings(
  sb: SupabaseClient,
  patch: Partial<WebsiteSettingsRecord>
): Promise<WebsiteSettingsRecord> {
  const current = await getAdminSettings(sb);
  const next: WebsiteSettingsRecord = {
    ...current,
    ...patch,
    id: 'default',
    custom_social_links: Array.isArray(patch.custom_social_links)
      ? patch.custom_social_links
      : current.custom_social_links,
    homepage_content: { ...current.homepage_content, ...(patch.homepage_content || {}) },
    footer_content: { ...current.footer_content, ...(patch.footer_content || {}) },
    seo_defaults: { ...current.seo_defaults, ...(patch.seo_defaults || {}) },
    updated_at: nowIso(),
  };

  const { data, error } = await sb
    .from('website_settings')
    .upsert(next, { onConflict: 'id' })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mergeSettingsRow(data as Partial<WebsiteSettingsRecord>);
}

export async function listAdminCategories(sb: SupabaseClient): Promise<CategoryRecord[]> {
  const [catRes, demoRes] = await Promise.all([
    sb.from('categories').select('*').order('display_order', { ascending: true }),
    sb.from('demo_templates').select('id, category_id'),
  ]);
  if (catRes.error) throw new Error(catRes.error.message);
  if (demoRes.error) throw new Error(demoRes.error.message);

  const counts = new Map<string, number>();
  for (const d of demoRes.data || []) {
    if (d.category_id) {
      counts.set(d.category_id, (counts.get(d.category_id) || 0) + 1);
    }
  }
  return ((catRes.data || []) as CategoryRecord[]).map((c) => ({
    ...c,
    demo_count: counts.get(c.id) || 0,
  }));
}

export async function createCategory(
  sb: SupabaseClient,
  input: Partial<CategoryRecord>
): Promise<CategoryRecord> {
  const ts = nowIso();
  const name = String(input.name || '').trim();
  if (!name) throw new Error('Category name is required.');
  const slug = slugify(input.slug || name);
  if (!slug) throw new Error('Valid category slug is required.');

  const payload = {
    name,
    slug,
    description: String(input.description || ''),
    cover_image: String(input.cover_image || ''),
    display_order: Number(input.display_order ?? 0),
    is_active: input.is_active !== false,
    seo_title: String(input.seo_title || ''),
    seo_description: String(input.seo_description || ''),
    created_at: ts,
    updated_at: ts,
  };

  const { data, error } = await sb.from('categories').insert(payload).select('*').single();
  if (error) throw new Error(error.message);
  return data as CategoryRecord;
}

export async function updateCategory(
  sb: SupabaseClient,
  id: string,
  input: Partial<CategoryRecord>
): Promise<CategoryRecord> {
  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.name !== undefined) patch.name = String(input.name).trim();
  if (input.slug !== undefined) patch.slug = slugify(input.slug);
  if (input.description !== undefined) patch.description = String(input.description);
  if (input.cover_image !== undefined) patch.cover_image = String(input.cover_image);
  if (input.display_order !== undefined) patch.display_order = Number(input.display_order);
  if (input.is_active !== undefined) patch.is_active = Boolean(input.is_active);
  if (input.seo_title !== undefined) patch.seo_title = String(input.seo_title);
  if (input.seo_description !== undefined) patch.seo_description = String(input.seo_description);

  const { data, error } = await sb.from('categories').update(patch).eq('id', id).select('*').single();
  if (error) throw new Error(error.message);
  return data as CategoryRecord;
}

export async function deleteCategory(sb: SupabaseClient, id: string): Promise<void> {
  const { data: attached, error: checkErr } = await sb
    .from('demo_templates')
    .select('id')
    .eq('category_id', id)
    .limit(1);
  if (checkErr) throw new Error(checkErr.message);
  if (attached && attached.length > 0) {
    throw new Error(
      'Cannot delete a category that still contains demos. Reassign or remove those demos first.'
    );
  }
  const { error } = await sb.from('categories').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function listAdminDemos(sb: SupabaseClient): Promise<DemoTemplateRecord[]> {
  const [demoRes, catRes, invRes, rsvpRes] = await Promise.all([
    sb.from('demo_templates').select('*').order('display_order', { ascending: true }),
    sb.from('categories').select('id, name, slug'),
    sb.from('customer_invitations').select('id, demo_id, status').limit(10000),
    sb.from('rsvp_responses').select('id, invitation_id').limit(50000),
  ]);
  if (demoRes.error) throw new Error(demoRes.error.message);
  if (catRes.error) throw new Error(catRes.error.message);
  if (invRes.error) throw new Error(invRes.error.message);
  if (rsvpRes.error) throw new Error(rsvpRes.error.message);

  const catMap = new Map(
    ((catRes.data || []) as Array<{ id: string; name: string; slug: string }>).map((c) => [c.id, c])
  );

  const salesCountMap = new Map<string, number>();
  const publishedInvCountMap = new Map<string, number>();
  const invToDemoMap = new Map<string, string>();
  for (const inv of (invRes.data || []) as Array<{
    id: string;
    demo_id: string | null;
    status: string;
  }>) {
    if (!inv.demo_id) continue;
    salesCountMap.set(inv.demo_id, (salesCountMap.get(inv.demo_id) || 0) + 1);
    if (inv.status === 'published') {
      publishedInvCountMap.set(inv.demo_id, (publishedInvCountMap.get(inv.demo_id) || 0) + 1);
    }
    invToDemoMap.set(inv.id, inv.demo_id);
  }

  const rsvpCountMap = new Map<string, number>();
  for (const rsvp of (rsvpRes.data || []) as Array<{ id: string; invitation_id: string | null }>) {
    const demoId = rsvp.invitation_id ? invToDemoMap.get(rsvp.invitation_id) : undefined;
    if (demoId) {
      rsvpCountMap.set(demoId, (rsvpCountMap.get(demoId) || 0) + 1);
    }
  }

  return ((demoRes.data || []) as DemoTemplateRecord[]).map((d) => {
    const cat = catMap.get(d.category_id);
    return {
      ...d,
      cover_image: normalizeBuiltInImageUrl(d.cover_image),
      gallery_images: Array.isArray(d.gallery_images)
        ? d.gallery_images.map(normalizeBuiltInImageUrl)
        : [],
      category_name: cat?.name || 'Other Celebrations',
      category_slug: cat?.slug || 'other-celebrations',
      sales_count: salesCountMap.get(d.id) || 0,
      published_invitations_count: publishedInvCountMap.get(d.id) || 0,
      rsvp_count: rsvpCountMap.get(d.id) || 0,
    };
  });
}

export async function createDemo(
  sb: SupabaseClient,
  input: Partial<DemoTemplateRecord>
): Promise<DemoTemplateRecord> {
  const ts = nowIso();
  const name = String(input.name || '').trim();
  const demo_code = String(input.demo_code || '').trim().toUpperCase();
  if (!name) throw new Error('Demo name is required.');
  if (!demo_code) throw new Error('Unique Demo ID is required.');
  if (!input.category_id) throw new Error('Category is required.');
  const slug = slugify(input.slug || `${name}-${demo_code}`);

  const payload = {
    demo_code,
    name,
    slug,
    category_id: String(input.category_id),
    short_description: String(input.short_description || ''),
    description: String(input.description || ''),
    cover_image: String(input.cover_image || ''),
    gallery_images: Array.isArray(input.gallery_images) ? input.gallery_images.map(String) : [],
    preview_url: String(input.preview_url || '').trim(),
    price:
      input.price === null || input.price === undefined || String(input.price) === ''
        ? null
        : Number(input.price),
    original_price:
      input.original_price === null ||
      input.original_price === undefined ||
      String(input.original_price) === ''
        ? null
        : Number(input.original_price),
    currency: String(input.currency || 'USD'),
    show_price: Boolean(input.show_price),
    is_featured: Boolean(input.is_featured),
    is_published: Boolean(input.is_published),
    display_order: Number(input.display_order ?? 0),
    seo_title: String(input.seo_title || ''),
    seo_description: String(input.seo_description || ''),
    created_at: ts,
    updated_at: ts,
  };

  const { data, error } = await sb.from('demo_templates').insert(payload).select('*').single();
  if (error) throw new Error(error.message);
  return data as DemoTemplateRecord;
}

export async function updateDemo(
  sb: SupabaseClient,
  id: string,
  input: Partial<DemoTemplateRecord>
): Promise<DemoTemplateRecord> {
  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.demo_code !== undefined) patch.demo_code = String(input.demo_code).trim().toUpperCase();
  if (input.name !== undefined) patch.name = String(input.name).trim();
  if (input.slug !== undefined) patch.slug = slugify(input.slug);
  if (input.category_id !== undefined) patch.category_id = String(input.category_id);
  if (input.short_description !== undefined) patch.short_description = String(input.short_description);
  if (input.description !== undefined) patch.description = String(input.description);
  if (input.cover_image !== undefined) patch.cover_image = String(input.cover_image);
  if (input.gallery_images !== undefined) {
    patch.gallery_images = Array.isArray(input.gallery_images) ? input.gallery_images.map(String) : [];
  }
  if (input.preview_url !== undefined) patch.preview_url = String(input.preview_url).trim();
  if (input.price !== undefined) {
    patch.price =
      input.price === null || String(input.price) === '' ? null : Number(input.price);
  }
  if (input.original_price !== undefined) {
    patch.original_price =
      input.original_price === null || String(input.original_price) === ''
        ? null
        : Number(input.original_price);
  }
  if (input.currency !== undefined) patch.currency = String(input.currency);
  if (input.show_price !== undefined) patch.show_price = Boolean(input.show_price);
  if (input.is_featured !== undefined) patch.is_featured = Boolean(input.is_featured);
  if (input.is_published !== undefined) patch.is_published = Boolean(input.is_published);
  if (input.display_order !== undefined) patch.display_order = Number(input.display_order);
  if (input.seo_title !== undefined) patch.seo_title = String(input.seo_title);
  if (input.seo_description !== undefined) patch.seo_description = String(input.seo_description);

  const { data, error } = await sb.from('demo_templates').update(patch).eq('id', id).select('*').single();
  if (error) throw new Error(error.message);
  return data as DemoTemplateRecord;
}

export async function deleteDemo(sb: SupabaseClient, id: string): Promise<void> {
  const { error } = await sb.from('demo_templates').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function listAdminInvitations(
  sb: SupabaseClient
): Promise<CustomerInvitationRecord[]> {
  const [invRes, demoRes] = await Promise.all([
    sb.from('customer_invitations').select('*').order('created_at', { ascending: false }),
    sb.from('demo_templates').select('id, name, demo_code, preview_url'),
  ]);
  if (invRes.error) throw new Error(invRes.error.message);
  if (demoRes.error) throw new Error(demoRes.error.message);

  const demoMap = new Map(
    ((demoRes.data || []) as Array<{ id: string; name: string; demo_code: string; preview_url: string }>).map(
      (d) => [d.id, d]
    )
  );

  return ((invRes.data || []) as CustomerInvitationRecord[]).map((inv) => {
    const demo = inv.demo_id ? demoMap.get(inv.demo_id) : undefined;
    return {
      ...inv,
      gallery_images: Array.isArray(inv.gallery_images) ? inv.gallery_images : [],
      demo_name: demo?.name || inv.demo_code_snapshot || 'Bespoke Design',
      demo_preview_url: demo?.preview_url || '',
    };
  });
}

export async function checkInvitationSlugAvailability(
  sb: SupabaseClient,
  slug: string,
  excludeId?: string
): Promise<{ available: boolean; suggestions: string[] }> {
  const clean = slugify(slug);
  if (!clean) return { available: false, suggestions: [] };

  const { data, error } = await sb.from('customer_invitations').select('id, slug');
  if (error) throw new Error(error.message);

  const taken = new Set(
    ((data || []) as Array<{ id: string; slug: string }>)
      .filter((i) => i.id !== excludeId)
      .map((i) => i.slug.toLowerCase())
  );

  if (!taken.has(clean)) {
    return { available: true, suggestions: [] };
  }

  const lastHyphen = clean.lastIndexOf('-');
  const base = lastHyphen > 0 ? clean.slice(0, lastHyphen) : clean;
  const candidates: string[] = [];
  for (let i = 0; i < 6 && candidates.length < 3; i++) {
    const candidate = `${base}-${generateSafeInviteCode(6)}`;
    if (!taken.has(candidate) && !candidates.includes(candidate)) {
      candidates.push(candidate);
    }
  }
  return {
    available: false,
    suggestions: candidates,
  };
}

export async function createCustomerInvitation(
  sb: SupabaseClient,
  input: Partial<CustomerInvitationRecord>
): Promise<CustomerInvitationRecord> {
  const ts = nowIso();
  const customer_name = String(input.customer_name || '').trim();
  const couple_or_person_names = String(input.couple_or_person_names || '').trim();
  const event_title = String(input.event_title || couple_or_person_names).trim();
  let slug = slugify(input.slug || couple_or_person_names);

  if (!customer_name) throw new Error('Customer name is required.');
  if (!couple_or_person_names) throw new Error('Couple or honoree names are required.');
  if (!slug) throw new Error('A unique URL slug is required.');

  if (!slug.includes('-')) {
    slug = `${slug}-${generateSafeInviteCode(6)}`;
  }

  let avail = await checkInvitationSlugAvailability(sb, slug);
  if (!avail.available && avail.suggestions.length > 0) {
    throw new Error(`URL slug "${slug}" is already taken. Try: ${avail.suggestions.join(', ')}`);
  }
  if (!avail.available) {
    throw new Error(`URL slug "${slug}" is already taken.`);
  }

  let demoCodeSnap = String(input.demo_code_snapshot || '').trim();
  if (!demoCodeSnap && input.demo_id) {
    const { data: demo } = await sb
      .from('demo_templates')
      .select('demo_code')
      .eq('id', input.demo_id)
      .maybeSingle();
    if (demo?.demo_code) demoCodeSnap = demo.demo_code;
  }

  const payload = {
    demo_id: input.demo_id || null,
    demo_code_snapshot: demoCodeSnap || 'BESPOKE',
    customer_name,
    customer_contact: String(input.customer_contact || ''),
    event_type: String(input.event_type || 'Wedding'),
    event_title,
    couple_or_person_names,
    slug,
    event_details: input.event_details || { event_date: '', event_time: '', schedule: [] },
    venue_details: input.venue_details || { venue_name: '', address: '', google_maps_url: '' },
    gallery_images: Array.isArray(input.gallery_images) ? input.gallery_images.map(String) : [],
    customization_data: input.customization_data || { rsvp_enabled: true },
    published_url: String(input.published_url || '').trim(),
    status: (input.status || 'draft') as CustomerInvitationRecord['status'],
    expires_at:
      input.expires_at !== undefined
        ? input.expires_at
        : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    seo_title: String(input.seo_title || ''),
    seo_description: String(input.seo_description || ''),
    created_at: ts,
    updated_at: ts,
  };

  const { data, error } = await sb.from('customer_invitations').insert(payload).select('*').single();
  if (error) throw new Error(error.message);
  return data as CustomerInvitationRecord;
}

export async function updateCustomerInvitation(
  sb: SupabaseClient,
  id: string,
  input: Partial<CustomerInvitationRecord>
): Promise<CustomerInvitationRecord> {
  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.slug !== undefined) {
    const clean = slugify(input.slug);
    const lastHyphen = clean.lastIndexOf('-');
    if (lastHyphen <= 0 || lastHyphen >= clean.length - 1) {
      throw new Error('URL slug must be in <names>-<code> format (e.g. rahul-priya-sdf52a).');
    }
    const avail = await checkInvitationSlugAvailability(sb, clean, id);
    if (!avail.available) {
      throw new Error(`URL slug "${clean}" is already taken. Try: ${avail.suggestions.join(', ')}`);
    }
    patch.slug = clean;
  }
  if (input.demo_id !== undefined) patch.demo_id = input.demo_id || null;
  if (input.demo_code_snapshot !== undefined) patch.demo_code_snapshot = String(input.demo_code_snapshot);
  if (input.customer_name !== undefined) patch.customer_name = String(input.customer_name).trim();
  if (input.customer_contact !== undefined) patch.customer_contact = String(input.customer_contact);
  if (input.event_type !== undefined) patch.event_type = String(input.event_type);
  if (input.event_title !== undefined) patch.event_title = String(input.event_title).trim();
  if (input.couple_or_person_names !== undefined) {
    patch.couple_or_person_names = String(input.couple_or_person_names).trim();
  }
  if (input.event_details !== undefined) patch.event_details = input.event_details;
  if (input.venue_details !== undefined) patch.venue_details = input.venue_details;
  if (input.gallery_images !== undefined) {
    patch.gallery_images = Array.isArray(input.gallery_images) ? input.gallery_images.map(String) : [];
  }
  if (input.customization_data !== undefined) patch.customization_data = input.customization_data;
  if (input.published_url !== undefined) patch.published_url = String(input.published_url).trim();
  if (input.status !== undefined) patch.status = input.status;
  if (input.expires_at !== undefined) patch.expires_at = input.expires_at;
  if (input.seo_title !== undefined) patch.seo_title = String(input.seo_title);
  if (input.seo_description !== undefined) patch.seo_description = String(input.seo_description);

  const { data, error } = await sb
    .from('customer_invitations')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as CustomerInvitationRecord;
}

export async function deleteCustomerInvitation(sb: SupabaseClient, id: string): Promise<void> {
  const { error } = await sb.from('customer_invitations').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function listRsvpsForInvitation(
  sb: SupabaseClient,
  invitationId: string
): Promise<RSVPResponseRecord[]> {
  const { data, error } = await sb
    .from('rsvp_responses')
    .select('*')
    .eq('invitation_id', invitationId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []) as RSVPResponseRecord[];
}

export async function listEnquiries(sb: SupabaseClient): Promise<EnquiryOrderRecord[]> {
  const [eRes, dRes, iRes] = await Promise.all([
    sb.from('enquiries_orders').select('*').order('created_at', { ascending: false }),
    sb.from('demo_templates').select('id, name, demo_code'),
    sb.from('customer_invitations').select('id, slug'),
  ]);
  if (eRes.error) throw new Error(eRes.error.message);
  if (dRes.error) throw new Error(dRes.error.message);
  if (iRes.error) throw new Error(iRes.error.message);

  const demoMap = new Map(
    ((dRes.data || []) as Array<{ id: string; name: string; demo_code: string }>).map((d) => [d.id, d])
  );
  const invMap = new Map(
    ((iRes.data || []) as Array<{ id: string; slug: string }>).map((i) => [i.id, i])
  );

  return ((eRes.data || []) as EnquiryOrderRecord[]).map((e) => {
    const d = e.demo_id ? demoMap.get(e.demo_id) : undefined;
    const inv = e.invitation_id ? invMap.get(e.invitation_id) : undefined;
    return {
      ...e,
      demo_name: d?.name,
      demo_code: d?.demo_code,
      invitation_slug: inv?.slug,
    };
  });
}

export async function createEnquiry(
  sb: SupabaseClient,
  input: Partial<EnquiryOrderRecord>
): Promise<EnquiryOrderRecord> {
  const ts = nowIso();
  const customer_name = String(input.customer_name || '').trim();
  const whatsapp_number = String(input.whatsapp_number || '').trim();
  if (!customer_name) throw new Error('Customer name is required.');
  if (!whatsapp_number) throw new Error('WhatsApp number is required.');

  const payload = {
    customer_name,
    whatsapp_number,
    email: String(input.email || ''),
    demo_id: input.demo_id || null,
    event_type: String(input.event_type || ''),
    event_date: String(input.event_date || ''),
    quoted_price:
      input.quoted_price === null || input.quoted_price === undefined || String(input.quoted_price) === ''
        ? null
        : Number(input.quoted_price),
    payment_status: String(input.payment_status || 'Unpaid'),
    order_status: String(input.order_status || 'New Enquiry'),
    notes: String(input.notes || ''),
    invitation_id: input.invitation_id || null,
    created_at: ts,
    updated_at: ts,
  };

  const { data, error } = await sb.from('enquiries_orders').insert(payload).select('*').single();
  if (error) throw new Error(error.message);
  return data as EnquiryOrderRecord;
}

export async function updateEnquiry(
  sb: SupabaseClient,
  id: string,
  input: Partial<EnquiryOrderRecord>
): Promise<EnquiryOrderRecord> {
  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.customer_name !== undefined) patch.customer_name = String(input.customer_name).trim();
  if (input.whatsapp_number !== undefined) patch.whatsapp_number = String(input.whatsapp_number).trim();
  if (input.email !== undefined) patch.email = String(input.email);
  if (input.demo_id !== undefined) patch.demo_id = input.demo_id || null;
  if (input.event_type !== undefined) patch.event_type = String(input.event_type);
  if (input.event_date !== undefined) patch.event_date = String(input.event_date);
  if (input.quoted_price !== undefined) {
    patch.quoted_price =
      input.quoted_price === null || String(input.quoted_price) === ''
        ? null
        : Number(input.quoted_price);
  }
  if (input.payment_status !== undefined) patch.payment_status = String(input.payment_status);
  if (input.order_status !== undefined) patch.order_status = String(input.order_status);
  if (input.notes !== undefined) patch.notes = String(input.notes);
  if (input.invitation_id !== undefined) patch.invitation_id = input.invitation_id || null;

  const { data, error } = await sb.from('enquiries_orders').update(patch).eq('id', id).select('*').single();
  if (error) throw new Error(error.message);
  return data as EnquiryOrderRecord;
}

export async function deleteEnquiry(sb: SupabaseClient, id: string): Promise<void> {
  const { error } = await sb.from('enquiries_orders').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function listAdminTestimonials(sb: SupabaseClient): Promise<TestimonialRecord[]> {
  const { data, error } = await sb
    .from('testimonials')
    .select('*')
    .order('display_order', { ascending: true });
  if (error) throw new Error(error.message);
  return (data || []) as TestimonialRecord[];
}

export async function createTestimonial(
  sb: SupabaseClient,
  input: Partial<TestimonialRecord>
): Promise<TestimonialRecord> {
  const ts = nowIso();
  const client_name = String(input.client_name || '').trim();
  const quote = String(input.quote || '').trim();
  if (!client_name || !quote) throw new Error('Client name and testimonial quote are required.');

  const payload = {
    client_name,
    event_label: String(input.event_label || ''),
    quote,
    is_published: input.is_published !== false,
    display_order: Number(input.display_order ?? 0),
    created_at: ts,
    updated_at: ts,
  };

  const { data, error } = await sb.from('testimonials').insert(payload).select('*').single();
  if (error) throw new Error(error.message);
  return data as TestimonialRecord;
}

export async function updateTestimonial(
  sb: SupabaseClient,
  id: string,
  input: Partial<TestimonialRecord>
): Promise<TestimonialRecord> {
  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.client_name !== undefined) patch.client_name = String(input.client_name).trim();
  if (input.event_label !== undefined) patch.event_label = String(input.event_label);
  if (input.quote !== undefined) patch.quote = String(input.quote).trim();
  if (input.is_published !== undefined) patch.is_published = Boolean(input.is_published);
  if (input.display_order !== undefined) patch.display_order = Number(input.display_order);

  const { data, error } = await sb.from('testimonials').update(patch).eq('id', id).select('*').single();
  if (error) throw new Error(error.message);
  return data as TestimonialRecord;
}

export async function deleteTestimonial(sb: SupabaseClient, id: string): Promise<void> {
  const { error } = await sb.from('testimonials').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function listAdminFaqs(sb: SupabaseClient): Promise<FAQRecord[]> {
  const { data, error } = await sb
    .from('faqs')
    .select('*')
    .order('display_order', { ascending: true });
  if (error) throw new Error(error.message);
  return (data || []) as FAQRecord[];
}

export async function createFaq(sb: SupabaseClient, input: Partial<FAQRecord>): Promise<FAQRecord> {
  const ts = nowIso();
  const question = String(input.question || '').trim();
  const answer = String(input.answer || '').trim();
  if (!question || !answer) throw new Error('Question and answer are required.');

  const payload = {
    question,
    answer,
    display_order: Number(input.display_order ?? 0),
    is_published: input.is_published !== false,
    created_at: ts,
    updated_at: ts,
  };

  const { data, error } = await sb.from('faqs').insert(payload).select('*').single();
  if (error) throw new Error(error.message);
  return data as FAQRecord;
}

export async function updateFaq(
  sb: SupabaseClient,
  id: string,
  input: Partial<FAQRecord>
): Promise<FAQRecord> {
  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.question !== undefined) patch.question = String(input.question).trim();
  if (input.answer !== undefined) patch.answer = String(input.answer).trim();
  if (input.display_order !== undefined) patch.display_order = Number(input.display_order);
  if (input.is_published !== undefined) patch.is_published = Boolean(input.is_published);

  const { data, error } = await sb.from('faqs').update(patch).eq('id', id).select('*').single();
  if (error) throw new Error(error.message);
  return data as FAQRecord;
}

export async function deleteFaq(sb: SupabaseClient, id: string): Promise<void> {
  const { error } = await sb.from('faqs').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

const ALLOWED_MEDIA_MIMES: Record<
  string,
  { ext: string; maxBytes: number; contentType: string; isAudio?: boolean }
> = {
  'image/jpeg': { ext: 'jpg', maxBytes: 5 * 1024 * 1024, contentType: 'image/jpeg' },
  'image/png': { ext: 'png', maxBytes: 5 * 1024 * 1024, contentType: 'image/png' },
  'image/webp': { ext: 'webp', maxBytes: 5 * 1024 * 1024, contentType: 'image/webp' },
  'image/avif': { ext: 'avif', maxBytes: 5 * 1024 * 1024, contentType: 'image/avif' },
  'audio/mpeg': { ext: 'mp3', maxBytes: 10 * 1024 * 1024, contentType: 'audio/mpeg', isAudio: true },
  'audio/mp3': { ext: 'mp3', maxBytes: 10 * 1024 * 1024, contentType: 'audio/mpeg', isAudio: true },
};

export async function listMediaAssets(sb: SupabaseClient): Promise<MediaAssetRecord[]> {
  const { data, error } = await sb.storage
    .from('einvite-media')
    .list('', { limit: 200, sortBy: { column: 'created_at', order: 'desc' } });
  if (error) throw new Error(error.message);

  return (data || [])
    .filter((f) => f.name && !f.name.startsWith('.'))
    .map((f) => {
      const { data: pub } = sb.storage.from('einvite-media').getPublicUrl(f.name);
      const fallbackMime = f.name.toLowerCase().endsWith('.mp3') ? 'audio/mpeg' : 'image/jpeg';
      return {
        id: f.name,
        name: f.name,
        url: pub.publicUrl,
        size: Number((f.metadata as { size?: number } | null)?.size || 0),
        mime_type: String((f.metadata as { mimetype?: string } | null)?.mimetype || fallbackMime),
        created_at: f.created_at || nowIso(),
      };
    });
}

export async function uploadMediaAsset(
  sb: SupabaseClient,
  input: {
    filename?: string;
    mimeType?: string;
    dataBase64?: string;
    rawBytes?: Uint8Array;
  }
): Promise<MediaAssetRecord> {
  const rawFilename = String(input.filename || 'asset').trim();
  let mimeType = String(input.mimeType || '').trim().toLowerCase();
  if ((!mimeType || mimeType === 'application/octet-stream') && rawFilename.toLowerCase().endsWith('.mp3')) {
    mimeType = 'audio/mpeg';
  }
  const spec = ALLOWED_MEDIA_MIMES[mimeType];
  if (!spec) {
    throw new Error('Unsupported file format. Please upload JPG, PNG, WebP, AVIF images or MP3 audio.');
  }

  const bytes = input.rawBytes ?? base64ToUint8Array(input.dataBase64 || '');
  if (!bytes.length) throw new Error('Empty file payload.');
  if (bytes.length > spec.maxBytes) {
    throw new Error(
      spec.isAudio
        ? 'MP3 file exceeds the 10 MB upload limit.'
        : 'Image exceeds the 5 MB upload limit.'
    );
  }

  const baseName = sanitizeFileStem(rawFilename || 'asset');
  const storedName = `${baseName}-${Date.now()}-${randomHex(3)}.${spec.ext}`;

  const { error } = await sb.storage.from('einvite-media').upload(storedName, bytes, {
    contentType: spec.contentType,
    upsert: false,
  });
  if (error) throw new Error(error.message);

  const { data: pub } = sb.storage.from('einvite-media').getPublicUrl(storedName);
  return {
    id: storedName,
    name: storedName,
    url: pub.publicUrl,
    size: bytes.length,
    mime_type: spec.contentType,
    created_at: nowIso(),
  };
}

export async function deleteMediaAsset(sb: SupabaseClient, id: string): Promise<void> {
  const safeName = sanitizeStorageKey(id);
  const { error } = await sb.storage.from('einvite-media').remove([safeName]);
  if (error) throw new Error(error.message);
}

export async function getAdminStats(sb: SupabaseClient): Promise<AdminStatsRecord> {
  const [demos, categories, invitations, enquiries] = await Promise.all([
    listAdminDemos(sb),
    listAdminCategories(sb),
    listAdminInvitations(sb),
    listEnquiries(sb),
  ]);

  return {
    total_demos: demos.length,
    active_demos: demos.filter((d) => d.is_published).length,
    draft_demos: demos.filter((d) => !d.is_published).length,
    featured_demos: demos.filter((d) => d.is_featured).length,
    total_categories: categories.length,
    active_categories: categories.filter((c) => c.is_active).length,
    published_invitations: invitations.filter((i) => i.status === 'published').length,
    total_invitations: invitations.length,
    pending_enquiries: enquiries.filter(
      (e) => !['Completed', 'Cancelled'].includes(e.order_status)
    ).length,
    total_enquiries: enquiries.length,
  };
}
