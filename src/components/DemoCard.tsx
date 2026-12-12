import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import type { DemoTemplate } from '../types';
import { formatPrice, getDiscountPercent, sanitizeExternalUrl } from '../lib/utils';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface DemoCardProps {
  demo: DemoTemplate;
  onPersonalize: (demo: DemoTemplate) => void;
}

export function DemoCard({ demo, onPersonalize }: DemoCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeCover = sanitizeExternalUrl(demo.cover_image);
  const showPrice = Boolean(demo.show_price && demo.price !== null && demo.price !== undefined);
  const discountPct = showPrice ? getDiscountPercent(demo.price, demo.original_price) : 0;
  const isPremium = Boolean(demo.is_featured);

  return (
    <motion.article
      whileHover={{ y: -6 }}
      transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
      className="group h-full bg-white border border-[#EAE2D6] rounded-2xl overflow-hidden flex flex-col shadow-[0_6px_24px_-12px_rgba(42,36,33,0.08)] transition-[box-shadow,border-color] duration-300 hover:border-[#D7C9B4] hover:shadow-[0_22px_46px_-16px_rgba(42,36,33,0.18)]"
    >
      <Link
        to={`/demo/${demo.slug}`}
        className="block relative aspect-[5/4] bg-[#F2ECE2] overflow-hidden"
      >
        {safeCover && !imgFailed ? (
          <img
            src={safeCover}
            alt={`${demo.name} — ${demo.category_name || 'Digital Invitation'} (${demo.demo_code})`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#F6F0E6] to-[#EADFD0]">
            <div className="w-11 h-11 rounded-full border border-[#9E7B47]/40 flex items-center justify-center mb-2.5 font-display italic text-lg text-[#5C1E2E]">
              E
            </div>
            <span className="font-display text-xl font-semibold text-[#2A2421]">{demo.name}</span>
            <span className="font-mono-tabular text-xs text-[#6B625B] mt-1">{demo.demo_code}</span>
          </div>
        )}
      </Link>

      <div className="p-6 flex flex-col flex-1">
        {/* Clean editorial metadata & template tier tag */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] tracking-[0.08em] uppercase text-[#6B625B] min-w-0">
            <span className="font-medium text-[#9E7B47] truncate">
              {demo.category_name || 'Invitation'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular shrink-0">{demo.demo_code}</span>
          </div>

          <span
            className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-[0.1em] ${
              isPremium
                ? 'bg-[#5C1E2E] text-[#FAF6F0]'
                : 'bg-[#F5EFE6] text-[#5E544C] border border-[#E2D8C8]'
            }`}
          >
            {isPremium ? 'Premium' : 'Standard'}
          </span>
        </div>

        <h3 className="font-display text-[26px] font-semibold text-[#2A2421] leading-snug">
          <Link to={`/demo/${demo.slug}`} className="hover:text-[#5C1E2E] transition-colors">
            {demo.name}
          </Link>
        </h3>

        {demo.short_description && (
          <p className="mt-2 text-sm text-[#6B625B] leading-relaxed line-clamp-2">
            {demo.short_description}
          </p>
        )}

        <div className="mt-auto pt-5">
          {showPrice ? (
            <div className="pt-4 mb-4 border-t border-[#EFE8DC] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-2 tabular-nums">
                <span className="font-sans text-[22px] font-bold tracking-[-0.025em] text-[#1F1A17] leading-none">
                  {formatPrice(demo.price, demo.currency)}
                </span>
                {demo.original_price !== null &&
                  demo.original_price !== undefined &&
                  Number(demo.original_price) > Number(demo.price) && (
                    <span className="font-sans text-xs font-medium text-[#8E837A] line-through">
                      {formatPrice(demo.original_price, demo.currency)}
                    </span>
                  )}
                {discountPct > 0 && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10.5px] font-semibold tracking-[0.04em] bg-[#FBF2F3] text-[#5C1E2E] border border-[#E8CFD4]">
                    {discountPct}% OFF
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium text-[#7A7067]">1-year hosting</span>
            </div>
          ) : (
            <div className="pt-3.5 mb-4 border-t border-[#EFE8DC] text-[11px] text-[#6B625B]">
              Hosted &amp; available for 1 year
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <Link
              to={`/demo/${demo.slug}`}
              className="group/btn inline-flex items-center justify-center gap-1 px-3.5 py-2.5 text-xs font-medium border border-[#DCD3C6] text-[#2A2421] bg-white hover:border-[#5C1E2E] rounded-md transition-colors whitespace-nowrap"
            >
              <span>Live Demo</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#6B625B] transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
            </Link>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onPersonalize(demo)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-white bg-[#5C1E2E] hover:bg-[#471522] rounded-md transition-colors whitespace-nowrap shadow-sm"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Personalize</span>
            </motion.button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
