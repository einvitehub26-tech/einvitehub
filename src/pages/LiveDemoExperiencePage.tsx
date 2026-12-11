import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Heart,
  MapPin,
  MessageCircle,
  Sparkles,
  Users,
} from 'lucide-react';
import type { WebsiteSettings } from '../types';
import { buildGeneralWhatsAppMessage, buildWhatsAppUrl, sanitizeExternalUrl } from '../lib/utils';
import { SeoHead } from '../components/SeoHead';
import { AnimatedWords, EDITORIAL_EASE, Reveal, RevealItem, RevealStagger } from '../components/MotionPrimitives';

interface LiveDemoExperiencePageProps {
  settings: WebsiteSettings;
}

export function LiveDemoExperiencePage({ settings }: LiveDemoExperiencePageProps) {
  const [opened, setOpened] = useState(false);
  const [rsvpSent, setRsvpSent] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [attendance, setAttendance] = useState('Joyfully Attending');

  const waUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    buildGeneralWhatsAppMessage(
      'I just experienced the Royal Ivory Heritage (WED001) live wedding demo and would like to personalize it. (Hosting: 1 year from publication)'
    )
  );

  const schedule = [
    {
      title: 'Welcome High Tea & Mehndi',
      date: 'Friday, 18 December 2026',
      time: '4:00 PM Onwards',
      venue: 'The Courtyard Pavilion, Lake Palace Gardens',
    },
    {
      title: 'Wedding Ceremony & Vows',
      date: 'Saturday, 19 December 2026',
      time: '11:00 AM',
      venue: 'Marble Terrace, Lake Palace Gardens',
    },
    {
      title: 'Grand Candlelight Reception',
      date: 'Saturday, 19 December 2026',
      time: '7:30 PM Onwards',
      venue: 'Royal Ballroom, Lake Palace Gardens',
    },
  ];

  return (
    <>
      <SeoHead
        title="Royal Ivory Heritage (WED001) — Live Wedding Demo | E-Invite Hub"
        description="Interactive live preview of the Royal Ivory Heritage digital wedding invitation suite by E-Invite Hub."
        canonicalPath="/live-demo/royal-ivory-heritage-wed001"
        noindex
      />

      <div className="min-h-screen bg-[#FAF6F0] text-[#2A2421]">
        {/* Mobile-friendly Demo Banner */}
        <div className="bg-[#5C1E2E] text-[#FAF6F0] text-[11px] sm:text-xs py-2 px-3 sm:px-4 flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium truncate">
            Live Demo · Royal Ivory Heritage (WED001)
          </span>
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <Link to="/demo/royal-ivory-heritage-wed001" className="underline hover:text-[#E5C99B]">
              Details
            </Link>
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#E5C99B] hover:underline"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Personalize</span>
              </a>
            )}
          </div>
        </div>

        {/* Interactive Envelope Reveal */}
        <AnimatePresence mode="wait">
          {!opened ? (
            <motion.div
              key="envelope-gate"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.03, y: -12 }}
              transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
              className="min-h-[82vh] flex items-center justify-center px-4 py-10"
            >
              <div className="max-w-md w-full bg-white border border-[#E7DEC9] rounded-2xl p-6 sm:p-10 text-center shadow-[0_24px_60px_-20px_rgba(42,36,33,0.18)]">
                <p className="text-[10.5px] sm:text-[11px] font-medium tracking-[0.22em] uppercase text-[#9E7B47]">
                  Together With Their Families
                </p>
                <h1 className="mt-3.5 font-display text-4xl sm:text-5xl font-semibold text-[#2A2421] leading-tight">
                  Eliza <span className="italic font-normal text-[#5C1E2E]">&amp;</span> Daniel
                </h1>
                <p className="mt-2.5 text-xs sm:text-sm text-[#6B625B]">
                  19 December 2026 · Lake Como &amp; Heritage Gardens
                </p>

                <motion.div
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  className="my-7 flex items-center justify-center"
                >
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#5C1E2E] text-[#E5C99B] flex items-center justify-center shadow-md border-2 border-[#FAF6F0]">
                    <Heart className="w-5 h-5 sm:w-6 sm:h-6" />
                  </div>
                </motion.div>

                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setOpened(true)}
                  className="w-full py-3.5 px-6 text-sm font-medium text-white bg-[#5C1E2E] hover:bg-[#471522] rounded-md transition-colors"
                >
                  Open Invitation
                </motion.button>
                <p className="mt-3 text-[11px] text-[#8E837A]">
                  Tap to explore ceremonies, venue directions, gallery &amp; RSVP
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="invitation-content"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
            >
              {/* Hero */}
              <section className="py-10 sm:py-20 px-4 bg-[#F5EFE6] border-b border-[#E7DEC9] text-center">
                <div className="max-w-3xl mx-auto">
                  <Reveal>
                    <p className="text-[10.5px] sm:text-[11px] font-medium tracking-[0.22em] uppercase text-[#9E7B47]">
                      The Wedding Celebration Of
                    </p>
                  </Reveal>
                  <h1 className="mt-2.5 font-display text-4xl sm:text-6xl font-semibold text-[#2A2421]">
                    <AnimatedWords text="Eliza & Daniel" />
                  </h1>
                  <Reveal delay={0.1}>
                    <p className="mt-3.5 text-sm sm:text-base text-[#6B625B] max-w-xl mx-auto leading-relaxed">
                      With joyful hearts, we invite you to share in the warmth, laughter, and celebration as we begin our forever together.
                    </p>
                  </Reveal>

                  <Reveal delay={0.14} className="mt-7 max-w-md mx-auto aspect-[4/3] rounded-2xl overflow-hidden border border-[#E7DEC9] bg-white p-1.5 sm:p-2 shadow-sm">
                    <img
                      src="/src/assets/images/hero_einvite_showcase_1796870454622.webp"
                      alt="Eliza and Daniel Wedding Showcase"
                      className="w-full h-full object-cover rounded-xl"
                    />
                  </Reveal>

                  <RevealStagger className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 max-w-2xl mx-auto text-left">
                    <RevealItem>
                      <div className="bg-white border border-[#EAE2D6] rounded-xl p-4">
                        <div className="flex items-center gap-2 text-xs font-medium text-[#9E7B47]">
                          <Calendar className="w-4 h-4" />
                          <span>Date</span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[#2A2421]">
                          Saturday, 19 Dec 2026
                        </p>
                      </div>
                    </RevealItem>
                    <RevealItem>
                      <div className="bg-white border border-[#EAE2D6] rounded-xl p-4">
                        <div className="flex items-center gap-2 text-xs font-medium text-[#9E7B47]">
                          <Clock className="w-4 h-4" />
                          <span>Ceremony</span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[#2A2421]">11:00 AM Onwards</p>
                      </div>
                    </RevealItem>
                    <RevealItem>
                      <div className="bg-white border border-[#EAE2D6] rounded-xl p-4">
                        <div className="flex items-center gap-2 text-xs font-medium text-[#9E7B47]">
                          <MapPin className="w-4 h-4" />
                          <span>Venue</span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[#2A2421]">
                          Lake Palace Gardens
                        </p>
                      </div>
                    </RevealItem>
                  </RevealStagger>
                </div>
              </section>

              {/* Family Blessing */}
              <section className="py-10 sm:py-12 px-4 bg-white border-b border-[#EAE2D6] text-center">
                <Reveal className="max-w-xl mx-auto space-y-2.5">
                  <Users className="w-5 h-5 text-[#9E7B47] mx-auto" />
                  <h2 className="font-display text-3xl font-semibold text-[#2A2421]">
                    <AnimatedWords text="Hosted With Love By" italicLast />
                  </h2>
                  <p className="text-sm text-[#6B625B] leading-relaxed">
                    Mrs. &amp; Mr. Bennett · Mrs. &amp; Mr. Caldwell
                  </p>
                </Reveal>
              </section>

              {/* Ceremony Schedule */}
              <section className="py-12 sm:py-14 px-4 bg-[#FAF6F0] border-b border-[#EAE2D6]">
                <div className="max-w-3xl mx-auto">
                  <Reveal className="text-center mb-7">
                    <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#9E7B47]">
                      Celebration Itinerary
                    </p>
                    <h2 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#2A2421]">
                      <AnimatedWords text="Wedding Events" italicLast />
                    </h2>
                  </Reveal>

                  <RevealStagger className="space-y-3.5 sm:space-y-4">
                    {schedule.map((ev) => (
                      <RevealItem key={ev.title}>
                        <div className="bg-white border border-[#EAE2D6] rounded-xl p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                          <div>
                            <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#2A2421]">
                              {ev.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-[#6B625B] mt-1">{ev.venue}</p>
                          </div>
                          <div className="sm:text-right shrink-0">
                            <div className="text-xs sm:text-sm font-medium text-[#2A2421]">{ev.date}</div>
                            <div className="text-xs font-medium text-[#5C1E2E] mt-0.5">{ev.time}</div>
                          </div>
                        </div>
                      </RevealItem>
                    ))}
                  </RevealStagger>
                </div>
              </section>

              {/* Venue Map CTA */}
              <section className="py-12 sm:py-14 px-4 bg-white border-b border-[#EAE2D6] text-center">
                <Reveal className="max-w-lg mx-auto">
                  <MapPin className="w-5 h-5 text-[#9E7B47] mx-auto mb-2" />
                  <h2 className="font-display text-3xl font-semibold text-[#2A2421]">
                    <AnimatedWords text="Venue & Directions" italicLast />
                  </h2>
                  <p className="mt-2 text-sm text-[#6B625B]">
                    Lake Palace Heritage Gardens, Courtyard Avenue
                  </p>
                  <a
                    href="https://maps.google.com/?q=Villa+d'Este+Lake+Como"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#5C1E2E] hover:bg-[#471522] rounded-md"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>Open in Google Maps</span>
                  </a>
                </Reveal>
              </section>

              {/* Sample Interactive RSVP */}
              <section className="py-12 sm:py-14 px-4 bg-[#FAF6F0]">
                <Reveal className="max-w-md mx-auto bg-white border border-[#EAE2D6] rounded-2xl p-5 sm:p-8">
                  <div className="text-center mb-5">
                    <Sparkles className="w-5 h-5 text-[#9E7B47] mx-auto mb-2" />
                    <h2 className="font-display text-3xl font-semibold text-[#2A2421]">RSVP Preview</h2>
                    <p className="text-xs text-[#6B625B] mt-1">
                      Interactive guest confirmation included with your invitation
                    </p>
                  </div>

                  {rsvpSent ? (
                    <div className="text-center py-6 space-y-2">
                      <CheckCircle2 className="w-9 h-9 text-emerald-700 mx-auto" />
                      <p className="font-display text-2xl font-semibold text-[#2A2421]">
                        Sample RSVP Submitted
                      </p>
                      <p className="text-xs text-[#6B625B]">
                        On your personalized invitation, every guest response appears in your Admin dashboard.
                      </p>
                      <button
                        type="button"
                        onClick={() => setRsvpSent(false)}
                        className="mt-2 text-xs text-[#5C1E2E] underline"
                      >
                        Test Again
                      </button>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        setRsvpSent(true);
                      }}
                      className="space-y-4"
                    >
                      <input
                        type="text"
                        required
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder="Guest full name"
                        className="w-full px-3.5 py-2.5 text-sm border border-[#EAE2D6] rounded-md"
                      />
                      <select
                        value={attendance}
                        onChange={(e) => setAttendance(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#EAE2D6] rounded-md"
                      >
                        <option>Joyfully Attending</option>
                        <option>Tentative / Maybe</option>
                        <option>Unable to Attend</option>
                      </select>
                      <button
                        type="submit"
                        className="w-full py-3 text-sm font-medium text-white bg-[#5C1E2E] hover:bg-[#471522] rounded-md"
                      >
                        Confirm Sample RSVP
                      </button>
                    </form>
                  )}
                </Reveal>
              </section>

              <footer className="py-6 px-4 text-center text-xs text-[#6B625B] bg-white border-t border-[#EAE2D6] space-y-2">
                {sanitizeExternalUrl(settings.logo_url) && (
                  <img
                    src={sanitizeExternalUrl(settings.logo_url)}
                    alt={settings.business_name}
                    referrerPolicy="no-referrer"
                    className="h-6 w-auto mx-auto object-contain"
                  />
                )}
                <p>
                  {settings.business_name} Demo · Personalized invitations are hosted &amp; available for 1 full year
                </p>
              </footer>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
