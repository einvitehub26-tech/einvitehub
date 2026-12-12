import { getBrowserSupabase, isSupabaseConfiguredInBrowser } from './supabase';
import { SEED_CATEGORIES, SEED_DEMOS, SEED_FAQS, SEED_SETTINGS } from './seedFallback';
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
} from '../types';

async function getEffectiveToken(): Promise<string | null> {
  const sb = getBrowserSupabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session?.access_token || null;
}

async function apiFetch<T>(url: string, init: RequestInit = {}, auth = false): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (auth) {
    const token = await getEffectiveToken();
    if (!token) {
      throw new Error('Administrator sign-in required.');
    }
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(url, { ...init, headers });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`API unavailable (${res.status})`);
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export interface BootstrapPayload {
  settings: WebsiteSettings;
  categories: Category[];
  featuredDemos: DemoTemplate[];
  testimonials: Testimonial[];
  faqs: FAQItem[];
}

export async function fetchBootstrap(): Promise<BootstrapPayload> {
  try {
    return await apiFetch<BootstrapPayload>('/api/public/bootstrap');
  } catch (err) {
    const sb = getBrowserSupabase();
    if (!sb) {
      return {
        settings: SEED_SETTINGS,
        categories: SEED_CATEGORIES,
        featuredDemos: SEED_DEMOS.filter((d) => d.is_featured),
        testimonials: [],
        faqs: SEED_FAQS,
      };
    }
    const [settingsRes, catRes, demoRes, testRes, faqRes] = await Promise.all([
      sb.from('website_settings').select('*').eq('id', 'default').maybeSingle(),
      sb.from('categories').select('*').eq('is_active', true).order('display_order'),
      sb
        .from('demo_templates')
        .select('*')
        .eq('is_published', true)
        .eq('is_featured', true)
        .order('display_order'),
      sb.from('testimonials').select('*').eq('is_published', true).order('display_order'),
      sb.from('faqs').select('*').eq('is_published', true).order('display_order'),
    ]);
    if (settingsRes.error && catRes.error && demoRes.error) {
      throw err;
    }
    const categories = (catRes.data || []) as Category[];
    const catMap = new Map(categories.map((c) => [c.id, c]));
    const featuredDemos = ((demoRes.data || []) as DemoTemplate[]).map((d) => ({
      ...d,
      gallery_images: Array.isArray(d.gallery_images) ? d.gallery_images : [],
      category_name: catMap.get(d.category_id)?.name || 'Other Celebrations',
      category_slug: catMap.get(d.category_id)?.slug || 'other-celebrations',
    }));
    return {
      settings: (settingsRes.data as WebsiteSettings) || SEED_SETTINGS,
      categories,
      featuredDemos,
      testimonials: (testRes.data || []) as Testimonial[],
      faqs: (faqRes.data || []) as FAQItem[],
    };
  }
}

export async function fetchPublicDemos(params: {
  category?: string;
  search?: string;
  featured?: boolean;
  sort?: string;
}): Promise<DemoTemplate[]> {
  const qs = new URLSearchParams();
  if (params.category && params.category !== 'all') qs.set('category', params.category);
  if (params.search) qs.set('search', params.search);
  if (params.featured) qs.set('featured', 'true');
  if (params.sort) qs.set('sort', params.sort);
  try {
    const data = await apiFetch<{ demos: DemoTemplate[] }>(`/api/public/demos?${qs.toString()}`);
    return data.demos;
  } catch (err) {
    const sb = getBrowserSupabase();
    let list: DemoTemplate[] = [];
    if (!sb) {
      list = [...SEED_DEMOS];
    } else {
      const [demoRes, catRes] = await Promise.all([
        sb.from('demo_templates').select('*').eq('is_published', true).order('display_order'),
        sb.from('categories').select('*').eq('is_active', true),
      ]);
      if (demoRes.error) throw err;
      const catMap = new Map(((catRes.data || []) as Category[]).map((c) => [c.id, c]));
      list = ((demoRes.data || []) as DemoTemplate[])
        .filter((d) => !d.category_id || catMap.has(d.category_id))
        .map((d) => ({
          ...d,
          gallery_images: Array.isArray(d.gallery_images) ? d.gallery_images : [],
          category_name: catMap.get(d.category_id)?.name,
          category_slug: catMap.get(d.category_id)?.slug,
        }));
    }
    if (params.category && params.category !== 'all') {
      list = list.filter((d) => d.category_slug === params.category);
    }
    if (params.featured) list = list.filter((d) => d.is_featured);
    if (params.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.demo_code.toLowerCase().includes(q) ||
          d.short_description.toLowerCase().includes(q)
      );
    }
    if (params.sort === 'newest') {
      list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    } else if (params.sort === 'price_asc') {
      list.sort((a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER));
    } else if (params.sort === 'price_desc') {
      list.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    }
    return list;
  }
}

export async function fetchPublicDemoBySlug(slug: string): Promise<DemoTemplate> {
  try {
    const data = await apiFetch<{ demo: DemoTemplate }>(`/api/public/demos/${encodeURIComponent(slug)}`);
    return data.demo;
  } catch (err) {
    const sb = getBrowserSupabase();
    if (!sb) {
      const key = slug.trim().toLowerCase();
      const found = SEED_DEMOS.find(
        (d) => d.slug.toLowerCase() === key || d.demo_code.toLowerCase() === key || d.id === slug
      );
      if (found) return found;
      throw new Error('Invitation design not found.');
    }
    const { data, error } = await sb
      .from('demo_templates')
      .select('*')
      .eq('is_published', true)
      .or(`slug.eq.${slug},demo_code.ilike.${slug}`)
      .maybeSingle();
    if (error || !data) throw err instanceof Error ? err : new Error('Invitation design not found.');
    const { data: cat } = await sb.from('categories').select('name, slug').eq('id', data.category_id).maybeSingle();
    return {
      ...(data as DemoTemplate),
      gallery_images: Array.isArray(data.gallery_images) ? data.gallery_images : [],
      category_name: cat?.name,
      category_slug: cat?.slug,
    };
  }
}

export async function fetchPublicInvitation(slug: string): Promise<CustomerInvitation> {
  try {
    const data = await apiFetch<{ invitation: CustomerInvitation }>(
      `/api/public/invitations/${encodeURIComponent(slug)}`
    );
    return data.invitation;
  } catch (err) {
    const sb = getBrowserSupabase();
    if (!sb) throw err;
    const { data, error } = await sb
      .from('public_customer_invitations')
      .select('*')
      .eq('slug', slug.trim().toLowerCase())
      .maybeSingle();
    if (error || !data) throw new Error('Invitation not found.');
    return data as CustomerInvitation;
  }
}

export async function submitGuestRsvp(
  invitationId: string,
  payload: {
    guest_name: string;
    attendance: 'attending' | 'not_attending' | 'maybe';
    guest_count: number;
    message?: string;
  }
): Promise<{ rsvp: RSVPResponse; whatsapp_url?: string | null }> {
  try {
    const data = await apiFetch<{ rsvp: RSVPResponse; whatsapp_url?: string | null }>(
      `/api/public/invitations/${encodeURIComponent(invitationId)}/rsvp`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    return {
      rsvp: data.rsvp,
      whatsapp_url: data.whatsapp_url || null,
    };
  } catch (err) {
    const sb = getBrowserSupabase();
    if (!sb) throw err;
    const id = crypto.randomUUID();
    const created_at = new Date().toISOString();
    // Anon RLS allows INSERT on rsvp_responses without SELECT.
    const { error } = await sb.from('rsvp_responses').insert({
      id,
      invitation_id: invitationId,
      guest_name: payload.guest_name,
      attendance: payload.attendance,
      guest_count: payload.guest_count,
      message: payload.message || '',
      created_at,
    });
    if (error) throw new Error(error.message);
    return {
      rsvp: {
        id,
        invitation_id: invitationId,
        guest_name: payload.guest_name,
        attendance: payload.attendance,
        guest_count: payload.guest_count,
        message: payload.message || '',
        created_at,
      },
      whatsapp_url: null,
    };
  }
}

// ============================================================================
// ADMIN AUTH & DATA API (Supabase Auth + Verified Cloudflare Pages Functions)
// ============================================================================
export interface AuthStatus {
  mode: 'supabase';
  supabasePublicConfigured: boolean;
  supabaseServerConfigured: boolean;
}

export async function fetchAuthStatus(): Promise<AuthStatus> {
  try {
    const remote = await apiFetch<AuthStatus>('/api/admin/auth/status');
    return {
      mode: 'supabase',
      supabasePublicConfigured: isSupabaseConfiguredInBrowser && remote.supabasePublicConfigured,
      supabaseServerConfigured: remote.supabaseServerConfigured,
    };
  } catch {
    return {
      mode: 'supabase',
      supabasePublicConfigured: isSupabaseConfiguredInBrowser,
      supabaseServerConfigured: false,
    };
  }
}

export async function loginAdmin(email: string, password: string) {
  const sb = getBrowserSupabase();
  if (!sb) {
    throw new Error(
      'Supabase client environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) are not configured.'
    );
  }
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  if (!data.session?.access_token) throw new Error('No authentication session returned.');
  return apiFetch<{ user: { id: string; email: string; role: string }; mode: string }>(
    '/api/admin/auth/me',
    {},
    true
  );
}

export async function verifyAdminSession() {
  return apiFetch<{ user: { id: string; email: string; role: string }; mode: string }>(
    '/api/admin/auth/me',
    {},
    true
  );
}

export async function logoutAdmin() {
  const sb = getBrowserSupabase();
  if (sb) {
    await sb.auth.signOut();
  }
}

export const adminApi = {
  getStats: () => apiFetch<{ stats: AdminStats }>('/api/admin/stats', {}, true),

  getCategories: () => apiFetch<{ categories: Category[] }>('/api/admin/categories', {}, true),
  createCategory: (body: Partial<Category>) =>
    apiFetch<{ category: Category }>(
      '/api/admin/categories',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),
  updateCategory: (id: string, body: Partial<Category>) =>
    apiFetch<{ category: Category }>(
      `/api/admin/categories/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(body) },
      true
    ),
  deleteCategory: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  getDemos: () => apiFetch<{ demos: DemoTemplate[] }>('/api/admin/demos', {}, true),
  createDemo: (body: Partial<DemoTemplate>) =>
    apiFetch<{ demo: DemoTemplate }>(
      '/api/admin/demos',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),
  updateDemo: (id: string, body: Partial<DemoTemplate>) =>
    apiFetch<{ demo: DemoTemplate }>(
      `/api/admin/demos/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(body) },
      true
    ),
  deleteDemo: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/admin/demos/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  getInvitations: () =>
    apiFetch<{ invitations: CustomerInvitation[] }>('/api/admin/invitations', {}, true),
  checkInvitationSlug: (slug: string, excludeId?: string) => {
    const qs = new URLSearchParams({ slug });
    if (excludeId) qs.set('excludeId', excludeId);
    return apiFetch<{ available: boolean; suggestions: string[] }>(
      `/api/admin/invitations/check-slug?${qs.toString()}`,
      {},
      true
    );
  },
  createInvitation: (body: Partial<CustomerInvitation>) =>
    apiFetch<{ invitation: CustomerInvitation }>(
      '/api/admin/invitations',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),
  updateInvitation: (id: string, body: Partial<CustomerInvitation>) =>
    apiFetch<{ invitation: CustomerInvitation }>(
      `/api/admin/invitations/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(body) },
      true
    ),
  deleteInvitation: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/admin/invitations/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),
  getInvitationRsvps: (id: string) =>
    apiFetch<{ rsvps: RSVPResponse[] }>(
      `/api/admin/invitations/${encodeURIComponent(id)}/rsvps`,
      {},
      true
    ),

  getEnquiries: () => apiFetch<{ enquiries: EnquiryOrder[] }>('/api/admin/enquiries', {}, true),
  createEnquiry: (body: Partial<EnquiryOrder>) =>
    apiFetch<{ enquiry: EnquiryOrder }>(
      '/api/admin/enquiries',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),
  updateEnquiry: (id: string, body: Partial<EnquiryOrder>) =>
    apiFetch<{ enquiry: EnquiryOrder }>(
      `/api/admin/enquiries/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(body) },
      true
    ),
  deleteEnquiry: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/admin/enquiries/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  getTestimonials: () =>
    apiFetch<{ testimonials: Testimonial[] }>('/api/admin/testimonials', {}, true),
  createTestimonial: (body: Partial<Testimonial>) =>
    apiFetch<{ testimonial: Testimonial }>(
      '/api/admin/testimonials',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),
  updateTestimonial: (id: string, body: Partial<Testimonial>) =>
    apiFetch<{ testimonial: Testimonial }>(
      `/api/admin/testimonials/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(body) },
      true
    ),
  deleteTestimonial: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/admin/testimonials/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  getFaqs: () => apiFetch<{ faqs: FAQItem[] }>('/api/admin/faqs', {}, true),
  createFaq: (body: Partial<FAQItem>) =>
    apiFetch<{ faq: FAQItem }>(
      '/api/admin/faqs',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),
  updateFaq: (id: string, body: Partial<FAQItem>) =>
    apiFetch<{ faq: FAQItem }>(
      `/api/admin/faqs/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(body) },
      true
    ),
  deleteFaq: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/admin/faqs/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  getSettings: () => apiFetch<{ settings: WebsiteSettings }>('/api/admin/settings', {}, true),
  updateSettings: (body: Partial<WebsiteSettings>) =>
    apiFetch<{ settings: WebsiteSettings }>(
      '/api/admin/settings',
      { method: 'PUT', body: JSON.stringify(body) },
      true
    ),

  getMedia: () => apiFetch<{ assets: MediaAsset[] }>('/api/admin/media', {}, true),
  uploadMediaFile: async (file: File): Promise<MediaAsset> => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    if (!allowed.includes(file.type)) {
      throw new Error('Please upload a JPG, PNG, WebP, or AVIF image.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Image must be smaller than 5 MB.');
    }
    const dataBase64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });
    const res = await apiFetch<{ asset: MediaAsset }>(
      '/api/admin/media/upload',
      {
        method: 'POST',
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          dataBase64,
        }),
      },
      true
    );
    return res.asset;
  },
  uploadAudioFile: async (file: File): Promise<MediaAsset> => {
    const isMp3Name = file.name.toLowerCase().endsWith('.mp3');
    const isMp3Mime = !file.type || ['audio/mpeg', 'audio/mp3'].includes(file.type.toLowerCase());
    if (!isMp3Name || !isMp3Mime) {
      throw new Error('Please upload a valid .mp3 audio file.');
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('MP3 file must be 10 MB or smaller.');
    }
    const res = await apiFetch<{ asset: MediaAsset }>(
      '/api/admin/media/upload',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'audio/mpeg',
          'X-File-Name': encodeURIComponent(file.name),
        },
        body: file,
      },
      true
    );
    return res.asset;
  },
  deleteMedia: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/admin/media/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),
};
