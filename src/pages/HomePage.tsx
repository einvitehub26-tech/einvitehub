import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  CalendarHeart,
  Check,
  ChevronDown,
  Link2,
  Lock,
  MapPin,
  MessageCircle,
  Palette,
  Send,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import type { Category, DemoTemplate, FAQItem, Testimonial, WebsiteSettings } from '../types';
import {
  buildGeneralWhatsAppMessage,
  buildWhatsAppUrl,
  sanitizeExternalUrl,
} from '../lib/utils';
import { DemoCard } from '../components/DemoCard';
import { SocialLinksBar } from '../components/SocialIcons';
import { SeoHead } from '../components/SeoHead';
import {
  AnimatedWords,
  EDITORIAL_EASE,
  Reveal,
  RevealItem,
  RevealStagger,
} from '../components/MotionPrimitives';

interface HomePageProps {
  settings: WebsiteSettings;
  categories?: Category[];
  featuredDemos: DemoTemplate[];
  testimonials: Testimonial[];
  faqs: FAQItem[];
  onOpenContactModal: (message: string) => void;
  onPersonalizeDemo: (demo: DemoTemplate) => void;
}

export function HomePage({
  settings,
  featuredDemos,
  testimonials,
  faqs,
  onOpenContactModal,
  onPersonalizeDemo,
}: HomePageProps) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqs[0]?.id || null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [expImgFailed, setExpImgFailed] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location.hash]);

  // Build seamless duplicated marquee items regardless of how many testimonials admin added
  const marqueeItems = useMemo(() => {
    if (testimonials.length === 0) return [];
    const base: Testimonial[] = [];
    const minPerHalf = 4;
    while (base.length < minPerHalf) {
      base.push(...testimonials);
    }
    return base;
  }, [testimonials]);

  const hc = settings.homepage_content;
  const generalWaUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    buildGeneralWhatsAppMessage()
  );

  const heroImageSrc =
    sanitizeExternalUrl(hc.hero_image) ||
    '/src/assets/images/hero_einvite_showcase_1796870454622.webp';
  const expImageSrc =
    sanitizeExternalUrl(hc.experience_image) ||
    '/src/assets/images/experience_mobile_invite_1796870456653.webp';

  const handleChatClick = (customMsg?: string) => {
    const msg = customMsg || buildGeneralWhatsAppMessage();
    const url = buildWhatsAppUrl(settings.whatsapp_number, msg);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      onOpenContactModal(msg);
    }
  };

  const benefits = [
    {
      title: 'Beautifully Personalized',
      description: 'Crafted by our studio with your names, portraits, and event tone.',
      icon: Palette,
    },
    {
      title: 'Interactive Experiences',
      description: 'Ceremony schedules, galleries, maps, and smooth motion in one place.',
      icon: Sparkles,
    },
    {
      title: 'Mobile-Friendly Invitations',
      description: 'Opens effortlessly on every phone and screen with zero app installs.',
      icon: Smartphone,
    },
    {
      title: 'Easy Sharing Through One Link',
      description: 'Share your private celebration URL across WhatsApp and family groups.',
      icon: Link2,
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'Explore Curated Demos',
      text: 'Browse our collection and open live interactive demos to experience each invitation design firsthand.',
    },
    {
      num: '02',
      title: 'Chat With Us on WhatsApp',
      text: 'Select your favourite design and tap Personalize to discuss pricing and timelines with our team.',
    },
    {
      num: '03',
      title: 'Share Your Details & Photos',
      text: 'Send us your names, photographs, ceremony timings, and venue locations—our designers tailor everything for you.',
    },
    {
      num: '04',
      title: 'Receive & Share Your Link',
      text: 'Once approved, your personalized invitation goes live on its own dedicated URL—hosted and available for 1 full year (expires after 1 year).',
    },
  ];

  const canonicalBase = (settings.seo_defaults?.canonical_domain || 'https://einvitehub.com').replace(/\/+$/, '');
  const safeOrgLogo = sanitizeExternalUrl(settings.logo_url);
  const resolvedOrgLogo = safeOrgLogo.startsWith('/') ? `${canonicalBase}${safeOrgLogo}` : safeOrgLogo;

  const jsonLd: Array<Record<string, unknown>> = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: settings.business_name,
      url: canonicalBase,
      logo: resolvedOrgLogo || undefined,
      email: settings.business_email || undefined,
      sameAs: [
        settings.instagram_url,
        settings.facebook_url,
        settings.youtube_url,
        settings.pinterest_url,
      ].filter(Boolean),
    },
  ];

  if (faqs.length > 0) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.answer,
        },
      })),
    });
  }

  return (
    <>
      <SeoHead
        title={settings.seo_defaults?.site_title || `${settings.business_name} — ${hc.hero_headline}`}
        description={settings.seo_defaults?.site_description || hc.hero_description}
        canonicalPath="/"
        canonicalDomain={settings.seo_defaults?.canonical_domain}
        ogImage={settings.seo_defaults?.og_image || heroImageSrc}
        jsonLd={jsonLd}
      />

      {/* 1. BESPOKE ATELIER HERO SECTION (Mobile-First Balanced + Bi-Directional Motion) */}
      <section className="relative bg-[#FAF6F0] overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 68% 60% at 74% 46%, rgba(235,223,204,0.72) 0%, rgba(250,246,240,0) 72%)',
          }}
          aria-hidden="true"
        />

        <div className="relative max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-10 sm:pt-12 sm:pb-16 lg:pt-14 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-6">
              <Reveal x={-14} y={0}>
                <div className="flex items-center gap-3 mb-3.5 sm:mb-5">
                  <span className="w-7 sm:w-8 h-px bg-[#9E7B47]" aria-hidden="true" />
                  <span className="text-[10.5px] sm:text-[11px] font-medium tracking-[0.2em] uppercase text-[#9E7B47]">
                    Bespoke Digital Invitations
                  </span>
                </div>
              </Reveal>

              <h1
                className="font-display font-semibold text-[#2A2421] leading-[1.03] tracking-[-0.02em]"
                style={{ fontSize: 'clamp(2.3rem, 5vw, 4.25rem)', textWrap: 'balance' }}
              >
                <AnimatedWords text={hc.hero_headline} italicLast stagger={0.055} />
              </h1>

              <Reveal delay={0.1} y={14}>
                <p className="mt-4 sm:mt-5 text-[15px] sm:text-[16.5px] text-[#5F564F] leading-[1.68] max-w-[490px]">
                  {hc.hero_description}
                </p>
              </Reveal>

              <Reveal delay={0.16} y={12}>
                <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                  <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }} className="w-full sm:w-auto">
                    <Link
                      to="/designs"
                      className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-medium text-white bg-[#5C1E2E] hover:bg-[#471522] rounded-md shadow-[0_10px_24px_-10px_rgba(92,30,46,0.5)] transition-colors duration-200 whitespace-nowrap"
                    >
                      <span>{hc.hero_primary_cta || 'Explore Invitations'}</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </Link>
                  </motion.div>

                  {generalWaUrl ? (
                    <motion.a
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      href={generalWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-medium text-[#2A2421] bg-white border border-[#DCD3C6] hover:border-[#5C1E2E] rounded-md transition-colors duration-200 whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4 text-[#5C1E2E]" />
                      <span>{hc.hero_secondary_cta || 'Chat With Us'}</span>
                    </motion.a>
                  ) : (
                    <motion.button
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleChatClick()}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-medium text-[#2A2421] bg-white border border-[#DCD3C6] hover:border-[#5C1E2E] rounded-md transition-colors duration-200 whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4 text-[#5C1E2E]" />
                      <span>{hc.hero_secondary_cta || 'Chat With Us'}</span>
                    </motion.button>
                  )}
                </div>
              </Reveal>

              {/* Clean editorial trust pledge strip */}
              <Reveal delay={0.22} y={10}>
                <div className="mt-6 sm:mt-7 pt-4 sm:pt-5 border-t border-[#E6DDD0] flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-1.5 text-[11.5px] sm:text-xs text-[#6B625B]">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#5C1E2E]" />
                    <span>Handcrafted by our studio</span>
                  </span>
                  <span aria-hidden="true" className="text-[#C8BCB0]">·</span>
                  <span>Ready in 3–5 days</span>
                  <span aria-hidden="true" className="text-[#C8BCB0]">·</span>
                  <span className="font-medium text-[#4A413B]">Hosted &amp; available for 1 year</span>
                </div>
              </Reveal>
            </div>

            {/* Right Layered Atelier Showcase Composition — Mobile & Desktop Friendly */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 18 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: 0.78, delay: 0.08, ease: EDITORIAL_EASE }}
              className="lg:col-span-6 relative py-2 sm:py-4 flex items-center justify-center"
            >
              <div
                className="w-[260px] h-[260px] sm:w-[440px] sm:h-[440px] rounded-full bg-[#EFE7DA]/85 border border-[#E3D7C3]/70 absolute pointer-events-none"
                aria-hidden="true"
              />
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
                className="w-[290px] h-[290px] sm:w-[482px] sm:h-[482px] rounded-full border border-dashed border-[#C7B393]/55 absolute pointer-events-none"
                aria-hidden="true"
              />

              <div className="relative w-full max-w-[360px] sm:max-w-[530px] pt-3 pb-7 sm:pb-10 px-2 sm:px-4">
                {/* Main Invitation Browser Showcase Frame */}
                <motion.div
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <div className="relative bg-white rounded-xl border border-[#DFD4C1] shadow-[0_24px_50px_-18px_rgba(42,36,33,0.22)] overflow-hidden transform -rotate-[1.2deg] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] hover:rotate-0">
                    <div className="h-7 sm:h-8 px-3 sm:px-3.5 bg-[#FBF8F3] border-b border-[#EFE8DC] flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5 text-[9.5px] sm:text-[10px] font-mono-tabular text-[#6B625B] truncate">
                        <Lock className="w-2.5 h-2.5 text-[#9E7B47] shrink-0" />
                        <span className="truncate">einvitehub.com/invite/eliza-and-daniel</span>
                      </div>
                      <span className="text-[8.5px] sm:text-[9px] tracking-[0.16em] uppercase text-[#9E7B47] font-medium shrink-0">
                        Private Link
                      </span>
                    </div>

                    <div className="p-1.5 sm:p-2 bg-white">
                      <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#F2ECE2] border border-[#EFE8DC]">
                        {!heroImgFailed ? (
                          <img
                            src={heroImageSrc}
                            alt="E-Invite Hub bespoke digital wedding invitation showcased on smartphone over travertine stone"
                            referrerPolicy="no-referrer"
                            onError={() => setHeroImgFailed(true)}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                            <p className="font-display text-2xl font-semibold text-[#2A2421]">
                              {settings.business_name}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* Overlapping Mobile Experience Card Inset — responsive on both mobile & desktop */}
                <motion.div
                  initial={{ opacity: 0, y: 16, rotate: 2.5 }}
                  whileInView={{ opacity: 1, y: 0, rotate: 2 }}
                  viewport={{ once: true, amount: 0.1 }}
                  animate={{ y: [0, 6, 0] }}
                  transition={{
                    opacity: { duration: 0.65, delay: 0.2, ease: EDITORIAL_EASE },
                    y: { duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 0.3 },
                  }}
                  className="w-[122px] sm:w-[186px] bg-white p-1.5 sm:p-2 pb-2 sm:pb-3 rounded-xl sm:rounded-2xl border border-[#DFD4C1] shadow-[0_18px_40px_-12px_rgba(42,36,33,0.25)] absolute right-1 sm:-right-1 bottom-0"
                >
                  <div className="aspect-[4/3] rounded-lg sm:rounded-xl overflow-hidden bg-[#F2ECE2] border border-[#EFE8DC]">
                    {!expImgFailed ? (
                      <img
                        src={expImageSrc}
                        alt="Mobile digital invitation preview"
                        referrerPolicy="no-referrer"
                        onError={() => setExpImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#EFE7DA]" />
                    )}
                  </div>
                  <div className="mt-1.5 sm:mt-2.5 text-center">
                    <p className="font-display italic text-[11px] sm:text-[13px] text-[#2A2421] leading-tight">
                      One link. Every guest.
                    </p>
                    <p className="text-[8px] sm:text-[9.5px] uppercase tracking-[0.14em] text-[#9E7B47] mt-0.5">
                      Mobile Ready
                    </p>
                  </div>
                </motion.div>

                {/* Architectural Atelier Seal */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.85 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, amount: 0.1 }}
                  animate={{ rotate: [-3, 3, -3] }}
                  transition={{
                    opacity: { duration: 0.55, delay: 0.22, ease: EDITORIAL_EASE },
                    scale: { duration: 0.55, delay: 0.22, ease: EDITORIAL_EASE },
                    rotate: { duration: 7, repeat: Infinity, ease: 'easeInOut' },
                  }}
                  className="flex items-center justify-center w-[58px] h-[58px] sm:w-[76px] sm:h-[76px] rounded-full bg-[#5C1E2E] text-[#FAF6F0] border-2 border-[#FAF6F0] shadow-lg absolute -top-1 sm:-top-2 right-1 sm:right-5 p-1"
                  aria-hidden="true"
                >
                  <div className="w-full h-full rounded-full border border-[#E5C99B]/45 flex flex-col items-center justify-center text-center px-1">
                    <span className="font-display italic text-[9px] sm:text-[11px] leading-[1.1] text-[#FAF6F0]">
                      Crafted for your day
                    </span>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. FOUR BENEFITS TRUST BAR */}
      <section className="bg-[#F2ECE2] border-y border-[#E6DDD0]">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10 py-4 sm:py-5">
          <RevealStagger
            stagger={0.07}
            className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6"
          >
            {benefits.map((b) => {
              const Icon = b.icon;
              return (
                <RevealItem key={b.title}>
                  <div className="group flex items-center gap-2.5 sm:gap-3 text-[#4A413B]">
                    <Icon className="w-4 h-4 text-[#9E7B47] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                    <span className="text-[11.5px] sm:text-[13px] font-medium leading-snug">
                      {b.title}
                    </span>
                  </div>
                </RevealItem>
              );
            })}
          </RevealStagger>
        </div>
      </section>

      {/* 3. FEATURED INVITATION DEMOS COLLECTION */}
      <section className="py-12 sm:py-20 bg-[#FAF6F0]">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 mb-9 sm:mb-12">
            <div>
              <Reveal>
                <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#9E7B47] mb-2">
                  The Design Collection
                </p>
              </Reveal>
              <h2 className="font-display text-[32px] sm:text-5xl font-semibold text-[#2A2421] leading-[1.08]">
                <AnimatedWords text="Find the one that feels like you." italicLast />
              </h2>
            </div>

            <Reveal delay={0.08} className="md:text-right md:pl-8 md:border-l md:border-[#E7DEC9] shrink-0">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E7B47] font-medium">
                Bespoke Studio Service
              </p>
              <p className="mt-1 text-xs sm:text-sm text-[#6B625B]">
                Personalized for you · Hosted &amp; available for 1 year
              </p>
              <Link
                to="/designs"
                className="group mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#5C1E2E] hover:underline"
              >
                <span>View all categories &amp; demos</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </Reveal>
          </div>

          {featuredDemos.length > 0 ? (
            <RevealStagger className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
              {featuredDemos.map((demo) => (
                <RevealItem key={demo.id}>
                  <DemoCard demo={demo} onPersonalize={onPersonalizeDemo} />
                </RevealItem>
              ))}
            </RevealStagger>
          ) : (
            <Reveal>
              <div className="bg-white border border-[#EAE2D6] rounded-2xl px-6 py-12 sm:py-16 text-center shadow-[0_6px_24px_-10px_rgba(42,36,33,0.06)] max-w-3xl mx-auto">
                <div className="w-12 h-12 rounded-full bg-[#FAF6F0] border border-[#E7DEC9] flex items-center justify-center mx-auto mb-5 font-display italic text-xl text-[#5C1E2E]">
                  E
                </div>
                <h3 className="font-display text-3xl sm:text-4xl font-semibold text-[#2A2421]">
                  <AnimatedWords text="Something Beautiful Is Coming." italicLast />
                </h3>
                <p className="mt-3 text-sm sm:text-base text-[#6B625B] max-w-lg mx-auto leading-relaxed">
                  Explore our invitation collection soon, or contact us to discuss your personalized invitation.
                </p>
                <div className="mt-7">
                  {generalWaUrl ? (
                    <a
                      href={generalWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#5C1E2E] hover:bg-[#471522] rounded-md transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Chat With Us on WhatsApp</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleChatClick()}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#5C1E2E] hover:bg-[#471522] rounded-md transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Discuss Your Custom Invitation</span>
                    </button>
                  )}
                </div>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* 4. HOW E-INVITE HUB WORKS */}
      <section id="how-it-works" className="py-12 sm:py-20 bg-white border-y border-[#EAE2D6] overflow-x-hidden">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <Reveal x={-16} y={0} className="lg:col-span-5 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#9E7B47] mb-2">
                  Concierge Personalization
                </p>
                <h2 className="font-display text-[32px] sm:text-5xl font-semibold text-[#2A2421] leading-[1.08]">
                  <AnimatedWords text="How E-Invite Hub Works" italicLast />
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[#6B625B] leading-relaxed">
                  No DIY templates or complicated editors. Choose a design you love and our studio crafts every word, photo, and ceremony detail for you.
                </p>
              </div>
              <div className="mt-6 sm:mt-8 rounded-2xl overflow-hidden border border-[#E7DEC9] bg-[#FAF6F0] p-2 shadow-sm aspect-[4/3] group">
                <img
                  src="/src/assets/images/craft_bespoke_studio_1796870455630.webp"
                  alt="E-Invite Hub bespoke design studio crafting digital invitations"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover rounded-xl transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                />
              </div>
            </Reveal>

            <RevealStagger stagger={0.09} className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              {steps.map((step) => (
                <RevealItem key={step.num}>
                  <motion.div
                    whileHover={{ y: -4 }}
                    transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
                    className="h-full bg-[#FAF6F0] border border-[#EAE2D6] hover:bg-white hover:border-[#D7C9B4] rounded-2xl p-5 sm:p-7 flex flex-col justify-between shadow-[0_4px_20px_-10px_rgba(42,36,33,0.06)] hover:shadow-[0_16px_36px_-14px_rgba(42,36,33,0.14)] transition-[background-color,border-color,box-shadow] duration-300"
                  >
                    <div>
                      <span className="font-mono-tabular text-xs font-medium tracking-widest text-[#9E7B47]">
                        {step.num}
                      </span>
                      <h3 className="mt-2.5 sm:mt-3 font-display text-2xl sm:text-[26px] font-semibold text-[#2A2421] leading-snug">
                        {step.title}
                      </h3>
                      <p className="mt-2 text-sm text-[#6B625B] leading-relaxed">{step.text}</p>
                    </div>
                  </motion.div>
                </RevealItem>
              ))}
            </RevealStagger>
          </div>
        </div>
      </section>

      {/* 5. BENEFITS & INVITATION EXPERIENCE SHOWCASE */}
      <section id="experience" className="py-12 sm:py-20 bg-[#FAF6F0] overflow-x-hidden">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
            <Reveal x={-16} y={0} className="lg:col-span-6 order-2 lg:order-1">
              <div className="group rounded-2xl overflow-hidden border border-[#E7DEC9] bg-white p-2 sm:p-2.5 shadow-sm aspect-[4/3]">
                {!expImgFailed ? (
                  <img
                    src={expImageSrc}
                    alt="Guest opening a personalized E-Invite Hub digital invitation on mobile"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() => setExpImgFailed(true)}
                    className="w-full h-full object-cover rounded-xl transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-8 font-display italic text-2xl text-[#5C1E2E]">
                    E-Invite Hub
                  </div>
                )}
              </div>
            </Reveal>

            <Reveal x={16} y={0} className="lg:col-span-6 order-1 lg:order-2" delay={0.06}>
              <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#9E7B47] mb-2">
                Inside Every Invitation
              </p>
              <h2 className="font-display text-[32px] sm:text-5xl font-semibold text-[#2A2421] leading-[1.08]">
                <AnimatedWords text="Designed to Experience, Not Just" />{' '}
                <span className="italic font-normal text-[#5C1E2E]">Read</span>
              </h2>
              <p className="mt-3.5 text-sm sm:text-base text-[#6B625B] leading-relaxed">
                {hc.experience_description}
              </p>

              <div className="mt-6 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 pt-5 sm:pt-6 border-t border-[#E6DDD0]">
                {benefits.map((b) => {
                  const Icon = b.icon;
                  return (
                    <div key={b.title} className="group flex items-start gap-3">
                      <div className="w-8 h-8 rounded-md bg-white border border-[#E7DEC9] flex items-center justify-center text-[#5C1E2E] shrink-0 mt-0.5 transition-transform duration-200 group-hover:scale-105">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-sans text-sm font-semibold text-[#2A2421]">{b.title}</h3>
                        <p className="text-xs text-[#6B625B] mt-1 leading-relaxed">
                          {b.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div className="group flex items-start gap-3">
                  <div className="w-8 h-8 rounded-md bg-white border border-[#E7DEC9] flex items-center justify-center text-[#5C1E2E] shrink-0 mt-0.5 transition-transform duration-200 group-hover:scale-105">
                    <CalendarHeart className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-sans text-sm font-semibold text-[#2A2421]">
                      Multi-Ceremony Schedules
                    </h3>
                    <p className="text-xs text-[#6B625B] mt-1 leading-relaxed">
                      Present Nikah, Mehndi, Reception, or milestone timings cleanly.
                    </p>
                  </div>
                </div>
                <div className="group flex items-start gap-3">
                  <div className="w-8 h-8 rounded-md bg-white border border-[#E7DEC9] flex items-center justify-center text-[#5C1E2E] shrink-0 mt-0.5 transition-transform duration-200 group-hover:scale-105">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-sans text-sm font-semibold text-[#2A2421]">
                      Venue Maps &amp; RSVPs
                    </h3>
                    <p className="text-xs text-[#6B625B] mt-1 leading-relaxed">
                      One-tap Google Maps directions and effortless guest confirmations.
                    </p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 6. CONTINUOUSLY MOVING TESTIMONIALS MARQUEE */}
      {marqueeItems.length > 0 && (
        <section className="py-12 sm:py-20 bg-[#F2ECE2] border-y border-[#E6DDD0] overflow-hidden">
          <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10 mb-8 sm:mb-10">
            <Reveal className="max-w-2xl">
              <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#9E7B47] mb-2">
                Client Words
              </p>
              <h2 className="font-display text-[32px] sm:text-5xl font-semibold text-[#2A2421]">
                <AnimatedWords text="Trusted for Memorable Celebrations" italicLast />
              </h2>
            </Reveal>
          </div>

          <div className="relative marquee-container overflow-hidden">
            {/* Soft left & right edge fades tailored for mobile + desktop */}
            <div
              className="pointer-events-none absolute inset-y-0 left-0 w-6 sm:w-24 bg-gradient-to-r from-[#F2ECE2] to-transparent z-10"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-y-0 right-0 w-6 sm:w-24 bg-gradient-to-l from-[#F2ECE2] to-transparent z-10"
              aria-hidden="true"
            />

            <div className="animate-marquee-track">
              {[0, 1].map((dupIndex) => (
                <div
                  key={dupIndex}
                  aria-hidden={dupIndex === 1}
                  className="flex shrink-0 gap-4 sm:gap-6 pr-4 sm:pr-6"
                >
                  {marqueeItems.map((t, idx) => (
                    <blockquote
                      key={`${t.id}-${dupIndex}-${idx}`}
                      className="w-[272px] sm:w-[370px] shrink-0 bg-white border border-[#EAE2D6] hover:border-[#D7C9B4] rounded-2xl p-5 sm:p-7 flex flex-col justify-between shadow-[0_6px_22px_-12px_rgba(42,36,33,0.08)] transition-colors duration-200"
                    >
                      <p className="text-sm sm:text-base text-[#2A2421] leading-relaxed">
                        “{t.quote}”
                      </p>
                      <footer className="mt-5 pt-4 border-t border-[#EFE8DC] flex items-center gap-3">
                        <Users className="w-4 h-4 text-[#9E7B47] shrink-0" />
                        <div>
                          <div className="text-sm font-semibold text-[#2A2421]">{t.client_name}</div>
                          {t.event_label && (
                            <div className="text-xs text-[#6B625B]">{t.event_label}</div>
                          )}
                        </div>
                      </footer>
                    </blockquote>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. FAQS */}
      {faqs.length > 0 && (
        <section id="faqs" className="py-12 sm:py-20 bg-[#FAF6F0]">
          <div className="max-w-[860px] mx-auto px-4 sm:px-6 lg:px-10">
            <Reveal className="text-center mb-8 sm:mb-12">
              <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#9E7B47] mb-2">
                Questions &amp; Answers
              </p>
              <h2 className="font-display text-[32px] sm:text-5xl font-semibold text-[#2A2421]">
                <AnimatedWords text="Frequently Asked Questions" italicLast />
              </h2>
            </Reveal>

            <Reveal>
              <div className="bg-white border border-[#EAE2D6] rounded-2xl px-4 sm:px-8 divide-y divide-[#EFE8DC]">
                {faqs.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div key={faq.id} className="py-4 sm:py-5">
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                        aria-expanded={isOpen}
                        className="w-full flex items-center justify-between gap-4 text-left py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5C1E2E] rounded"
                      >
                        <span className="font-display text-lg sm:text-2xl font-semibold text-[#2A2421] leading-snug">
                          {faq.question}
                        </span>
                        <ChevronDown
                          className={`w-5 h-5 text-[#5C1E2E] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            key="faq-answer"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
                            className="overflow-hidden"
                          >
                            <p className="pt-2.5 pb-1 text-sm sm:text-[15px] text-[#6B625B] leading-relaxed">
                              {faq.answer}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* 8. SOCIAL MEDIA SECTION */}
      <section className="py-12 sm:py-20 bg-white border-t border-[#EAE2D6]">
        <Reveal className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10 text-center">
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#9E7B47] mb-2">
            Social Inspiration
          </p>
          <h2 className="font-display text-[32px] sm:text-5xl font-semibold text-[#2A2421]">
            <AnimatedWords text={hc.social_headline || 'Follow Our Creative Journey'} italicLast />
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#6B625B] max-w-xl mx-auto">
            {hc.social_description ||
              'Discover beautiful invitation inspiration, new designs and celebration ideas from E-Invite Hub.'}
          </p>
          <div className="mt-7 flex justify-center">
            <SocialLinksBar settings={settings} variant="light" showLabels />
          </div>
        </Reveal>
      </section>

      {/* 9. FINAL WHATSAPP CTA */}
      <section className="py-14 sm:py-20 bg-[#5C1E2E] text-white">
        <Reveal className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-10 text-center">
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#E5C99B] mb-3">
            Begin Your Celebration
          </p>
          <h2 className="font-display text-[32px] sm:text-5xl font-semibold text-white leading-tight">
            <AnimatedWords
              text="Ready to Create Your Personalized Invitation?"
              italicLast
              italicClassName="italic font-normal text-[#F2DFBE]"
            />
          </h2>
          <p className="mt-4 text-sm sm:text-base text-white/80 max-w-xl mx-auto leading-relaxed">
            Tell us about your upcoming celebration. Our studio will help you choose a design, customize every detail, and publish your private guest link—hosted for 1 full year.
          </p>
          <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-3 sm:gap-4">
            {generalWaUrl ? (
              <motion.a
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                href={generalWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-medium text-[#2A2421] bg-[#FAF6F0] hover:bg-white rounded-md transition-colors"
              >
                <Send className="w-4 h-4 text-[#5C1E2E]" />
                <span>Start on WhatsApp</span>
              </motion.a>
            ) : (
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleChatClick()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-medium text-[#2A2421] bg-[#FAF6F0] hover:bg-white rounded-md transition-colors"
              >
                <Send className="w-4 h-4 text-[#5C1E2E]" />
                <span>Start Your Enquiry</span>
              </motion.button>
            )}
            <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }} className="w-full sm:w-auto">
              <Link
                to="/designs"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-medium text-white border border-white/30 hover:border-[#FAF6F0] rounded-md transition-colors"
              >
                <span>Browse Invitation Demos</span>
              </Link>
            </motion.div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
