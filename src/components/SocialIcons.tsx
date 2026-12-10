import { Globe, Instagram, Facebook, Youtube, MessageCircle } from 'lucide-react';
import { sanitizeExternalUrl, buildWhatsAppUrl, buildGeneralWhatsAppMessage } from '../lib/utils';
import type { WebsiteSettings } from '../types';

export function PinterestIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.017 2C6.486 2 2 6.486 2 12.017c0 4.242 2.643 7.865 6.374 9.327-.088-.792-.167-2.008.035-2.872.182-.78 1.174-4.974 1.174-4.974s-.3-.6-.3-1.486c0-1.391.806-2.43 1.81-2.43.854 0 1.266.641 1.266 1.409 0 .858-.546 2.142-.828 3.332-.236.996.499 1.808 1.481 1.808 1.778 0 3.144-1.875 3.144-4.581 0-2.395-1.72-4.071-4.178-4.071-2.846 0-4.517 2.135-4.517 4.342 0 .86.331 1.782.744 2.283a.3.3 0 0 1 .069.288c-.075.314-.245.996-.278 1.135-.044.183-.146.222-.337.134-1.258-.585-2.044-2.422-2.044-3.899 0-3.175 2.307-6.091 6.652-6.091 3.492 0 6.206 2.488 6.206 5.812 0 3.468-2.186 6.26-5.221 6.26-1.019 0-1.978-.53-2.306-1.156l-.627 2.39c-.227.875-.84 1.972-1.25 2.642.941.291 1.94.448 2.976.448 5.531 0 10.017-4.486 10.017-10.017C22.034 6.486 17.548 2 12.017 2Z" />
    </svg>
  );
}

interface SocialLinksBarProps {
  settings: WebsiteSettings;
  variant?: 'light' | 'dark';
  showLabels?: boolean;
}

export function SocialLinksBar({
  settings,
  variant = 'light',
  showLabels = false,
}: SocialLinksBarProps) {
  const waHref = buildWhatsAppUrl(settings.whatsapp_number, buildGeneralWhatsAppMessage());
  const igHref = sanitizeExternalUrl(settings.instagram_url);
  const fbHref = sanitizeExternalUrl(settings.facebook_url);
  const ytHref = sanitizeExternalUrl(settings.youtube_url);
  const pinHref = sanitizeExternalUrl(settings.pinterest_url);

  const items: Array<{ label: string; href: string | null; icon: React.ReactNode }> = [
    { label: 'Instagram', href: igHref || null, icon: <Instagram className="w-4 h-4" /> },
    { label: 'Facebook', href: fbHref || null, icon: <Facebook className="w-4 h-4" /> },
    { label: 'WhatsApp', href: waHref, icon: <MessageCircle className="w-4 h-4" /> },
    { label: 'YouTube', href: ytHref || null, icon: <Youtube className="w-4 h-4" /> },
    { label: 'Pinterest', href: pinHref || null, icon: <PinterestIcon className="w-4 h-4" /> },
    ...(settings.custom_social_links || [])
      .map((c) => ({
        label: c.platform,
        href: sanitizeExternalUrl(c.url) || null,
        icon: <Globe className="w-4 h-4" />,
      }))
      .filter((c) => Boolean(c.href)),
  ];

  const activeItems = items.filter((item) => Boolean(item.href));

  if (activeItems.length === 0) {
    return null;
  }

  const baseStyle =
    variant === 'dark'
      ? 'border-white/15 text-[#D8CFC6] hover:text-[#FAF6F0] hover:border-[#C9A86A] hover:bg-white/5'
      : 'border-[#E7DEC9] text-[#2A2421] hover:border-[#5C1E2E] hover:text-[#5C1E2E] bg-white';

  return (
    <div className="flex flex-wrap items-center gap-3">
      {activeItems.map((item) => (
        <a
          key={item.label}
          href={item.href!}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Follow E-Invite Hub on ${item.label}`}
          className={`inline-flex items-center gap-2 border rounded-md transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5C1E2E] ${
            showLabels ? 'px-4 py-2.5 text-sm font-medium' : 'p-2.5'
          } ${baseStyle}`}
        >
          {item.icon}
          {showLabels && <span>{item.label}</span>}
        </a>
      ))}
    </div>
  );
}
