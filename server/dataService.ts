import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { getSupabaseAdmin, isSupabaseServerConfigured } from './auth.js';
import { readLocalStore, writeLocalStore, UPLOADS_DIR } from './store.js';
import type {
  AdminStats,
  Category,
  CustomerInvitation,
  DemoTemplate,
  EnquiryOrder,
  FAQItem,
  MediaAsset,
  RSVPResponse,
  Testimonial,
  WebsiteSettings,
} from '../src/types/index.js';

function nowIso(): string {
  return new Date().toISOString();
}

export function slugifyServer(input: string): string {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function sanitizePublicInvitation(inv: CustomerInvitation): Omit<CustomerInvitation, 'customer_name' | 'customer_contact'> {
  const { customer_name: _cn, customer_contact: _cc, ...safe } = inv;
  return safe;
}

export async function getSettings(): Promise<WebsiteSettings> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data } = await sb.from('website_settings').select('*').eq('id', 'default').maybeSingle();
    if (data) return data as WebsiteSettings;
  }
  return readLocalStore().website_settings;
}

export async function updateSettings(patch: Partial<WebsiteSettings>): Promise<WebsiteSettings> {
  const sb = getSupabaseAdmin();
  const current = await getSettings();
  const next: WebsiteSettings = {
    ...current,
    ...patch,
    id: 'default',
    homepage_content: { ...current.homepage_content, ...(patch.homepage_content || {}) },
    footer_content: { ...current.footer_content, ...(patch.footer_content || {}) },
    seo_defaults: { ...current.seo_defaults, ...(patch.seo_defaults || {}) },
    updated_at: nowIso(),
  };

  if (sb) {
    const { data, error } = await sb
      .from('website_settings')
      .upsert(next, { onConflict: 'id' })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as WebsiteSettings;
  }

  const db = readLocalStore();
  db.website_settings = next;
  writeLocalStore(db);
  return next;
}

export async function listCategories(includeInactive = false): Promise<Category[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    let query = sb.from('categories').select('*').order('display_order', { ascending: true });
    if (!includeInactive) query = query.eq('is_active', true);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    const demos = await listDemos({ includeUnpublished: includeInactive });
    const counts = new Map<string, number>();
    for (const d of demos) {
      counts.set(d.category_id, (counts.get(d.category_id) || 0) + 1);
    }
    return (data || []).map((c) => ({ ...c, demo_count: counts.get(c.id) || 0 })) as Category[];
  }

  const db = readLocalStore();
  const demos = includeInactive
    ? db.demo_templates
    : db.demo_templates.filter((d) => d.is_published);
  const counts = new Map<string, number>();
  for (const d of demos) {
    counts.set(d.category_id, (counts.get(d.category_id) || 0) + 1);
  }
  return db.categories
    .filter((c) => includeInactive || c.is_active)
    .sort((a, b) => a.display_order - b.display_order)
    .map((c) => ({ ...c, demo_count: counts.get(c.id) || 0 }));
}

export async function createCategory(input: Partial<Category>): Promise<Category> {
  const ts = nowIso();
  const name = String(input.name || '').trim();
  if (!name) throw new Error('Category name is required.');
  const slug = slugifyServer(input.slug || name);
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

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('categories').insert(payload).select('*').single();
    if (error) throw new Error(error.message);
    return data as Category;
  }

  const db = readLocalStore();
  if (db.categories.some((c) => c.slug === slug)) {
    throw new Error('A category with this slug already exists.');
  }
  const created: Category = { id: crypto.randomUUID(), ...payload };
  db.categories.push(created);
  writeLocalStore(db);
  return created;
}

export async function updateCategory(id: string, input: Partial<Category>): Promise<Category> {
  const sb = getSupabaseAdmin();
  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.name !== undefined) patch.name = String(input.name).trim();
  if (input.slug !== undefined) patch.slug = slugifyServer(input.slug);
  if (input.description !== undefined) patch.description = String(input.description);
  if (input.cover_image !== undefined) patch.cover_image = String(input.cover_image);
  if (input.display_order !== undefined) patch.display_order = Number(input.display_order);
  if (input.is_active !== undefined) patch.is_active = Boolean(input.is_active);
  if (input.seo_title !== undefined) patch.seo_title = String(input.seo_title);
  if (input.seo_description !== undefined) patch.seo_description = String(input.seo_description);

  if (sb) {
    const { data, error } = await sb.from('categories').update(patch).eq('id', id).select('*').single();
    if (error) throw new Error(error.message);
    return data as Category;
  }

  const db = readLocalStore();
  const idx = db.categories.findIndex((c) => c.id === id);
  if (idx === -1) throw new Error('Category not found.');
  if (patch.slug && db.categories.some((c) => c.slug === patch.slug && c.id !== id)) {
    throw new Error('Another category already uses that slug.');
  }
  db.categories[idx] = { ...db.categories[idx], ...patch } as Category;
  writeLocalStore(db);
  return db.categories[idx];
}

export async function deleteCategory(id: string): Promise<void> {
  const demos = await listDemos({ includeUnpublished: true });
  if (demos.some((d) => d.category_id === id)) {
    throw new Error(
      'Cannot delete a category that still contains demos. Reassign or remove those demos first.'
    );
  }

  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from('categories').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }

  const db = readLocalStore();
  db.categories = db.categories.filter((c) => c.id !== id);
  writeLocalStore(db);
}

export async function listDemos(opts: {
  includeUnpublished?: boolean;
  categorySlug?: string;
  featuredOnly?: boolean;
  search?: string;
  sort?: string;
} = {}): Promise<DemoTemplate[]> {
  const sb = getSupabaseAdmin();
  let demos: DemoTemplate[] = [];
  let cats: Category[] = [];

  if (sb) {
    const [demoRes, catRes] = await Promise.all([
      sb.from('demo_templates').select('*').order('display_order', { ascending: true }),
      sb.from('categories').select('*'),
    ]);
    if (demoRes.error) throw new Error(demoRes.error.message);
    demos = (demoRes.data || []) as DemoTemplate[];
    cats = (catRes.data || []) as Category[];
  } else {
    const db = readLocalStore();
    demos = [...db.demo_templates];
    cats = [...db.categories];
  }

  const catMap = new Map(cats.map((c) => [c.id, c]));
  demos = demos.map((d) => {
    const cat = catMap.get(d.category_id);
    return {
      ...d,
      gallery_images: Array.isArray(d.gallery_images) ? d.gallery_images : [],
      category_name: cat?.name || 'Other Celebrations',
      category_slug: cat?.slug || 'other-celebrations',
    };
  });

  if (!opts.includeUnpublished) {
    demos = demos.filter((d) => {
      const cat = catMap.get(d.category_id);
      return d.is_published && (!cat || cat.is_active);
    });
  }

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
      demos.sort((a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER));
      break;
    case 'price_desc':
      demos.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
      break;
    default:
      demos.sort((a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name));
  }

  return demos;
}

export async function getDemoBySlugOrCode(
  slugOrCode: string,
  includeUnpublished = false
): Promise<DemoTemplate | null> {
  const demos = await listDemos({ includeUnpublished });
  const key = slugOrCode.trim().toLowerCase();
  return (
    demos.find((d) => d.slug.toLowerCase() === key || d.demo_code.toLowerCase() === key || d.id === slugOrCode) ||
    null
  );
}

export async function createDemo(input: Partial<DemoTemplate>): Promise<DemoTemplate> {
  const ts = nowIso();
  const name = String(input.name || '').trim();
  const demo_code = String(input.demo_code || '').trim().toUpperCase();
  if (!name) throw new Error('Demo name is required.');
  if (!demo_code) throw new Error('Unique Demo ID is required.');
  if (!input.category_id) throw new Error('Category is required.');
  const slug = slugifyServer(input.slug || `${name}-${demo_code}`);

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
    price: input.price === null || input.price === undefined || String(input.price) === '' ? null : Number(input.price),
    original_price:
      input.original_price === null || input.original_price === undefined || String(input.original_price) === ''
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

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('demo_templates').insert(payload).select('*').single();
    if (error) throw new Error(error.message);
    return data as DemoTemplate;
  }

  const db = readLocalStore();
  if (db.demo_templates.some((d) => d.demo_code.toUpperCase() === demo_code)) {
    throw new Error(`Demo ID "${demo_code}" is already in use.`);
  }
  if (db.demo_templates.some((d) => d.slug === slug)) {
    throw new Error(`Slug "${slug}" is already in use.`);
  }
  const created: DemoTemplate = { id: crypto.randomUUID(), ...payload };
  db.demo_templates.push(created);
  writeLocalStore(db);
  return created;
}

export async function updateDemo(id: string, input: Partial<DemoTemplate>): Promise<DemoTemplate> {
  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.demo_code !== undefined) patch.demo_code = String(input.demo_code).trim().toUpperCase();
  if (input.name !== undefined) patch.name = String(input.name).trim();
  if (input.slug !== undefined) patch.slug = slugifyServer(input.slug);
  if (input.category_id !== undefined) patch.category_id = String(input.category_id);
  if (input.short_description !== undefined) patch.short_description = String(input.short_description);
  if (input.description !== undefined) patch.description = String(input.description);
  if (input.cover_image !== undefined) patch.cover_image = String(input.cover_image);
  if (input.gallery_images !== undefined) {
    patch.gallery_images = Array.isArray(input.gallery_images) ? input.gallery_images.map(String) : [];
  }
  if (input.preview_url !== undefined) patch.preview_url = String(input.preview_url).trim();
  if (input.price !== undefined) {
    patch.price = input.price === null || String(input.price) === '' ? null : Number(input.price);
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

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('demo_templates').update(patch).eq('id', id).select('*').single();
    if (error) throw new Error(error.message);
    return data as DemoTemplate;
  }

  const db = readLocalStore();
  const idx = db.demo_templates.findIndex((d) => d.id === id);
  if (idx === -1) throw new Error('Demo not found.');
  if (
    patch.demo_code &&
    db.demo_templates.some((d) => d.demo_code.toUpperCase() === patch.demo_code && d.id !== id)
  ) {
    throw new Error(`Demo ID "${patch.demo_code}" is already in use.`);
  }
  if (patch.slug && db.demo_templates.some((d) => d.slug === patch.slug && d.id !== id)) {
    throw new Error(`Slug "${patch.slug}" is already in use.`);
  }
  db.demo_templates[idx] = { ...db.demo_templates[idx], ...patch } as DemoTemplate;
  writeLocalStore(db);
  return db.demo_templates[idx];
}

export async function deleteDemo(id: string): Promise<void> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from('demo_templates').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  const db = readLocalStore();
  db.demo_templates = db.demo_templates.filter((d) => d.id !== id);
  writeLocalStore(db);
}

export async function listCustomerInvitations(includeNonPublished = false): Promise<CustomerInvitation[]> {
  const sb = getSupabaseAdmin();
  let rows: CustomerInvitation[] = [];
  let demos: DemoTemplate[] = [];

  if (sb) {
    const table = includeNonPublished ? 'customer_invitations' : 'public_customer_invitations';
    const [invRes, demoRes] = await Promise.all([
      sb.from(table).select('*').order('created_at', { ascending: false }),
      sb.from('demo_templates').select('id, name, demo_code, preview_url'),
    ]);
    if (invRes.error) throw new Error(invRes.error.message);
    rows = (invRes.data || []) as CustomerInvitation[];
    demos = (demoRes.data || []) as DemoTemplate[];
  } else {
    const db = readLocalStore();
    rows = db.customer_invitations
      .filter((i) => includeNonPublished || i.status === 'published')
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    demos = db.demo_templates;
  }

  const demoMap = new Map(demos.map((d) => [d.id, d]));
  return rows.map((inv) => {
    const demo = inv.demo_id ? demoMap.get(inv.demo_id) : undefined;
    return {
      ...inv,
      demo_name: demo?.name || inv.demo_code_snapshot || 'Bespoke Design',
      demo_preview_url: demo?.preview_url || '',
    };
  });
}

export async function getPublicInvitationBySlug(slug: string): Promise<Omit<CustomerInvitation, 'customer_name' | 'customer_contact'> | null> {
  const list = await listCustomerInvitations(false);
  const found = list.find((i) => i.slug.toLowerCase() === slug.trim().toLowerCase());
  if (!found) return null;
  return sanitizePublicInvitation(found);
}

export async function checkInvitationSlugAvailability(
  slug: string,
  excludeId?: string
): Promise<{ available: boolean; suggestions: string[] }> {
  const clean = slugifyServer(slug);
  if (!clean) return { available: false, suggestions: [] };

  const existing = await listCustomerInvitations(true);
  const taken = new Set(existing.filter((i) => i.id !== excludeId).map((i) => i.slug.toLowerCase()));
  if (!taken.has(clean)) {
    return { available: true, suggestions: [] };
  }

  const year = new Date().getFullYear();
  const candidates = [`${clean}-${year}`, `${clean}-celebration`, `${clean}-2`, `${clean}-invite`];
  return {
    available: false,
    suggestions: candidates.filter((c) => !taken.has(c)),
  };
}

export async function createCustomerInvitation(input: Partial<CustomerInvitation>): Promise<CustomerInvitation> {
  const ts = nowIso();
  const customer_name = String(input.customer_name || '').trim();
  const couple_or_person_names = String(input.couple_or_person_names || '').trim();
  const event_title = String(input.event_title || couple_or_person_names).trim();
  const slug = slugifyServer(input.slug || couple_or_person_names);

  if (!customer_name) throw new Error('Customer name is required.');
  if (!couple_or_person_names) throw new Error('Couple or honoree names are required.');
  if (!slug) throw new Error('A unique URL slug is required.');

  const avail = await checkInvitationSlugAvailability(slug);
  if (!avail.available) {
    throw new Error(`URL slug "${slug}" is already taken. Try: ${avail.suggestions.join(', ')}`);
  }

  let demoCodeSnap = String(input.demo_code_snapshot || '').trim();
  if (!demoCodeSnap && input.demo_id) {
    const demos = await listDemos({ includeUnpublished: true });
    const demo = demos.find((d) => d.id === input.demo_id);
    if (demo) demoCodeSnap = demo.demo_code;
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
    status: (input.status || 'draft') as CustomerInvitation['status'],
    expires_at:
      input.expires_at !== undefined
        ? input.expires_at
        : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    seo_title: String(input.seo_title || ''),
    seo_description: String(input.seo_description || ''),
    created_at: ts,
    updated_at: ts,
  };

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('customer_invitations').insert(payload).select('*').single();
    if (error) throw new Error(error.message);
    return data as CustomerInvitation;
  }

  const db = readLocalStore();
  const created: CustomerInvitation = { id: crypto.randomUUID(), ...payload };
  db.customer_invitations.push(created);
  writeLocalStore(db);
  return created;
}

export async function updateCustomerInvitation(
  id: string,
  input: Partial<CustomerInvitation>
): Promise<CustomerInvitation> {
  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.slug !== undefined) {
    const clean = slugifyServer(input.slug);
    const avail = await checkInvitationSlugAvailability(clean, id);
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

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('customer_invitations')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as CustomerInvitation;
  }

  const db = readLocalStore();
  const idx = db.customer_invitations.findIndex((i) => i.id === id);
  if (idx === -1) throw new Error('Customer invitation not found.');
  db.customer_invitations[idx] = { ...db.customer_invitations[idx], ...patch } as CustomerInvitation;
  writeLocalStore(db);
  return db.customer_invitations[idx];
}

export async function deleteCustomerInvitation(id: string): Promise<void> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from('customer_invitations').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  const db = readLocalStore();
  db.customer_invitations = db.customer_invitations.filter((i) => i.id !== id);
  db.rsvp_responses = db.rsvp_responses.filter((r) => r.invitation_id !== id);
  writeLocalStore(db);
}

export async function submitRsvp(
  invitationId: string,
  input: { guest_name: string; attendance: 'attending' | 'not_attending' | 'maybe'; guest_count: number; message?: string }
): Promise<RSVPResponse> {
  const invs = await listCustomerInvitations(false);
  const inv = invs.find((i) => i.id === invitationId);
  if (!inv) throw new Error('Published invitation not found.');
  if (inv.customization_data?.rsvp_enabled === false) {
    throw new Error('RSVP is not enabled for this invitation.');
  }

  const guest_name = String(input.guest_name || '').trim();
  if (!guest_name) throw new Error('Please enter your name.');
  const payload = {
    invitation_id: invitationId,
    guest_name,
    attendance: input.attendance,
    guest_count: Math.max(1, Math.min(20, Number(input.guest_count || 1))),
    message: String(input.message || '').slice(0, 500),
    created_at: nowIso(),
  };

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('rsvp_responses').insert(payload).select('*').single();
    if (error) throw new Error(error.message);
    return data as RSVPResponse;
  }

  const db = readLocalStore();
  const created: RSVPResponse = { id: crypto.randomUUID(), ...payload };
  db.rsvp_responses.push(created);
  writeLocalStore(db);
  return created;
}

export async function listRsvpsForInvitation(invitationId: string): Promise<RSVPResponse[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('rsvp_responses')
      .select('*')
      .eq('invitation_id', invitationId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as RSVPResponse[];
  }
  return readLocalStore()
    .rsvp_responses.filter((r) => r.invitation_id === invitationId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function listEnquiries(): Promise<EnquiryOrder[]> {
  const sb = getSupabaseAdmin();
  let rows: EnquiryOrder[] = [];
  let demos: DemoTemplate[] = [];
  let invs: CustomerInvitation[] = [];

  if (sb) {
    const [eRes, dRes, iRes] = await Promise.all([
      sb.from('enquiries_orders').select('*').order('created_at', { ascending: false }),
      sb.from('demo_templates').select('id, name, demo_code'),
      sb.from('customer_invitations').select('id, slug'),
    ]);
    if (eRes.error) throw new Error(eRes.error.message);
    rows = (eRes.data || []) as EnquiryOrder[];
    demos = (dRes.data || []) as DemoTemplate[];
    invs = (iRes.data || []) as CustomerInvitation[];
  } else {
    const db = readLocalStore();
    rows = [...db.enquiries_orders].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    demos = db.demo_templates;
    invs = db.customer_invitations;
  }

  const demoMap = new Map(demos.map((d) => [d.id, d]));
  const invMap = new Map(invs.map((i) => [i.id, i]));
  return rows.map((e) => {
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

export async function createEnquiry(input: Partial<EnquiryOrder>): Promise<EnquiryOrder> {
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

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('enquiries_orders').insert(payload).select('*').single();
    if (error) throw new Error(error.message);
    return data as EnquiryOrder;
  }

  const db = readLocalStore();
  const created: EnquiryOrder = { id: crypto.randomUUID(), ...payload };
  db.enquiries_orders.push(created);
  writeLocalStore(db);
  return created;
}

export async function updateEnquiry(id: string, input: Partial<EnquiryOrder>): Promise<EnquiryOrder> {
  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.customer_name !== undefined) patch.customer_name = String(input.customer_name).trim();
  if (input.whatsapp_number !== undefined) patch.whatsapp_number = String(input.whatsapp_number).trim();
  if (input.email !== undefined) patch.email = String(input.email);
  if (input.demo_id !== undefined) patch.demo_id = input.demo_id || null;
  if (input.event_type !== undefined) patch.event_type = String(input.event_type);
  if (input.event_date !== undefined) patch.event_date = String(input.event_date);
  if (input.quoted_price !== undefined) {
    patch.quoted_price =
      input.quoted_price === null || String(input.quoted_price) === '' ? null : Number(input.quoted_price);
  }
  if (input.payment_status !== undefined) patch.payment_status = String(input.payment_status);
  if (input.order_status !== undefined) patch.order_status = String(input.order_status);
  if (input.notes !== undefined) patch.notes = String(input.notes);
  if (input.invitation_id !== undefined) patch.invitation_id = input.invitation_id || null;

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('enquiries_orders').update(patch).eq('id', id).select('*').single();
    if (error) throw new Error(error.message);
    return data as EnquiryOrder;
  }

  const db = readLocalStore();
  const idx = db.enquiries_orders.findIndex((e) => e.id === id);
  if (idx === -1) throw new Error('Enquiry not found.');
  db.enquiries_orders[idx] = { ...db.enquiries_orders[idx], ...patch } as EnquiryOrder;
  writeLocalStore(db);
  return db.enquiries_orders[idx];
}

export async function deleteEnquiry(id: string): Promise<void> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from('enquiries_orders').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  const db = readLocalStore();
  db.enquiries_orders = db.enquiries_orders.filter((e) => e.id !== id);
  writeLocalStore(db);
}

export async function listTestimonials(includeUnpublished = false): Promise<Testimonial[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    let q = sb.from('testimonials').select('*').order('display_order', { ascending: true });
    if (!includeUnpublished) q = q.eq('is_published', true);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data || []) as Testimonial[];
  }
  return readLocalStore()
    .testimonials.filter((t) => includeUnpublished || t.is_published)
    .sort((a, b) => a.display_order - b.display_order);
}

export async function createTestimonial(input: Partial<Testimonial>): Promise<Testimonial> {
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
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('testimonials').insert(payload).select('*').single();
    if (error) throw new Error(error.message);
    return data as Testimonial;
  }
  const db = readLocalStore();
  const created: Testimonial = { id: crypto.randomUUID(), ...payload };
  db.testimonials.push(created);
  writeLocalStore(db);
  return created;
}

export async function updateTestimonial(id: string, input: Partial<Testimonial>): Promise<Testimonial> {
  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.client_name !== undefined) patch.client_name = String(input.client_name).trim();
  if (input.event_label !== undefined) patch.event_label = String(input.event_label);
  if (input.quote !== undefined) patch.quote = String(input.quote).trim();
  if (input.is_published !== undefined) patch.is_published = Boolean(input.is_published);
  if (input.display_order !== undefined) patch.display_order = Number(input.display_order);

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('testimonials').update(patch).eq('id', id).select('*').single();
    if (error) throw new Error(error.message);
    return data as Testimonial;
  }
  const db = readLocalStore();
  const idx = db.testimonials.findIndex((t) => t.id === id);
  if (idx === -1) throw new Error('Testimonial not found.');
  db.testimonials[idx] = { ...db.testimonials[idx], ...patch } as Testimonial;
  writeLocalStore(db);
  return db.testimonials[idx];
}

export async function deleteTestimonial(id: string): Promise<void> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from('testimonials').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  const db = readLocalStore();
  db.testimonials = db.testimonials.filter((t) => t.id !== id);
  writeLocalStore(db);
}

export async function listFaqs(includeUnpublished = false): Promise<FAQItem[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    let q = sb.from('faqs').select('*').order('display_order', { ascending: true });
    if (!includeUnpublished) q = q.eq('is_published', true);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data || []) as FAQItem[];
  }
  return readLocalStore()
    .faqs.filter((f) => includeUnpublished || f.is_published)
    .sort((a, b) => a.display_order - b.display_order);
}

export async function createFaq(input: Partial<FAQItem>): Promise<FAQItem> {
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
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('faqs').insert(payload).select('*').single();
    if (error) throw new Error(error.message);
    return data as FAQItem;
  }
  const db = readLocalStore();
  const created: FAQItem = { id: crypto.randomUUID(), ...payload };
  db.faqs.push(created);
  writeLocalStore(db);
  return created;
}

export async function updateFaq(id: string, input: Partial<FAQItem>): Promise<FAQItem> {
  const patch: Record<string, unknown> = { updated_at: nowIso() };
  if (input.question !== undefined) patch.question = String(input.question).trim();
  if (input.answer !== undefined) patch.answer = String(input.answer).trim();
  if (input.display_order !== undefined) patch.display_order = Number(input.display_order);
  if (input.is_published !== undefined) patch.is_published = Boolean(input.is_published);

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('faqs').update(patch).eq('id', id).select('*').single();
    if (error) throw new Error(error.message);
    return data as FAQItem;
  }
  const db = readLocalStore();
  const idx = db.faqs.findIndex((f) => f.id === id);
  if (idx === -1) throw new Error('FAQ not found.');
  db.faqs[idx] = { ...db.faqs[idx], ...patch } as FAQItem;
  writeLocalStore(db);
  return db.faqs[idx];
}

export async function deleteFaq(id: string): Promise<void> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from('faqs').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  const db = readLocalStore();
  db.faqs = db.faqs.filter((f) => f.id !== id);
  writeLocalStore(db);
}

const ALLOWED_IMAGE_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

export async function listMediaAssets(): Promise<MediaAsset[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.storage
      .from('einvite-media')
      .list('', { limit: 200, sortBy: { column: 'created_at', order: 'desc' } });
    if (error) throw new Error(error.message);
    return (data || [])
      .filter((f) => f.name && !f.name.startsWith('.'))
      .map((f) => {
        const { data: pub } = sb.storage.from('einvite-media').getPublicUrl(f.name);
        return {
          id: f.name,
          name: f.name,
          url: pub.publicUrl,
          size: Number((f.metadata as { size?: number } | null)?.size || 0),
          mime_type: String((f.metadata as { mimetype?: string } | null)?.mimetype || 'image/jpeg'),
          created_at: f.created_at || nowIso(),
        };
      });
  }
  return readLocalStore().media_assets;
}

export async function uploadMediaAsset(input: {
  filename: string;
  mimeType: string;
  dataBase64: string;
}): Promise<MediaAsset> {
  const ext = ALLOWED_IMAGE_MIMES[input.mimeType];
  if (!ext) {
    throw new Error('Unsupported file format. Please upload JPG, PNG, WebP, or AVIF images.');
  }
  const cleanBase64 = String(input.dataBase64 || '').replace(/^data:[^;]+;base64,/, '');
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (!buffer.length) throw new Error('Empty image payload.');
  if (buffer.length > 5 * 1024 * 1024) {
    throw new Error('Image exceeds the 5 MB upload limit.');
  }

  const baseName = slugifyServer(path.parse(input.filename || 'image').name).slice(0, 40) || 'asset';
  const storedName = `${baseName}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;

  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.storage.from('einvite-media').upload(storedName, buffer, {
      contentType: input.mimeType,
      upsert: false,
    });
    if (error) throw new Error(error.message);
    const { data: pub } = sb.storage.from('einvite-media').getPublicUrl(storedName);
    return {
      id: storedName,
      name: storedName,
      url: pub.publicUrl,
      size: buffer.length,
      mime_type: input.mimeType,
      created_at: nowIso(),
    };
  }

  const db = readLocalStore();
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const targetPath = path.resolve(UPLOADS_DIR, storedName);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid upload target path.');
  }
  fs.writeFileSync(targetPath, buffer);
  const asset: MediaAsset = {
    id: storedName,
    name: storedName,
    url: `/media/${storedName}`,
    size: buffer.length,
    mime_type: input.mimeType,
    created_at: nowIso(),
  };
  db.media_assets.unshift(asset);
  writeLocalStore(db);
  return asset;
}

export async function deleteMediaAsset(id: string): Promise<void> {
  const safeName = path.basename(id);
  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.storage.from('einvite-media').remove([safeName]);
    if (error) throw new Error(error.message);
    return;
  }

  const targetPath = path.resolve(UPLOADS_DIR, safeName);
  if (targetPath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(targetPath)) {
    fs.unlinkSync(targetPath);
  }
  const db = readLocalStore();
  db.media_assets = db.media_assets.filter((m) => m.id !== safeName && m.name !== safeName);
  writeLocalStore(db);
}

export async function getAdminStats(): Promise<AdminStats> {
  const [demos, categories, invitations, enquiries] = await Promise.all([
    listDemos({ includeUnpublished: true }),
    listCategories(true),
    listCustomerInvitations(true),
    listEnquiries(),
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

export function getStorageModeLabel(): string {
  return isSupabaseServerConfigured ? 'supabase' : 'local';
}
