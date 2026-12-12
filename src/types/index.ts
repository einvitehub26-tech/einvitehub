export interface Category {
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

export interface DemoTemplate {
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

export interface ScheduleEventItem {
  id: string;
  title: string;
  date: string;
  time: string;
  venue: string;
  description?: string;
}

export interface InvitationEventDetails {
  event_date: string;
  event_time: string;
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
  schedule?: ScheduleEventItem[];
}

export interface InvitationVenueDetails {
  venue_name: string;
  address: string;
  city?: string;
  google_maps_url: string;
  directions_note?: string;
}

export interface InvitationCustomizationData {
  hero_photo?: string;
  music_url?: string;
  theme_accent?: string;
  rsvp_enabled: boolean;
  rsvp_deadline?: string;
  rsvp_note?: string;
  music_note?: string;
  gift_note?: string;
  extra_notes?: string;
}

export type InvitationStatus = 'draft' | 'published' | 'archived';

export interface CustomerInvitation {
  id: string;
  demo_id: string | null;
  demo_code_snapshot: string;
  customer_name?: string;
  customer_contact?: string;
  event_type: string;
  event_title: string;
  couple_or_person_names: string;
  slug: string;
  event_details: InvitationEventDetails;
  venue_details: InvitationVenueDetails;
  gallery_images: string[];
  customization_data: InvitationCustomizationData;
  published_url: string;
  status: InvitationStatus;
  expires_at?: string | null;
  seo_title: string;
  seo_description: string;
  created_at: string;
  updated_at: string;
  demo_name?: string;
  demo_preview_url?: string;
}

export interface RSVPResponse {
  id: string;
  invitation_id: string;
  guest_name: string;
  attendance: 'attending' | 'not_attending' | 'maybe';
  guest_count: number;
  message: string;
  created_at: string;
}

export const ORDER_STATUSES = [
  'New Enquiry',
  'Discussion',
  'Awaiting Payment',
  'Payment Confirmed',
  'Customization in Progress',
  'Ready for Review',
  'Delivered',
  'Completed',
  'Cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ['Unpaid', 'Partial / Deposit Paid', 'Paid in Full', 'Refunded'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export interface EnquiryOrder {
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

export interface Testimonial {
  id: string;
  client_name: string;
  event_label: string;
  quote: string;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomSocialLink {
  id: string;
  platform: string;
  url: string;
}

export interface HomepageContent {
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
}

export interface FooterContent {
  tagline: string;
  copyright: string;
}

export interface SEODefaults {
  site_title: string;
  site_description: string;
  canonical_domain: string;
  og_image: string;
}

export interface WebsiteSettings {
  id: string;
  business_name: string;
  logo_url: string;
  whatsapp_number: string;
  business_email: string;
  instagram_url: string;
  facebook_url: string;
  youtube_url: string;
  pinterest_url: string;
  custom_social_links: CustomSocialLink[];
  homepage_content: HomepageContent;
  footer_content: FooterContent;
  seo_defaults: SEODefaults;
  updated_at: string;
}

export interface MediaAsset {
  id: string;
  name: string;
  url: string;
  size: number;
  mime_type: string;
  created_at: string;
}

export interface AdminStats {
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
