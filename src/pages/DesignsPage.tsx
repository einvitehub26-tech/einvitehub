import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { ChevronRight, MessageCircle, Search } from 'lucide-react';
import type { Category, DemoTemplate, WebsiteSettings } from '../types';
import { fetchPublicDemos } from '../lib/api';
import { buildGeneralWhatsAppMessage, buildWhatsAppUrl } from '../lib/utils';
import { DemoCard } from '../components/DemoCard';
import { SeoHead } from '../components/SeoHead';
import { AnimatedWords, EDITORIAL_EASE, RevealItem, RevealStagger } from '../components/MotionPrimitives';

interface DesignsPageProps {
  settings: WebsiteSettings;
  categories: Category[];
  onOpenContactModal: (message: string) => void;
  onPersonalizeDemo: (demo: DemoTemplate) => void;
}

export function DesignsPage({
  settings,
  categories,
  onOpenContactModal,
  onPersonalizeDemo,
}: DesignsPageProps) {
  const { slug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();

  const activeCategorySlug = slug || 'all';
  const [search, setSearch] = useState('');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [sort, setSort] = useState<'order' | 'newest' | 'price_asc' | 'price_desc'>('order');
  const [demos, setDemos] = useState<DemoTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const currentCategory = useMemo(
    () => categories.find((c) => c.slug === activeCategorySlug) || null,
    [categories, activeCategorySlug]
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetchPublicDemos({
      category: activeCategorySlug,
      search,
      featured: featuredOnly,
      sort,
    })
      .then((list) => {
        if (active) setDemos(list);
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
  }, [activeCategorySlug, search, featuredOnly, sort]);

  const msg = buildGeneralWhatsAppMessage(
    currentCategory
      ? `I am interested in a custom digital invitation in the "${currentCategory.name}" category.`
      : undefined
  );
  const waUrl = buildWhatsAppUrl(settings.whatsapp_number, msg);

  const pageTitle = currentCategory
    ? currentCategory.seo_title || `${currentCategory.name} | ${settings.business_name}`
    : `Invitation Demo Designs | ${settings.business_name}`;
  const pageDesc = currentCategory
    ? currentCategory.seo_description || currentCategory.description
    : 'Explore published digital invitation demos across weddings, nikah, engagements, birthdays, and celebrations.';

  return (
    <>
      <SeoHead
        title={pageTitle}
        description={pageDesc}
        canonicalPath={currentCategory ? `/category/${currentCategory.slug}` : '/designs'}
        canonicalDomain={settings.seo_defaults?.canonical_domain}
        ogImage={currentCategory?.cover_image || settings.seo_defaults?.og_image}
      />

      <div className="bg-[#FAF6F0] min-h-[75vh] py-7 sm:py-14">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs text-[#6B625B] mb-4 sm:mb-6">
            <Link to="/" className="hover:text-[#2A2421] transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link to="/designs" className="hover:text-[#2A2421] transition-colors">
              Invitation Demos
            </Link>
            {currentCategory && (
              <>
                <ChevronRight className="w-3.5 h-3.5" />
                <span className="text-[#5C1E2E] font-medium">{currentCategory.name}</span>
              </>
            )}
          </nav>

          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.12 }}
            transition={{ duration: 0.5, ease: EDITORIAL_EASE }}
            className="max-w-3xl"
          >
            <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#9E7B47] mb-2">
              {currentCategory ? 'Category Collection' : 'The Showcase'}
            </p>
            <h1 className="font-display text-[34px] sm:text-5xl font-semibold text-[#2A2421] leading-tight">
              <AnimatedWords
                text={currentCategory ? currentCategory.name : 'Digital Invitation Designs'}
                italicLast
              />
            </h1>
            <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-[#6B625B] leading-relaxed">
              {currentCategory?.description ||
                'Experience our live invitation demos. Select your favourite design and message our studio on WhatsApp to personalize it for your celebration. All published links remain active for 1 year.'}
            </p>
          </motion.div>

          {/* Interactive Category Filter Strip */}
          <div className="mt-8 flex flex-wrap items-center gap-2 pb-4 border-b border-[#EAE2D6]">
            <button
              type="button"
              onClick={() => navigate('/designs')}
              className={`relative px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeCategorySlug === 'all'
                  ? 'text-white'
                  : 'bg-white border border-[#EAE2D6] text-[#6B625B] hover:text-[#2A2421] hover:border-[#5C1E2E]/40'
              }`}
            >
              {activeCategorySlug === 'all' && (
                <motion.span
                  layoutId="active-category-tab"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-md bg-[#5C1E2E] -z-0"
                />
              )}
              <span className="relative z-10">All Designs</span>
            </button>
            {categories.map((cat) => {
              const isActive = activeCategorySlug === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate(`/category/${cat.slug}`)}
                  className={`relative px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-white'
                      : 'bg-white border border-[#EAE2D6] text-[#6B625B] hover:text-[#2A2421] hover:border-[#5C1E2E]/40'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="active-category-tab"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-[#5C1E2E] -z-0"
                    />
                  )}
                  <span className="relative z-10">{cat.name.replace(/\s+Invitations$/i, '')}</span>
                </button>
              );
            })}
          </div>

          {/* Search, Featured & Sort Bar */}
          <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#6B625B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by design name or Demo ID..."
                aria-label="Search invitation demos"
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#EAE2D6] rounded-md focus:outline-none focus:border-[#5C1E2E] transition-colors"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setFeaturedOnly((v) => !v)}
                className={`px-3.5 py-2.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                  featuredOnly
                    ? 'bg-[#5C1E2E] text-white border-[#5C1E2E]'
                    : 'bg-white border-[#EAE2D6] text-[#6B625B] hover:text-[#2A2421]'
                }`}
              >
                Featured Only
              </button>

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
                aria-label="Sort designs"
                className="px-3.5 py-2.5 text-xs font-medium bg-white border border-[#EAE2D6] rounded-md text-[#2A2421] focus:outline-none focus:border-[#5C1E2E]"
              >
                <option value="order">Curated Order</option>
                <option value="newest">Newest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Content Grid / Loading / Empty State */}
          <div className="mt-8">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-white border border-[#EAE2D6] rounded-2xl h-80 animate-pulse"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="bg-white border border-red-200 rounded-2xl p-8 text-center text-sm text-red-700">
                {error}
              </div>
            ) : demos.length > 0 ? (
              <RevealStagger className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {demos.map((demo) => (
                  <RevealItem key={demo.id}>
                    <DemoCard demo={demo} onPersonalize={onPersonalizeDemo} />
                  </RevealItem>
                ))}
              </RevealStagger>
            ) : (
              <div className="bg-white border border-[#EAE2D6] rounded-2xl px-6 py-16 text-center max-w-2xl mx-auto shadow-[0_6px_24px_-10px_rgba(42,36,33,0.06)]">
                <div className="w-12 h-12 rounded-full bg-[#FAF6F0] border border-[#E7DEC9] flex items-center justify-center mx-auto mb-5 font-display italic text-xl text-[#5C1E2E]">
                  E
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#2A2421]">
                  {currentCategory
                    ? 'Beautiful designs are coming soon.'
                    : 'Something Beautiful Is Coming.'}
                </h2>
                <p className="mt-3 text-base text-[#6B625B] leading-relaxed">
                  {currentCategory
                    ? 'Beautiful designs are coming soon. Contact us to discuss your custom invitation.'
                    : 'Explore our invitation collection soon, or contact us to discuss your personalized invitation.'}
                </p>
                <div className="mt-7">
                  {waUrl ? (
                    <a
                      href={waUrl}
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
                      onClick={() => onOpenContactModal(msg)}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#5C1E2E] hover:bg-[#471522] rounded-md transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Contact Our Studio</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
