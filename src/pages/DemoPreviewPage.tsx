import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CalendarClock,
  ChevronRight,
  ExternalLink,
  Laptop,
  MessageCircle,
  Smartphone,
  Tablet,
} from 'lucide-react';
import type { DemoTemplate, WebsiteSettings } from '../types';
import { fetchPublicDemoBySlug } from '../lib/api';
import {
  formatPrice,
  getDiscountPercent,
  sanitizeExternalUrl,
} from '../lib/utils';
import { SeoHead } from '../components/SeoHead';
import { AnimatedWords, EDITORIAL_EASE, Reveal } from '../components/MotionPrimitives';

interface DemoPreviewPageProps {
  settings: WebsiteSettings;
  onPersonalizeDemo: (demo: DemoTemplate) => void;
}

export function DemoPreviewPage({ settings, onPersonalizeDemo }: DemoPreviewPageProps) {
  const { slug } = useParams<{ slug: string }>();
  const [demo, setDemo] = useState<DemoTemplate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewport, setViewport] = useState<'mobile' | 'tablet' | 'desktop'>('mobile');
  const [activeImage, setActiveImage] = useState<string>('');

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError('');
    fetchPublicDemoBySlug(slug)
      .then((d) => {
        if (active) {
          setDemo(d);
          setActiveImage(d.cover_image || d.gallery_images?.[0] || '');
        }
      })
      .catch((err) => {
        if (active) setError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#FAF6F0]">
        <div className="text-sm text-[#6B625B]">Loading invitation demo...</div>
      </div>
    );
  }

  if (error || !demo) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center bg-[#FAF6F0] px-4 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#2A2421]">
          Demo Design Not Found
        </h1>
        <p className="mt-2 text-sm text-[#6B625B]">
          {error || 'This invitation design may have been moved or unpublished.'}
        </p>
        <Link
          to="/designs"
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#5C1E2E] rounded-md"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Designs</span>
        </Link>
      </div>
    );
  }

  const canonicalDomain = settings.seo_defaults?.canonical_domain || 'https://einvitehub.com';
  const safePreviewUrl = sanitizeExternalUrl(demo.preview_url);
  const showPrice = Boolean(demo.show_price && demo.price !== null && demo.price !== undefined);
  const images = Array.from(
    new Set([demo.cover_image, ...(demo.gallery_images || [])].map(sanitizeExternalUrl).filter(Boolean))
  );

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: demo.name,
    sku: demo.demo_code,
    category: demo.category_name || 'Digital Invitation',
    description: demo.description || demo.short_description,
    image: images[0] || undefined,
    ...(showPrice
      ? {
          offers: {
            '@type': 'Offer',
            price: String(demo.price),
            priceCurrency: demo.currency || 'USD',
            availability: 'https://schema.org/InStock',
          },
        }
      : {}),
  };

  return (
    <>
      <SeoHead
        title={demo.seo_title || `${demo.name} (${demo.demo_code}) | ${settings.business_name}`}
        description={demo.seo_description || demo.short_description || demo.description}
        canonicalPath={`/demo/${demo.slug}`}
        canonicalDomain={canonicalDomain}
        ogImage={images[0] || settings.seo_defaults?.og_image}
        jsonLd={jsonLd}
      />

      <div className="bg-[#FAF6F0] py-6 sm:py-12">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs text-[#6B625B] mb-4 sm:mb-6">
            <Link to="/" className="hover:text-[#2A2421] transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link to="/designs" className="hover:text-[#2A2421] transition-colors">
              Designs
            </Link>
            {demo.category_slug && (
              <>
                <ChevronRight className="w-3.5 h-3.5" />
                <Link to={`/category/${demo.category_slug}`} className="hover:text-[#2A2421] transition-colors">
                  {demo.category_name}
                </Link>
              </>
            )}
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#5C1E2E] font-medium">{demo.name}</span>
          </nav>

          {/* Top Summary & Personalize CTA */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.5, ease: EDITORIAL_EASE }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start pb-8 sm:pb-10 border-b border-[#EAE2D6]"
          >
            <div className="lg:col-span-6 space-y-3">
              <div className="aspect-[5/4] rounded-2xl overflow-hidden border border-[#EAE2D6] bg-white p-2 shadow-sm">
                {activeImage ? (
                  <img
                    src={activeImage}
                    alt={`${demo.name} cover artwork`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover rounded-xl"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[#F2ECE2] rounded-xl">
                    <div className="w-12 h-12 rounded-full border border-[#9E7B47]/40 flex items-center justify-center mb-3 font-display italic text-xl text-[#5C1E2E]">
                      E
                    </div>
                    <span className="font-display text-2xl font-semibold text-[#2A2421]">
                      {demo.name}
                    </span>
                  </div>
                )}
              </div>

              {images.length > 1 && (
                <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                  {images.map((img, i) => (
                    <button
                      key={img + i}
                      type="button"
                      onClick={() => setActiveImage(img)}
                      className={`w-20 h-16 rounded-lg overflow-hidden border shrink-0 transition-all ${
                        activeImage === img
                          ? 'border-[#5C1E2E] ring-2 ring-[#5C1E2E]/25'
                          : 'border-[#EAE2D6] opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={img}
                        alt={`${demo.name} gallery ${i + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-6">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B625B]">
                <span className="font-medium text-[#9E7B47] uppercase tracking-wider">
                  {demo.category_name}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">Demo ID: {demo.demo_code}</span>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded text-[10.5px] font-semibold uppercase tracking-[0.1em] ${
                    demo.is_featured
                      ? 'bg-[#5C1E2E] text-[#FAF6F0]'
                      : 'bg-[#F5EFE6] text-[#5E544C] border border-[#E2D8C8]'
                  }`}
                >
                  {demo.is_featured ? 'Premium' : 'Standard'}
                </span>
              </div>

              <h1 className="mt-2.5 font-display text-[34px] sm:text-5xl font-semibold text-[#2A2421] leading-tight">
                <AnimatedWords text={demo.name} italicLast />
              </h1>

              {showPrice && (
                <div className="mt-3.5 sm:mt-4 flex flex-wrap items-baseline gap-3 tabular-nums">
                  <span className="font-sans text-3xl sm:text-[34px] font-bold tracking-[-0.025em] text-[#1F1A17] leading-none">
                    {formatPrice(demo.price, demo.currency)}
                  </span>
                  {demo.original_price !== null &&
                    demo.original_price !== undefined &&
                    Number(demo.original_price) > Number(demo.price) && (
                      <span className="font-sans text-base font-medium text-[#8E837A] line-through">
                        {formatPrice(demo.original_price, demo.currency)}
                      </span>
                    )}
                  {getDiscountPercent(demo.price, demo.original_price) > 0 && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold tracking-[0.04em] bg-[#FBF2F3] text-[#5C1E2E] border border-[#E8CFD4]">
                      {getDiscountPercent(demo.price, demo.original_price)}% OFF
                    </span>
                  )}
                </div>
              )}

              <p className="mt-4 sm:mt-5 text-sm sm:text-base text-[#6B625B] leading-relaxed whitespace-pre-line">
                {demo.description || demo.short_description}
              </p>

              <div className="mt-6 sm:mt-7 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onPersonalizeDemo(demo)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-medium text-white bg-[#5C1E2E] hover:bg-[#471522] rounded-md transition-colors shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Personalize This Design</span>
                </motion.button>

                {safePreviewUrl && (
                  <a
                    href={safePreviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-medium text-[#2A2421] bg-white border border-[#DCD3C6] hover:border-[#5C1E2E] rounded-md transition-colors"
                  >
                    <span>Open Fullscreen Demo</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>

              <div className="mt-8 p-5 rounded-xl bg-white border border-[#EAE2D6] text-sm text-[#6B625B] flex items-start gap-3">
                <CalendarClock className="w-5 h-5 text-[#9E7B47] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-medium text-[#2A2421]">How personalization &amp; 1-year hosting work</p>
                  <p>
                    Our team customizes every detail of {demo.name} with your names, event schedule, photographs, and venue directions, then publishes it under your own private shareable link. Your invitation is hosted and available for 1 full year from publication (expires after 1 year; renewals available anytime via WhatsApp).
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Interactive Live Demo Preview Viewport */}
          {safePreviewUrl && (
            <Reveal className="mt-8 sm:mt-10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#2A2421]">
                    Interactive Live Preview
                  </h2>
                  <p className="text-xs sm:text-sm text-[#6B625B]">
                    Experience animations, navigation, and mobile layout directly below or open fullscreen.
                  </p>
                </div>

                <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#EAE2D6] rounded-md self-start">
                  <button
                    type="button"
                    onClick={() => setViewport('mobile')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                      viewport === 'mobile'
                        ? 'bg-[#5C1E2E] text-white'
                        : 'text-[#6B625B] hover:text-[#2A2421]'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Mobile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewport('tablet')}
                    className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                      viewport === 'tablet'
                        ? 'bg-[#5C1E2E] text-white'
                        : 'text-[#6B625B] hover:text-[#2A2421]'
                    }`}
                  >
                    <Tablet className="w-3.5 h-3.5" />
                    <span>Tablet</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewport('desktop')}
                    className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                      viewport === 'desktop'
                        ? 'bg-[#5C1E2E] text-white'
                        : 'text-[#6B625B] hover:text-[#2A2421]'
                    }`}
                  >
                    <Laptop className="w-3.5 h-3.5" />
                    <span>Desktop</span>
                  </button>
                </div>
              </div>

              <div className="bg-[#F2ECE2] border border-[#E6DDD0] rounded-2xl p-2.5 sm:p-6 flex justify-center">
                <div
                  className={`bg-white border border-[#EAE2D6] rounded-xl overflow-hidden shadow-md transition-all duration-200 ${
                    viewport === 'mobile'
                      ? 'w-full max-w-[400px] h-[540px] sm:h-[720px]'
                      : viewport === 'tablet'
                        ? 'w-full max-w-[780px] h-[760px]'
                        : 'w-full h-[780px]'
                  }`}
                >
                  <iframe
                    src={safePreviewUrl}
                    title={`Live preview of ${demo.name}`}
                    className="w-full h-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
            </Reveal>
          )}
        </div>
      </div>
    </>
  );
}
