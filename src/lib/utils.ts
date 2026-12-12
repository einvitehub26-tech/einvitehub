import type { DemoTemplate, WebsiteSettings } from '../types';

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function sanitizeExternalUrl(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function normalizeWhatsAppDigits(raw: string | undefined | null): string {
  if (!raw) return '';
  return raw.replace(/[^\d]/g, '');
}

export function buildWhatsAppUrl(rawPhone: string | undefined | null, message: string): string | null {
  const digits = normalizeWhatsAppDigits(rawPhone);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildDemoWhatsAppMessage(
  demo: Pick<DemoTemplate, 'name' | 'demo_code' | 'slug' | 'category_name'>,
  canonicalDomain = 'https://einvitehub.com',
  customization?: { celebrantNames?: string; eventDate?: string; notes?: string }
): string {
  const baseUrl = canonicalDomain.replace(/\/+$/, '');
  const demoLink = `${baseUrl}/demo/${demo.slug}`;
  const lines = [
    'Hello E-Invite Hub!',
    '',
    'I would like to personalize this invitation design.',
    '',
    `Demo Name: ${demo.name}`,
    `Demo ID: ${demo.demo_code}`,
    `Category: ${demo.category_name || 'Digital Invitation'}`,
  ];

  if (customization?.celebrantNames?.trim()) {
    lines.push(`Names for Invitation: ${customization.celebrantNames.trim()}`);
  }
  if (customization?.eventDate?.trim()) {
    lines.push(`Celebration Date: ${formatEventDate(customization.eventDate.trim())}`);
  }
  if (customization?.notes?.trim()) {
    lines.push(`Customization Notes: ${customization.notes.trim()}`);
  }

  lines.push(
    `Demo Link: ${demoLink}`,
    'Hosting Plan: Hosted & available for 1 year (link expires after 1 year)',
    '',
    'Please share the pricing and next steps to personalize this invitation.',
    '',
    'Thank you!'
  );

  return lines.join('\n');
}

export function buildGeneralWhatsAppMessage(context?: string): string {
  if (context) {
    return `Hello E-Invite Hub!\n\n${context}\n\nPlease share more details about your personalized digital invitations.`;
  }
  return 'Hello E-Invite Hub!\n\nI would like to enquire about personalizing a digital invitation for my upcoming celebration. Please share your available designs and process.';
}

export function formatPrice(amount: number | null | undefined, currency = 'USD'): string {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return '';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      maximumFractionDigits: Number(amount) % 1 === 0 ? 0 : 2,
    }).format(Number(amount));
  } catch {
    return `$${Number(amount).toFixed(0)}`;
  }
}

export function getDiscountPercent(
  price: number | null | undefined,
  originalPrice: number | null | undefined
): number {
  if (
    price === null ||
    price === undefined ||
    originalPrice === null ||
    originalPrice === undefined
  ) {
    return 0;
  }
  const p = Number(price);
  const orig = Number(originalPrice);
  if (!Number.isFinite(p) || !Number.isFinite(orig) || orig <= 0 || p < 0 || orig <= p) {
    return 0;
  }
  return Math.round(((orig - p) / orig) * 100);
}

export function formatEventDate(dateStr: string | undefined | null): string {
  if (!dateStr) return '';
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  const parsed = isoMatch
    ? new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]))
    : new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatEventTime(timeStr: string | undefined | null): string {
  if (!timeStr) return '';
  const trimmed = timeStr.trim();
  const match = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (!match) return trimmed;
  let hour = Number(match[1]);
  const minute = match[2];
  if (Number.isNaN(hour) || hour < 0 || hour > 23) return trimmed;
  const period = hour >= 12 ? 'PM' : 'AM';
  hour = hour % 12 || 12;
  return `${hour}:${minute} ${period}`;
}

export function toTimeInputValue(timeStr: string | undefined | null): string {
  if (!timeStr) return '';
  const trimmed = timeStr.trim();
  const match24 = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (match24) {
    const h = Number(match24[1]);
    const m = Number(match24[2]);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
  }
  const match12 = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(trimmed);
  if (match12) {
    let h = Number(match12[1]);
    const m = Number(match12[2]);
    const period = match12[3].toUpperCase();
    if (period === 'PM' && h < 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
  }
  return '';
}

const INVITE_CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

export function generateInvitationCode(length = 6): string {
  const chars = INVITE_CODE_ALPHABET;
  let out = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint8Array(length);
    crypto.getRandomValues(buf);
    for (let i = 0; i < length; i++) {
      out += chars[buf[i] % chars.length];
    }
    return out;
  }
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function splitInvitationSlug(slug: string): { names: string; code: string } {
  const clean = String(slug || '').trim().toLowerCase();
  const lastHyphen = clean.lastIndexOf('-');
  if (lastHyphen > 0 && lastHyphen < clean.length - 1) {
    return {
      names: clean.slice(0, lastHyphen),
      code: clean.slice(lastHyphen + 1),
    };
  }
  return {
    names: clean || 'invitation',
    code: 'invite',
  };
}

export function getPublicSiteOrigin(settings?: Partial<WebsiteSettings>): string {
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin;
  }
  return settings?.seo_defaults?.canonical_domain?.replace(/\/+$/, '') || 'https://einvitehub.com';
}

export function buildCustomerInvitationPath(slug: string): string {
  const { names, code } = splitInvitationSlug(slug);
  return `/i/${encodeURIComponent(names)}/${encodeURIComponent(code)}`;
}

export function syncFavicon(logoUrl: string | undefined | null): void {
  if (typeof document === 'undefined') return;
  const href = sanitizeExternalUrl(logoUrl) || '/favicon.svg';
  const rels = ['icon', 'shortcut icon', 'apple-touch-icon'];
  for (const rel of rels) {
    let link = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.rel = rel;
      document.head.appendChild(link);
    }
    if (link.getAttribute('href') !== href) {
      link.href = href;
    }
  }
}

