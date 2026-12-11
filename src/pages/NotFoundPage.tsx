import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import type { WebsiteSettings } from '../types';
import { SeoHead } from '../components/SeoHead';

interface NotFoundPageProps {
  settings: WebsiteSettings;
}

export function NotFoundPage({ settings }: NotFoundPageProps) {
  const { pathname } = useLocation();
  const canonicalDomain = settings.seo_defaults?.canonical_domain || 'https://einvitehub.com';

  return (
    <>
      <SeoHead
        title={`Page Not Found | ${settings.business_name}`}
        description="The page or invitation link you requested could not be found."
        canonicalPath={pathname}
        canonicalDomain={canonicalDomain}
        noindex
      />

      <section className="min-h-[72vh] bg-[#FAF6F0] flex items-center justify-center px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-lg w-full text-center">
          <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#9E7B47]">
            Error 404
          </p>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl font-semibold text-[#2A2421] leading-tight">
            Page Not <span className="italic font-normal text-[#5C1E2E]">Found</span>
          </h1>
          <div className="w-12 h-px bg-[#D7C9B4] mx-auto my-5" />
          <p className="text-sm sm:text-base text-[#6B625B] leading-relaxed">
            The page or invitation link you tried to open does not exist, may have been moved, or the URL may be typed incorrectly.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#5C1E2E] hover:bg-[#471522] rounded-md transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Home</span>
            </Link>
            <Link
              to="/designs"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-[#2A2421] bg-white border border-[#DED4C4] hover:border-[#9E7B47] rounded-md transition-colors"
            >
              <Compass className="w-4 h-4 text-[#9E7B47]" />
              <span>Explore Designs</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
