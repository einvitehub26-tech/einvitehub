import { motion } from 'motion/react';
import { MessageCircle } from 'lucide-react';
import { buildGeneralWhatsAppMessage, buildWhatsAppUrl } from '../lib/utils';
import type { WebsiteSettings } from '../types';

interface FloatingWhatsAppProps {
  settings: WebsiteSettings;
  onFallbackClick?: () => void;
}

export function FloatingWhatsApp({ settings, onFallbackClick }: FloatingWhatsAppProps) {
  const waUrl = buildWhatsAppUrl(settings.whatsapp_number, buildGeneralWhatsAppMessage());

  const commonClass =
    'fixed bottom-4 sm:bottom-5 right-4 sm:right-5 z-30 inline-flex items-center justify-center gap-2 w-11 h-11 sm:w-auto sm:h-auto sm:px-4 sm:py-3 rounded-full bg-[#5C1E2E] text-white shadow-[0_10px_28px_-6px_rgba(92,30,46,0.45)] border border-white/15 hover:bg-[#471522] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5C1E2E]';

  if (waUrl) {
    return (
      <motion.a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with E-Invite Hub on WhatsApp"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.96 }}
        className={commonClass}
      >
        <MessageCircle className="w-4 h-4 text-[#F2ECE2]" />
        <span className="hidden sm:inline text-xs font-medium whitespace-nowrap">
          Let’s talk about your invite
        </span>
      </motion.a>
    );
  }

  return (
    <motion.button
      type="button"
      onClick={onFallbackClick}
      aria-label="Contact E-Invite Hub"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.96 }}
      className={commonClass}
    >
      <MessageCircle className="w-4 h-4 text-[#F2ECE2]" />
      <span className="hidden sm:inline text-xs font-medium whitespace-nowrap">
        Let’s talk about your invite
      </span>
    </motion.button>
  );
}
