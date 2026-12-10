import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { WebsiteSettings } from '../types';
import { buildGeneralWhatsAppMessage, buildWhatsAppUrl } from '../lib/utils';

interface PublicHeaderProps {
  settings: WebsiteSettings;
  onContactFallback?: () => void;
}

export function PublicHeader({ settings, onContactFallback }: PublicHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const waUrl = buildWhatsAppUrl(settings.whatsapp_number, buildGeneralWhatsAppMessage());

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { label: 'Designs', to: '/designs' },
    { label: 'How It Works', to: '/#how-it-works' },
    { label: 'Experience', to: '/#experience' },
    { label: 'FAQs', to: '/#faqs' },
  ];

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,box-shadow,border-color] duration-300 ${
        scrolled
          ? 'bg-[#FAF6F0]/95 backdrop-blur-md border-b border-[#E3D9C9] shadow-[0_8px_28px_-16px_rgba(42,36,33,0.18)]'
          : 'bg-[#FAF6F0]/90 backdrop-blur-sm border-b border-[#EAE2D6]/70'
      }`}
    >
      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10 h-16 sm:h-[74px] flex items-center justify-between gap-8">
        {/* Zone 1: Brand Lockup */}
        <Link
          to="/"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5C1E2E] rounded"
          aria-label={`${settings.business_name} Home`}
        >
          <BrandLogo logoUrl={settings.logo_url} businessName={settings.business_name} />
        </Link>

        {/* Zone 2 + Zone 3 aligned with clean editorial rhythm */}
        <div className="flex items-center gap-7 shrink-0">
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-[13.5px] font-medium text-[#6B625B]"
          >
            {navLinks.map((link) => {
              const isActive =
                link.to === '/designs' &&
                (location.pathname.startsWith('/designs') ||
                  location.pathname.startsWith('/category'));
              return (
                <Link
                  key={link.label}
                  to={link.to}
                  className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5C1E2E] ${
                    isActive
                      ? 'border-[#5C1E2E] text-[#2A2421]'
                      : 'border-transparent hover:text-[#2A2421] hover:border-[#9E7B47]/60'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {waUrl ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-[13px] font-medium text-[#5C1E2E] bg-white/85 hover:bg-[#5C1E2E] hover:text-white border border-[#5C1E2E]/35 rounded-md transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5C1E2E]"
            >
              Let’s create your invite
            </a>
          ) : (
            <button
              type="button"
              onClick={onContactFallback}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-[13px] font-medium text-[#5C1E2E] bg-white/85 hover:bg-[#5C1E2E] hover:text-white border border-[#5C1E2E]/35 rounded-md transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5C1E2E]"
            >
              Let’s create your invite
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-md border border-[#E7DEC9] bg-white text-[#2A2421] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5C1E2E]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-nav"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden overflow-hidden border-t border-[#EAE2D6] bg-[#FAF6F0]"
          >
            <div className="px-4 py-4 space-y-2">
              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  onClick={handleLinkClick}
                  className="block px-3 py-2.5 rounded-md text-base font-medium text-[#2A2421] hover:bg-[#F2ECE2]"
                >
                  {link.label}
                </Link>
              ))}
              <div className="pt-2 border-t border-[#EAE2D6]">
                {waUrl ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleLinkClick}
                    className="block w-full text-center px-4 py-3 text-sm font-medium text-white bg-[#5C1E2E] rounded-md"
                  >
                    Let’s create your invite
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      handleLinkClick();
                      onContactFallback?.();
                    }}
                    className="block w-full text-center px-4 py-3 text-sm font-medium text-white bg-[#5C1E2E] rounded-md"
                  >
                    Let’s create your invite
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
