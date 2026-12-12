export interface Env {
  ASSETS?: {
    fetch: (input: Request | string, init?: RequestInit) => Promise<Response>;
  };
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}

export interface EventContext<E = Env, P extends string = string, D = Record<string, unknown>> {
  request: Request;
  functionPath: string;
  waitUntil: (promise: Promise<unknown>) => void;
  passThroughOnException: () => void;
  next: (input?: Request | string, init?: RequestInit) => Promise<Response>;
  env: E;
  params: Record<P, string>;
  data: D;
}

export type PagesFunction<
  E = Env,
  Params extends string = string,
  Data = Record<string, unknown>,
> = (context: EventContext<E, Params, Data>) => Response | Promise<Response>;

export interface AdminUser {
  id: string;
  email: string;
  role: string;
}

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  cover_image: string;
  display_order: number;
  is_active: boolean;
  seo_title: string;
  seo_description: string;
  created_at: string;
  updated_at: string;
  demo_count?: number;
}

export interface DemoTemplateRecord {
  id: string;
  demo_code: string;
  name: string;
  slug: string;
  category_id: string;
  category_name?: string;
  category_slug?: string;
  short_description: string;
  description: string;
  cover_image: string;
  gallery_images: string[];
  preview_url: string;
  price: number | null;
  original_price: number | null;
  currency: string;
  show_price: boolean;
  is_featured: boolean;
  is_published: boolean;
  display_order: number;
  seo_title: string;
  seo_description: string;
  created_at: string;
  updated_at: string;
  sales_count?: number;
  published_invitations_count?: number;
  rsvp_count?: number;
}

export interface CustomerInvitationRecord {
  id: string;
  demo_id: string | null;
  demo_code_snapshot: string;
  customer_name?: string;
  customer_contact?: string;
  event_type: string;
  event_title: string;
  couple_or_person_names: string;
  slug: string;
  event_details: {
    event_date?: string;
    event_time?: string;
    timezone?: string;
    dress_code?: string;
    greeting_line?: string;
    invitation_message?: string;
    partner_one_name?: string;
    partner_two_name?: string;
    partner_one_parents?: string;
    partner_two_parents?: string;
    family_details?: string;
    host_names?: string;
    schedule?: Array<Record<string, unknown>>;
  };
  venue_details: {
    venue_name?: string;
    address?: string;
    city?: string;
    google_maps_url?: string;
    directions_note?: string;
  };
  gallery_images: string[];
  customization_data: {
    hero_photo?: string;
    music_url?: string;
    theme_accent?: string;
    rsvp_enabled?: boolean;
    rsvp_deadline?: string;
    rsvp_note?: string;
    music_note?: string;
    gift_note?: string;
    extra_notes?: string;
  };
  published_url: string;
  status: 'draft' | 'published' | 'archived';
  expires_at?: string | null;
  seo_title: string;
  seo_description: string;
  created_at: string;
  updated_at: string;
  demo_name?: string;
  demo_preview_url?: string;
}

export interface RSVPResponseRecord {
  id: string;
  invitation_id: string;
  guest_name: string;
  attendance: 'attending' | 'not_attending' | 'maybe';
  guest_count: number;
  message: string;
  created_at: string;
}

export interface EnquiryOrderRecord {
  id: string;
  customer_name: string;
  whatsapp_number: string;
  email: string;
  demo_id: string | null;
  demo_name?: string;
  demo_code?: string;
  event_type: string;
  event_date: string;
  quoted_price: number | null;
  payment_status: string;
  order_status: string;
  notes: string;
  invitation_id: string | null;
  invitation_slug?: string;
  created_at: string;
  updated_at: string;
}

export interface TestimonialRecord {
  id: string;
  client_name: string;
  event_label: string;
  quote: string;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface FAQRecord {
  id: string;
  question: string;
  answer: string;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface WebsiteSettingsRecord {
  id: string;
  business_name: string;
  logo_url: string;
  whatsapp_number: string;
  business_email: string;
  instagram_url: string;
  facebook_url: string;
  youtube_url: string;
  pinterest_url: string;
  custom_social_links: Array<{ id: string; platform: string; url: string }>;
  homepage_content: {
    hero_headline: string;
    hero_description: string;
    hero_primary_cta: string;
    hero_secondary_cta: string;
    hero_image: string;
    experience_headline: string;
    experience_description: string;
    experience_image: string;
    social_headline: string;
    social_description: string;
  };
  footer_content: {
    tagline: string;
    copyright: string;
  };
  seo_defaults: {
    site_title: string;
    site_description: string;
    canonical_domain: string;
    og_image: string;
  };
  updated_at: string;
}

export interface MediaAssetRecord {
  id: string;
  name: string;
  url: string;
  size: number;
  mime_type: string;
  created_at: string;
}

export interface AdminStatsRecord {
  total_demos: number;
  active_demos: number;
  draft_demos: number;
  featured_demos: number;
  total_categories: number;
  active_categories: number;
  published_invitations: number;
  total_invitations: number;
  pending_enquiries: number;
  total_enquiries: number;
}
