import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';
import { SocialLinksBar } from './SocialIcons';
import type { Category, WebsiteSettings } from '../types';
import { buildGeneralWhatsAppMessage, buildWhatsAppUrl } from '../lib/utils';

interface PublicFooterProps {
  settings: WebsiteSettings;
  categories: Category[];
  onContactFallback?: () => void;
}

export function PublicFooter({ settings, categories, onContactFallback }: PublicFooterProps) {
  const waUrl = buildWhatsAppUrl(settings.whatsapp_number, buildGeneralWhatsAppMessage());
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#231C1A] text-[#D8CFC6] border-t border-[#3B302C]">
      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          <div className="md:col-span-5 space-y-4">
            <Link to="/" className="inline-block">
              <BrandLogo logoUrl={settings.logo_url} businessName={settings.business_name} inverted />
            </Link>
            <p className="text-sm text-[#B7ABA0] leading-relaxed max-w-md">
              {settings.footer_content?.tagline ||
                'Bespoke digital invitations personalized by our design team and shared through one unforgettable link.'}
            </p>
            <div className="pt-2">
              <SocialLinksBar settings={settings} variant="dark" />
            </div>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-[#C9A86A]">
              Collections
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm text-[#B7ABA0]">
              {categories.slice(0, 8).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/category/${cat.slug}`}
                    className="hover:text-[#FAF6F0] transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-[#C9A86A]">
              Studio & Enquiries
            </h3>
            <ul className="space-y-2 text-sm text-[#B7ABA0]">
              <li>
                <Link to="/designs" className="hover:text-[#FAF6F0] transition-colors">
                  All Demo Designs
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="hover:text-[#FAF6F0] transition-colors">
                  How Personalization Works
                </Link>
              </li>
              <li>
                <Link to="/#faqs" className="hover:text-[#FAF6F0] transition-colors">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                {waUrl ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#FAF6F0] transition-colors"
                  >
                    Chat on WhatsApp
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={onContactFallback}
                    className="hover:text-[#FAF6F0] transition-colors text-left"
                  >
                    Contact Studio
                  </button>
                )}
              </li>
              {settings.business_email && (
                <li>
                  <a
                    href={`mailto:${settings.business_email}`}
                    className="hover:text-[#FAF6F0] transition-colors"
                  >
                    {settings.business_email}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8E837A]">
          <p>
            © {year} {settings.footer_content?.copyright || `${settings.business_name}. All rights reserved.`}
          </p>
          <div className="flex items-center gap-4">
            <a
              href="https://einvitehub.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#FAF6F0] transition-colors"
            >
              einvitehub.com
            </a>
            <span aria-hidden="true">·</span>
            <Link to="/admin" className="hover:text-[#FAF6F0] transition-colors">
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
