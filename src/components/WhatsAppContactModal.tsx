import { useState } from 'react';
import { Check, Copy, Mail, MessageCircle, X } from 'lucide-react';
import type { WebsiteSettings } from '../types';

interface WhatsAppContactModalProps {
  open: boolean;
  onClose: () => void;
  message: string;
  settings: WebsiteSettings;
}

export function WhatsAppContactModal({
  open,
  onClose,
  message,
  settings,
}: WhatsAppContactModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-studio-title"
    >
      <div className="bg-white border border-[#EAE2D6] rounded-2xl max-w-lg w-full p-6 sm:p-7 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="contact-studio-title" className="font-display text-3xl font-semibold text-[#2A2421]">
              Connect with {settings.business_name}
            </h2>
            <p className="text-sm text-[#6B625B] mt-1">
              Our WhatsApp concierge link will appear here once configured in Admin Settings. You can copy your enquiry message below or reach us by email.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 rounded-lg text-[#6B625B] hover:text-[#2A2421] hover:bg-[#FAF6F0]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5">
          <label className="block text-xs font-medium text-[#6B625B] mb-1.5">
            Prepared Enquiry Message
          </label>
          <pre className="whitespace-pre-wrap font-sans text-sm text-[#2A2421] bg-[#FAF6F0] border border-[#EAE2D6] rounded-lg p-4 max-h-56 overflow-y-auto">
            {message}
          </pre>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          {settings.business_email && (
            <a
              href={`mailto:${settings.business_email}?subject=${encodeURIComponent(
                'Invitation Personalization Enquiry'
              )}&body=${encodeURIComponent(message)}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-[#DCD3C6] text-[#2A2421] rounded-md hover:bg-[#FAF6F0]"
            >
              <Mail className="w-4 h-4" />
              <span>Email Studio</span>
            </a>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#5C1E2E] hover:bg-[#471522] rounded-md"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Message Copied' : 'Copy Enquiry Message'}</span>
          </button>
        </div>

        <div className="mt-4 pt-3 border-t border-[#EFE8DC] flex items-center gap-2 text-xs text-[#6B625B]">
          <MessageCircle className="w-4 h-4 text-[#9E7B47] shrink-0" />
          <span>Administrators can set the official WhatsApp number in Admin → Social Media Settings.</span>
        </div>
      </div>
    </div>
  );
}
