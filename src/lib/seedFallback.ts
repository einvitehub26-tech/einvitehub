import type { Category, DemoTemplate, FAQItem, WebsiteSettings } from '../types';

const SEED_TS = '2026-01-01T00:00:00.000Z';

export const SEED_CATEGORIES: Category[] = [
  {
    id: 'cat-wedding',
    name: 'Wedding Invitations',
    slug: 'wedding-invitations',
    description:
      'Timeless digital wedding suites featuring multi-event schedules, venue directions, galleries, and guest RSVPs.',
    cover_image: '',
    display_order: 1,
    is_active: true,
    seo_title: 'Wedding Digital Invitations | E-Invite Hub',
    seo_description: 'Explore bespoke digital wedding invitations personalized for your celebration.',
    created_at: SEED_TS,
    updated_at: SEED_TS,
    demo_count: 1,
  },
  {
    id: 'cat-nikah',
    name: 'Muslim / Nikah Invitations',
    slug: 'muslim-nikah-invitations',
    description:
      'Graceful Nikah, Walima, and Mehndi digital invitations crafted with traditional elegance and modern polish.',
    cover_image: '',
    display_order: 2,
    is_active: true,
    seo_title: 'Muslim & Nikah Digital Invitations | E-Invite Hub',
    seo_description: 'Browse refined Muslim and Nikah digital invitation designs.',
    created_at: SEED_TS,
    updated_at: SEED_TS,
    demo_count: 0,
  },
  {
    id: 'cat-engagement',
    name: 'Engagement Invitations',
    slug: 'engagement-invitations',
    description:
      'Celebrate your ring ceremony and engagement milestone with an interactive link guests can open anywhere.',
    cover_image: '',
    display_order: 3,
    is_active: true,
    seo_title: 'Engagement Digital Invitations | E-Invite Hub',
    seo_description: 'Personalized digital engagement invitations for your milestone celebration.',
    created_at: SEED_TS,
    updated_at: SEED_TS,
    demo_count: 0,
  },
  {
    id: 'cat-birthday',
    name: 'Birthday Invitations',
    slug: 'birthday-invitations',
    description:
      'Curated birthday invitation experiences for milestone years, intimate dinners, and grand celebrations.',
    cover_image: '',
    display_order: 4,
    is_active: true,
    seo_title: 'Birthday Digital Invitations | E-Invite Hub',
    seo_description: 'Discover stylish digital birthday invitations customized by our studio.',
    created_at: SEED_TS,
    updated_at: SEED_TS,
    demo_count: 0,
  },
  {
    id: 'cat-anniversary',
    name: 'Anniversary Invitations',
    slug: 'anniversary-invitations',
    description:
      'Honour years together with bespoke anniversary invitation pages featuring photo memories and event timelines.',
    cover_image: '',
    display_order: 5,
    is_active: true,
    seo_title: 'Anniversary Digital Invitations | E-Invite Hub',
    seo_description: 'Bespoke digital anniversary invitations personalized for your celebration.',
    created_at: SEED_TS,
    updated_at: SEED_TS,
    demo_count: 0,
  },
  {
    id: 'cat-baby-shower',
    name: 'Baby Shower Invitations',
    slug: 'baby-shower-invitations',
    description: 'Warm, joyful digital baby shower invitations with effortless RSVP and venue details.',
    cover_image: '',
    display_order: 6,
    is_active: true,
    seo_title: 'Baby Shower Digital Invitations | E-Invite Hub',
    seo_description: 'Explore charming digital baby shower invitations crafted with care.',
    created_at: SEED_TS,
    updated_at: SEED_TS,
    demo_count: 0,
  },
  {
    id: 'cat-housewarming',
    name: 'Housewarming Invitations',
    slug: 'housewarming-invitations',
    description:
      'Welcome friends and family to your new home with a clean, interactive Griha Pravesh or housewarming invite.',
    cover_image: '',
    display_order: 7,
    is_active: true,
    seo_title: 'Housewarming Digital Invitations | E-Invite Hub',
    seo_description: 'Personalized housewarming and Griha Pravesh digital invitations.',
    created_at: SEED_TS,
    updated_at: SEED_TS,
    demo_count: 0,
  },
  {
    id: 'cat-save-the-date',
    name: 'Save the Date',
    slug: 'save-the-date',
    description:
      'Announce your upcoming celebration early with an interactive countdown and calendar-ready Save the Date.',
    cover_image: '',
    display_order: 8,
    is_active: true,
    seo_title: 'Digital Save the Date Cards | E-Invite Hub',
    seo_description: 'Share your upcoming celebration date through one elegant digital link.',
    created_at: SEED_TS,
    updated_at: SEED_TS,
    demo_count: 0,
  },
  {
    id: 'cat-other',
    name: 'Other Celebrations',
    slug: 'other-celebrations',
    description: 'Naming ceremonies, graduations, family gatherings, and custom celebratory occasions.',
    cover_image: '',
    display_order: 9,
    is_active: true,
    seo_title: 'Special Celebration Digital Invitations | E-Invite Hub',
    seo_description: 'Custom digital invitations for every meaningful gathering.',
    created_at: SEED_TS,
    updated_at: SEED_TS,
    demo_count: 0,
  },
];

export const SEED_DEMOS: DemoTemplate[] = [
  {
    id: 'demo-wed001',
    demo_code: 'WED001',
    name: 'Royal Ivory Heritage',
    slug: 'royal-ivory-heritage-wed001',
    category_id: 'cat-wedding',
    category_name: 'Wedding Invitations',
    category_slug: 'wedding-invitations',
    short_description:
      'An heirloom-inspired digital wedding suite with animated seal opening, multi-ceremony schedule, venue maps, and guest RSVP.',
    description:
      'Royal Ivory Heritage pairs warm parchment tones and refined serif typography with an interactive envelope reveal, full wedding itinerary, Google Maps directions, photo gallery, and guest RSVP. Personalized by our studio and hosted on your dedicated shareable link for 1 full year.',
    cover_image: '/src/assets/images/hero_einvite_showcase_1796870454622.webp',
    gallery_images: ['/src/assets/images/experience_mobile_invite_1796870456653.webp'],
    preview_url: '/live-demo/royal-ivory-heritage-wed001',
    price: null,
    original_price: null,
    currency: 'USD',
    show_price: false,
    is_featured: true,
    is_published: true,
    display_order: 1,
    seo_title: 'Royal Ivory Heritage (WED001) — Wedding Invitation Demo | E-Invite Hub',
    seo_description:
      'Experience the Royal Ivory Heritage interactive wedding invitation demo, personalized by E-Invite Hub and hosted for 1 year.',
    created_at: SEED_TS,
    updated_at: SEED_TS,
  },
];

export const SEED_FAQS: FAQItem[] = [
  {
    id: 'faq-1',
    question: 'How does the personalization process work at E-Invite Hub?',
    answer:
      'Browse our curated demo invitations and experience them live. Once you find a design you love, click "Personalize This Design" to connect with our team on WhatsApp. After confirming pricing and details, simply send us your names, photographs, dates, ceremony schedule, and venue links—we handle every customization for you.',
    display_order: 1,
    is_published: true,
    created_at: SEED_TS,
    updated_at: SEED_TS,
  },
  {
    id: 'faq-2',
    question: 'Do I need to design or edit the invitation myself?',
    answer:
      'No. E-Invite Hub is a full-service personalization studio rather than a DIY template tool. Our designers craft and polish your personalized invitation so typography, photographs, animations, and mobile layout look effortless before delivery.',
    display_order: 2,
    is_published: true,
    created_at: SEED_TS,
    updated_at: SEED_TS,
  },
  {
    id: 'faq-3',
    question: 'How will I receive and share my finalized invitation?',
    answer:
      'Once your invitation is finalized and approved, we publish it under a dedicated, shareable URL (for example, einvitehub.com/invite/couple-names/design-id) that you can forward directly via WhatsApp, SMS, email, or social media.',
    display_order: 3,
    is_published: true,
    created_at: SEED_TS,
    updated_at: SEED_TS,
  },
  {
    id: 'faq-4',
    question: 'Will my guests need to install an app or sign in to view the invite?',
    answer:
      'Never. Every invitation opens smoothly in any mobile or desktop browser with fast loading, clear typography, Google Maps venue directions, and optional interactive RSVP.',
    display_order: 4,
    is_published: true,
    created_at: SEED_TS,
    updated_at: SEED_TS,
  },
  {
    id: 'faq-5',
    question: 'Can details like timings or venues be updated after publishing?',
    answer:
      'Yes. Simply message our team on WhatsApp with any schedule, venue, or detail updates, and we update your live invitation link without changing the URL you already shared with guests.',
    display_order: 5,
    is_published: true,
    created_at: SEED_TS,
    updated_at: SEED_TS,
  },
  {
    id: 'faq-6',
    question: 'How long is my personalized invitation hosted and available?',
    answer:
      'Every personalized invitation link is hosted by E-Invite Hub and remains live and accessible for 1 full year from publication, after which the link expires. If you wish to keep your invitation online beyond 1 year, simply message our team on WhatsApp to extend hosting.',
    display_order: 6,
    is_published: true,
    created_at: SEED_TS,
    updated_at: SEED_TS,
  },
];

export const SEED_SETTINGS: WebsiteSettings = {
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
  updated_at: SEED_TS,
};
