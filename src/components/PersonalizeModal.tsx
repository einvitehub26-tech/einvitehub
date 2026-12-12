import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarClock, Check, Copy, Mail, MessageCircle, X } from 'lucide-react';
import type { DemoTemplate, WebsiteSettings } from '../types';
import {
  buildDemoWhatsAppMessage,
  buildWhatsAppUrl,
  formatPrice,
  getDiscountPercent,
  sanitizeExternalUrl,
} from '../lib/utils';

interface PersonalizeModalProps {
  demo: DemoTemplate | null;
  onClose: () => void;
  settings: WebsiteSettings;
}

export function PersonalizeModal({ demo, onClose, settings }: PersonalizeModalProps) {
  const [celebrantNames, setCelebrantNames] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [notes, setNotes] = useState('');
  const [copied, setCopied] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [submittedAttempt, setSubmittedAttempt] = useState(false);

  const namesRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const notesRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!demo) return;
    setCelebrantNames('');
    setEventDate('');
    setNotes('');
    setCopied(false);
    setValidationError('');
    setSubmittedAttempt(false);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [demo, onClose]);

  const canonicalDomain = settings.seo_defaults?.canonical_domain || 'https://einvitehub.com';
  const message = demo
    ? buildDemoWhatsAppMessage(demo, canonicalDomain, {
        celebrantNames,
        eventDate,
        notes,
      })
    : '';
  const waUrl = demo ? buildWhatsAppUrl(settings.whatsapp_number, message) : null;
  const safeCover = demo ? sanitizeExternalUrl(demo.cover_image) : '';
  const showPrice = Boolean(demo && demo.show_price && demo.price !== null && demo.price !== undefined);
  const discountPct = showPrice && demo ? getDiscountPercent(demo.price, demo.original_price) : 0;
  const isPremium = Boolean(demo?.is_featured);

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  const namesValid = Boolean(celebrantNames.trim());
  const dateValid = Boolean(eventDate.trim());
  const notesValid = Boolean(notes.trim());
  const isFormValid = namesValid && dateValid && notesValid;

  const ensureValidFields = (): boolean => {
    setSubmittedAttempt(true);
    if (!namesValid) {
      setValidationError('Please enter the names for the invitation.');
      namesRef.current?.focus();
      return false;
    }
    if (!dateValid) {
      setValidationError('Please choose a celebration date from the calendar.');
      dateRef.current?.focus();
      return false;
    }
    if (!notesValid) {
      setValidationError('Please add customization notes before continuing.');
      notesRef.current?.focus();
      return false;
    }
    setValidationError('');
    return true;
  };

  const handleCopy = async () => {
    if (!ensureValidFields()) return;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleLinkGuard = (e: React.MouseEvent<HTMLAnchorElement>, closeAfter = false) => {
    if (!ensureValidFields()) {
      e.preventDefault();
      return;
    }
    if (closeAfter) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {demo && (
        <motion.div
          key="personalize-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1614]/55 backdrop-blur-[2px] p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="personalize-modal-title"
        >
          <motion.div
            key="personalize-panel"
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.985 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#EAE2D6] rounded-2xl max-w-xl w-full p-6 sm:p-7 shadow-[0_24px_60px_-15px_rgba(29,22,20,0.35)] my-auto"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EFE8DC]">
              <div className="flex items-center gap-3.5 min-w-0">
                {safeCover && (
                  <img
                    src={safeCover}
                    alt={demo.name}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-lg object-cover border border-[#EAE2D6] shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] uppercase tracking-[0.1em] text-[#9E7B47]">
                    <span>{demo.category_name || 'Invitation Design'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-[#6B625B]">{demo.demo_code}</span>
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9.5px] font-semibold uppercase tracking-[0.08em] ${
                        isPremium
                          ? 'bg-[#5C1E2E] text-[#FAF6F0]'
                          : 'bg-[#F5EFE6] text-[#5E544C] border border-[#E2D8C8]'
                      }`}
                    >
                      {isPremium ? 'Premium' : 'Standard'}
                    </span>
                  </div>
                  <h2
                    id="personalize-modal-title"
                    className="font-display text-2xl sm:text-3xl font-semibold text-[#2A2421] truncate"
                  >
                    Personalize {demo.name}
                  </h2>
                  {showPrice && (
                    <div className="mt-1 flex flex-wrap items-baseline gap-2 tabular-nums">
                      <span className="font-sans text-base font-bold tracking-tight text-[#1F1A17]">
                        {formatPrice(demo.price, demo.currency)}
                      </span>
                      {demo.original_price !== null &&
                        demo.original_price !== undefined &&
                        Number(demo.original_price) > Number(demo.price) && (
                          <span className="font-sans text-xs text-[#8E837A] line-through">
                            {formatPrice(demo.original_price, demo.currency)}
                          </span>
                        )}
                      {discountPct > 0 && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#FBF2F3] text-[#5C1E2E] border border-[#E8CFD4]">
                          {discountPct}% OFF
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close personalization dialog"
                className="p-2 rounded-lg text-[#6B625B] hover:text-[#2A2421] hover:bg-[#FAF6F0] transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 1-Year Link Hosting & Expiry Notice */}
            <div className="mt-5 p-4 rounded-xl bg-[#FAF6F0] border border-[#E7DEC9] flex items-start gap-3">
              <CalendarClock className="w-5 h-5 text-[#5C1E2E] shrink-0 mt-0.5" />
              <div className="text-xs sm:text-[13px] text-[#4A413B] leading-relaxed">
                <p className="font-semibold text-[#2A2421]">
                  Your Personalized Invitation Link Expires in 1 Year
                </p>
                <p className="mt-1 text-[#6B625B]">
                  Our studio customizes every detail and publishes your invitation under a private
                  shareable link. Hosting is included for <strong className="font-medium text-[#2A2421]">1 full year</strong> from
                  publication, after which the link expires automatically (renewals available anytime).
                </p>
              </div>
            </div>

            {/* Required Personalization Details */}
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                if (!ensureValidFields()) return;
              }}
              className="mt-5 space-y-3.5"
            >
              <p className="text-xs font-medium text-[#6B625B]">
                Please complete all required celebration details (<span className="text-[#5C1E2E]">*</span>) to share your personalization request:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="personalize-names"
                    className="block text-xs font-medium text-[#4A413B] mb-1"
                  >
                    Names for Invitation <span className="text-[#5C1E2E]">*</span>
                  </label>
                  <input
                    ref={namesRef}
                    id="personalize-names"
                    type="text"
                    required
                    value={celebrantNames}
                    onChange={(e) => {
                      setCelebrantNames(e.target.value);
                      if (validationError) setValidationError('');
                    }}
                    placeholder="e.g. Ananya & Rohan"
                    className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-md text-[#2A2421] placeholder:text-[#9D9287] focus:outline-none focus:border-[#5C1E2E] ${
                      submittedAttempt && !namesValid ? 'border-red-400' : 'border-[#DCD3C6]'
                    }`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="personalize-date"
                    className="block text-xs font-medium text-[#4A413B] mb-1"
                  >
                    Celebration Date <span className="text-[#5C1E2E]">*</span>
                  </label>
                  <input
                    ref={dateRef}
                    id="personalize-date"
                    type="date"
                    required
                    min={todayIso}
                    value={eventDate}
                    onChange={(e) => {
                      setEventDate(e.target.value);
                      if (validationError) setValidationError('');
                    }}
                    className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-md text-[#2A2421] focus:outline-none focus:border-[#5C1E2E] tabular-nums ${
                      submittedAttempt && !dateValid ? 'border-red-400' : 'border-[#DCD3C6]'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="personalize-notes"
                  className="block text-xs font-medium text-[#4A413B] mb-1"
                >
                  Customization Notes (Ceremonies, Photos, or Language){' '}
                  <span className="text-[#5C1E2E]">*</span>
                </label>
                <textarea
                  ref={notesRef}
                  id="personalize-notes"
                  rows={2}
                  required
                  value={notes}
                  onChange={(e) => {
                    setNotes(e.target.value);
                    if (validationError) setValidationError('');
                  }}
                  placeholder="Share ceremony schedule, venue city, music, or wording preferences..."
                  className={`w-full px-3.5 py-2 text-sm bg-white border rounded-md text-[#2A2421] placeholder:text-[#9D9287] focus:outline-none focus:border-[#5C1E2E] ${
                    submittedAttempt && !notesValid ? 'border-red-400' : 'border-[#DCD3C6]'
                  }`}
                />
              </div>

              {validationError && (
                <p
                  role="alert"
                  className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2"
                >
                  {validationError}
                </p>
              )}

              {/* Actions */}
              <div className="mt-6 pt-4 border-t border-[#EFE8DC] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap ${
                      isFormValid
                        ? 'border-[#DCD3C6] text-[#2A2421] bg-white hover:border-[#5C1E2E]'
                        : 'border-[#E7DEC9] text-[#8E837A] bg-[#FAF6F0]'
                    }`}
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Details Copied' : 'Copy Details'}</span>
                  </button>

                  {!waUrl && settings.business_email && (
                    <a
                      href={`mailto:${settings.business_email}?subject=${encodeURIComponent(
                        `Personalize ${demo.name} (${demo.demo_code})`
                      )}&body=${encodeURIComponent(message)}`}
                      onClick={(e) => handleLinkGuard(e, false)}
                      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap ${
                        isFormValid
                          ? 'border-[#DCD3C6] text-[#2A2421] bg-white hover:border-[#5C1E2E]'
                          : 'border-[#E7DEC9] text-[#8E837A] bg-[#FAF6F0]'
                      }`}
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Email Studio</span>
                    </a>
                  )}
                </div>

                {waUrl ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => handleLinkGuard(e, true)}
                    className={`inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white rounded-md transition-colors whitespace-nowrap shadow-sm ${
                      isFormValid
                        ? 'bg-[#5C1E2E] hover:bg-[#471522]'
                        : 'bg-[#5C1E2E]/75 hover:bg-[#5C1E2E]'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Personalize on WhatsApp</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={handleCopy}
                    className={`inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white rounded-md transition-colors whitespace-nowrap shadow-sm ${
                      isFormValid
                        ? 'bg-[#5C1E2E] hover:bg-[#471522]'
                        : 'bg-[#5C1E2E]/75 hover:bg-[#5C1E2E]'
                    }`}
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Ready to Share!' : 'Copy Personalized Request'}</span>
                  </button>
                )}
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
