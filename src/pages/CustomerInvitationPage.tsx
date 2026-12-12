import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Heart,
  MapPin,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { CustomerInvitation, WebsiteSettings } from '../types';
import { fetchPublicInvitation, submitGuestRsvp } from '../lib/api';
import {
  buildCustomerInvitationPath,
  buildWhatsAppUrl,
  formatEventDate,
  formatEventTime,
  sanitizeExternalUrl,
} from '../lib/utils';
import { SeoHead } from '../components/SeoHead';

interface CustomerInvitationPageProps {
  settings: WebsiteSettings;
}

const ACCENT_THEMES: Record<string, { primary: string; soft: string; border: string }> = {
  gold: { primary: '#8C6D32', soft: '#FAF6EE', border: '#E5D8BC' },
  emerald: { primary: '#1F5C4A', soft: '#F1F7F4', border: '#C7DDD4' },
  rose: { primary: '#8E4A59', soft: '#FAF2F4', border: '#E6CCD2' },
  charcoal: { primary: '#191816', soft: '#F3F1ED', border: '#DDD8D0' },
};

function useCountdown(targetDateStr: string | undefined) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!targetDateStr) return;
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, [targetDateStr]);

  return useMemo(() => {
    if (!targetDateStr) return null;
    const target = new Date(targetDateStr).getTime();
    if (Number.isNaN(target)) return null;
    const diff = target - now;
    if (diff <= 0) return { days: 0, hours: 0, minutes: 0, passed: true };
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    return { days, hours, minutes, passed: false };
  }, [targetDateStr, now]);
}

export function CustomerInvitationPage({ settings }: CustomerInvitationPageProps) {
  const { names, code } = useParams<{ names: string; code: string }>();
  const slug = names && code ? `${names}-${code}` : '';
  const [invitation, setInvitation] = useState<CustomerInvitation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);

  // RSVP state
  const [guestName, setGuestName] = useState('');
  const [attendance, setAttendance] = useState<'attending' | 'not_attending' | 'maybe'>('attending');
  const [guestCount, setGuestCount] = useState(1);
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpSuccess, setRsvpSuccess] = useState(false);
  const [rsvpWhatsAppUrl, setRsvpWhatsAppUrl] = useState<string | null>(null);
  const [rsvpError, setRsvpError] = useState('');

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError('');
    fetchPublicInvitation(slug)
      .then((inv) => {
        if (active) setInvitation(inv);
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

  const countdown = useCountdown(invitation?.event_details?.event_date);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F7]">
        <div className="text-center space-y-2">
          <Sparkles className="w-6 h-6 text-[#8C6D32] mx-auto animate-pulse" />
          <p className="text-sm text-[#5C5852]">Opening your invitation...</p>
        </div>
      </div>
    );
  }

  if (error || !invitation) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF9F7] px-4 text-center">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#191816]">
          Invitation Unavailable
        </h1>
        <p className="mt-3 text-sm text-[#5C5852] max-w-md">
          {error || 'This personalized invitation link is either unavailable or has not been published yet.'}
        </p>
        <Link
          to="/"
          className="mt-6 px-5 py-2.5 text-sm font-medium text-white bg-[#191816] rounded-lg"
        >
          Visit {settings.business_name}
        </Link>
      </div>
    );
  }

  const isExpired = Boolean(
    invitation.expires_at && new Date(invitation.expires_at).getTime() < Date.now()
  );
  const canonicalDomain = settings.seo_defaults?.canonical_domain || 'https://einvitehub.com';

  if (isExpired) {
    const renewalWhatsAppUrl = buildWhatsAppUrl(
      settings.whatsapp_number,
      `Hello ${settings.business_name} Team, our personalized invitation link (${invitation.couple_or_person_names}) has reached its 1-year expiry date and we would like to renew hosting.`
    );
    return (
      <>
        <SeoHead
          title={`Invitation Expired — ${invitation.couple_or_person_names}`}
          description="This personalized digital invitation link has completed its 1-year hosting period."
          canonicalPath={buildCustomerInvitationPath(invitation.slug)}
          canonicalDomain={canonicalDomain}
          noindex
        />
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF6F0] px-4 text-center">
          <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#9E7B47]">
            1-Year Hosting Completed
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#2A2421]">
            This Invitation Link Has Expired
          </h1>
          <p className="mt-3 text-sm text-[#5E544C] max-w-md leading-relaxed">
            Personalized invitations are hosted by {settings.business_name} and remain available for
            1 year from publication. Contact our team on WhatsApp if you would like to renew
            hosting.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {renewalWhatsAppUrl && (
              <a
                href={renewalWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#5C1E2E] rounded-md hover:bg-[#491523]"
              >
                Renew via WhatsApp
              </a>
            )}
            <Link
              to="/"
              className="px-5 py-2.5 text-sm font-medium text-[#2A2421] bg-white border border-[#DED5C8] rounded-md hover:bg-[#F2ECE2]"
            >
              Visit {settings.business_name}
            </Link>
          </div>
        </div>
      </>
    );
  }

  const heroPhoto = sanitizeExternalUrl(invitation.customization_data?.hero_photo);
  const gallery = (invitation.gallery_images || []).map(sanitizeExternalUrl).filter(Boolean);
  const ogImage = heroPhoto || gallery[0] || settings.seo_defaults?.og_image;
  const externalPublishedUrl = sanitizeExternalUrl(invitation.published_url);
  const theme = ACCENT_THEMES[invitation.customization_data?.theme_accent || 'gold'] || ACCENT_THEMES.gold;
  const mapsUrl = sanitizeExternalUrl(invitation.venue_details?.google_maps_url);
  const schedule = invitation.event_details?.schedule || [];

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRsvpSubmitting(true);
    setRsvpError('');
    try {
      const res = await submitGuestRsvp(invitation.id, {
        guest_name: guestName,
        attendance,
        guest_count: attendance === 'not_attending' ? 0 : guestCount,
        message: rsvpMessage,
      });
      setRsvpWhatsAppUrl(res.whatsapp_url || null);
      setRsvpSuccess(true);
      if (res.whatsapp_url) {
        window.open(res.whatsapp_url, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setRsvpError((err as Error).message);
    } finally {
      setRsvpSubmitting(false);
    }
  };

  const eventJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: `${invitation.couple_or_person_names} — ${invitation.event_title}`,
    startDate: invitation.event_details?.event_date || undefined,
    location: invitation.venue_details?.venue_name
      ? {
          '@type': 'Place',
          name: invitation.venue_details.venue_name,
          address: invitation.venue_details.address || undefined,
        }
      : undefined,
    image: ogImage || undefined,
  };

  // Mode A: External Published Invitation URL (if admin set a custom hosted invitation build URL)
  if (externalPublishedUrl) {
    return (
      <>
        <SeoHead
          title={
            invitation.seo_title ||
            `${invitation.couple_or_person_names} — ${invitation.event_title}`
          }
          description={
            invitation.seo_description ||
            `You are cordially invited to celebrate ${invitation.couple_or_person_names}.`
          }
          canonicalPath={buildCustomerInvitationPath(invitation.slug)}
          canonicalDomain={canonicalDomain}
          ogImage={ogImage}
          noindex
          jsonLd={eventJsonLd}
        />
        <div className="min-h-screen flex flex-col bg-[#FAF9F7]">
          <iframe
            src={externalPublishedUrl}
            title={`${invitation.couple_or_person_names} Invitation`}
            className="w-full flex-1 min-h-screen border-0"
            referrerPolicy="no-referrer"
          />
          <div className="bg-[#191816] text-stone-300 text-xs py-2.5 px-4 flex items-center justify-between">
            <span>
              {invitation.couple_or_person_names} · Hosted by {settings.business_name} (Available for 1 year)
            </span>
            <a
              href={externalPublishedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#C8A96A] hover:underline"
            >
              <span>Open Directly</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </>
    );
  }

  // Mode B: Data-Driven Bespoke Digital Invitation Experience
  return (
    <>
      <SeoHead
        title={
          invitation.seo_title ||
          `${invitation.couple_or_person_names} — ${invitation.event_title}`
        }
        description={
          invitation.seo_description ||
          `Join us to celebrate ${invitation.couple_or_person_names}${
            invitation.venue_details?.venue_name ? ` at ${invitation.venue_details.venue_name}` : ''
          }.`
        }
        canonicalPath={buildCustomerInvitationPath(invitation.slug)}
        canonicalDomain={canonicalDomain}
        ogImage={ogImage}
        noindex
        jsonLd={eventJsonLd}
      />

      <div className="min-h-screen bg-[#FAF9F7] text-[#191816]">
        {/* Hero Invitation Card */}
        <section
          className="relative py-14 sm:py-20 px-4 border-b"
          style={{ backgroundColor: theme.soft, borderColor: theme.border }}
        >
          <div className="max-w-3xl mx-auto text-center">
            {invitation.event_details?.greeting_line && (
              <p
                className="text-xs sm:text-sm font-medium tracking-[0.18em] uppercase mb-4"
                style={{ color: theme.primary }}
              >
                {invitation.event_details.greeting_line}
              </p>
            )}

            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#5C5852]">
              {invitation.event_title || invitation.event_type}
            </p>

            {invitation.event_details?.partner_one_name || invitation.event_details?.partner_two_name ? (
              <div className="mt-4 space-y-2">
                {invitation.event_details?.partner_one_name && (
                  <div>
                    <h1
                      className="font-display text-4xl sm:text-6xl font-semibold text-[#191816] leading-[1.1]"
                      style={{ textWrap: 'balance' }}
                    >
                      {invitation.event_details.partner_one_name}
                    </h1>
                    {invitation.event_details.partner_one_parents && (
                      <p className="mt-1 text-xs sm:text-sm text-[#5C5852]">
                        {invitation.event_details.partner_one_parents}
                      </p>
                    )}
                  </div>
                )}
                {invitation.event_details?.partner_one_name &&
                  invitation.event_details?.partner_two_name && (
                    <div
                      className="font-display text-2xl sm:text-3xl italic"
                      style={{ color: theme.primary }}
                    >
                      &amp;
                    </div>
                  )}
                {invitation.event_details?.partner_two_name && (
                  <div>
                    <p
                      className="font-display text-4xl sm:text-6xl font-semibold text-[#191816] leading-[1.1]"
                      style={{ textWrap: 'balance' }}
                    >
                      {invitation.event_details.partner_two_name}
                    </p>
                    {invitation.event_details.partner_two_parents && (
                      <p className="mt-1 text-xs sm:text-sm text-[#5C5852]">
                        {invitation.event_details.partner_two_parents}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <h1
                className="mt-3 font-display text-4xl sm:text-6xl font-semibold text-[#191816] leading-[1.1]"
                style={{ textWrap: 'balance' }}
              >
                {invitation.couple_or_person_names}
              </h1>
            )}

            {heroPhoto && (
              <div
                className="mt-8 mx-auto max-w-md aspect-[4/3] rounded-xl overflow-hidden border shadow-sm bg-white"
                style={{ borderColor: theme.border }}
              >
                <img
                  src={heroPhoto}
                  alt={invitation.couple_or_person_names}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {invitation.event_details?.invitation_message && (
              <p className="mt-8 text-base sm:text-lg text-[#5C5852] leading-relaxed max-w-xl mx-auto whitespace-pre-line">
                {invitation.event_details.invitation_message}
              </p>
            )}

            {/* Key Date, Time, Venue summary */}
            <div className="mt-9 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto text-left">
              {invitation.event_details?.event_date && (
                <div className="bg-white border border-[#E5E1DA] rounded-xl p-4">
                  <div className="flex items-center gap-2 text-xs font-medium" style={{ color: theme.primary }}>
                    <Calendar className="w-4 h-4" />
                    <span>Date</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[#191816]">
                    {formatEventDate(invitation.event_details.event_date)}
                  </p>
                </div>
              )}

              {invitation.event_details?.event_time && (
                <div className="bg-white border border-[#E5E1DA] rounded-xl p-4">
                  <div className="flex items-center gap-2 text-xs font-medium" style={{ color: theme.primary }}>
                    <Clock className="w-4 h-4" />
                    <span>Time</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[#191816]">
                    {formatEventTime(invitation.event_details.event_time)}
                  </p>
                </div>
              )}

              {invitation.venue_details?.venue_name && (
                <div className="bg-white border border-[#E5E1DA] rounded-xl p-4">
                  <div className="flex items-center gap-2 text-xs font-medium" style={{ color: theme.primary }}>
                    <MapPin className="w-4 h-4" />
                    <span>Venue</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[#191816]">
                    {invitation.venue_details.venue_name}
                  </p>
                </div>
              )}
            </div>

            {/* Countdown */}
            {countdown && !countdown.passed && (
              <div className="mt-8 inline-flex items-center gap-6 px-7 py-4 bg-white border border-[#E5E1DA] rounded-xl tabular-nums">
                <div>
                  <div className="font-display text-3xl font-semibold text-[#191816]">
                    {countdown.days}
                  </div>
                  <div className="text-[11px] uppercase tracking-wider text-[#5C5852]">Days</div>
                </div>
                <div className="w-px h-8 bg-[#E5E1DA]" />
                <div>
                  <div className="font-display text-3xl font-semibold text-[#191816]">
                    {countdown.hours}
                  </div>
                  <div className="text-[11px] uppercase tracking-wider text-[#5C5852]">Hours</div>
                </div>
                <div className="w-px h-8 bg-[#E5E1DA]" />
                <div>
                  <div className="font-display text-3xl font-semibold text-[#191816]">
                    {countdown.minutes}
                  </div>
                  <div className="text-[11px] uppercase tracking-wider text-[#5C5852]">Mins</div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Family / Host Details */}
        {(invitation.event_details?.family_details || invitation.event_details?.host_names) && (
          <section className="py-12 sm:py-16 px-4 bg-white border-b border-[#E5E1DA]">
            <div className="max-w-2xl mx-auto text-center space-y-3">
              <Users className="w-5 h-5 mx-auto" style={{ color: theme.primary }} />
              <h2 className="font-display text-3xl font-semibold text-[#191816]">
                With Warm Wishes From
              </h2>
              {invitation.event_details.host_names && (
                <p className="text-base font-medium text-[#191816]">
                  {invitation.event_details.host_names}
                </p>
              )}
              {invitation.event_details.family_details && (
                <p className="text-sm sm:text-base text-[#5C5852] leading-relaxed whitespace-pre-line">
                  {invitation.event_details.family_details}
                </p>
              )}
            </div>
          </section>
        )}

        {/* Multi-Event Schedule */}
        {schedule.length > 0 && (
          <section className="py-12 sm:py-16 px-4 bg-[#FAF9F7] border-b border-[#E5E1DA]">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-8">
                <p
                  className="text-xs font-semibold tracking-[0.16em] uppercase"
                  style={{ color: theme.primary }}
                >
                  Itinerary
                </p>
                <h2 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#191816]">
                  Celebration Schedule
                </h2>
              </div>

              <div className="space-y-4">
                {schedule.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="bg-white border border-[#E5E1DA] rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <h3 className="font-display text-2xl font-semibold text-[#191816]">
                        {item.title}
                      </h3>
                      {item.venue && (
                        <p className="text-sm text-[#5C5852] mt-1">{item.venue}</p>
                      )}
                      {item.description && (
                        <p className="text-sm text-[#5C5852] mt-1.5">{item.description}</p>
                      )}
                    </div>
                    <div className="text-left sm:text-right shrink-0 tabular-nums">
                      {item.date && (
                        <div className="text-sm font-medium text-[#191816]">
                          {formatEventDate(item.date)}
                        </div>
                      )}
                      {item.time && (
                        <div className="text-xs font-medium mt-0.5" style={{ color: theme.primary }}>
                          {formatEventTime(item.time)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Venue & Directions */}
        {(invitation.venue_details?.venue_name || invitation.venue_details?.address) && (
          <section className="py-12 sm:py-16 px-4 bg-white border-b border-[#E5E1DA]">
            <div className="max-w-2xl mx-auto text-center">
              <MapPin className="w-5 h-5 mx-auto mb-3" style={{ color: theme.primary }} />
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#191816]">
                Venue & Directions
              </h2>
              {invitation.venue_details.venue_name && (
                <p className="mt-3 text-lg font-medium text-[#191816]">
                  {invitation.venue_details.venue_name}
                </p>
              )}
              {invitation.venue_details.address && (
                <p className="mt-1 text-sm sm:text-base text-[#5C5852]">
                  {invitation.venue_details.address}
                  {invitation.venue_details.city ? `, ${invitation.venue_details.city}` : ''}
                </p>
              )}
              {invitation.venue_details.directions_note && (
                <p className="mt-3 text-xs text-[#5C5852]">
                  {invitation.venue_details.directions_note}
                </p>
              )}
              {mapsUrl && (
                <div className="mt-6">
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white rounded-lg transition-opacity hover:opacity-90"
                    style={{ backgroundColor: theme.primary }}
                  >
                    <MapPin className="w-4 h-4" />
                    <span>Open in Google Maps</span>
                  </a>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Photo Gallery */}
        {gallery.length > 0 && (
          <section className="py-12 sm:py-16 px-4 bg-[#FAF9F7] border-b border-[#E5E1DA]">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-8">
                <Heart className="w-5 h-5 mx-auto mb-2" style={{ color: theme.primary }} />
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#191816]">
                  Captured Moments
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {gallery.map((img, i) => (
                  <button
                    key={img + i}
                    type="button"
                    onClick={() => setLightboxImg(img)}
                    className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E5E1DA] bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6D32]"
                  >
                    <img
                      src={img}
                      alt={`${invitation.couple_or_person_names} gallery ${i + 1}`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                    />
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Dress Code / Notes */}
        {(invitation.event_details?.dress_code || invitation.customization_data?.gift_note) && (
          <section className="py-10 px-4 bg-white border-b border-[#E5E1DA]">
            <div className="max-w-2xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-6 text-center">
              {invitation.event_details?.dress_code && (
                <div className="p-5 rounded-xl bg-[#FAF9F7] border border-[#E5E1DA]">
                  <h3 className="font-display text-xl font-semibold text-[#191816]">Dress Code</h3>
                  <p className="mt-1.5 text-sm text-[#5C5852]">
                    {invitation.event_details.dress_code}
                  </p>
                </div>
              )}
              {invitation.customization_data?.gift_note && (
                <div className="p-5 rounded-xl bg-[#FAF9F7] border border-[#E5E1DA]">
                  <h3 className="font-display text-xl font-semibold text-[#191816]">Note for Guests</h3>
                  <p className="mt-1.5 text-sm text-[#5C5852]">
                    {invitation.customization_data.gift_note}
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Guest RSVP */}
        {invitation.customization_data?.rsvp_enabled !== false && (
          <section className="py-12 sm:py-16 px-4 bg-[#FAF9F7]">
            <div className="max-w-lg mx-auto bg-white border border-[#E5E1DA] rounded-xl p-6 sm:p-8">
              <div className="text-center mb-6">
                <h2 className="font-display text-3xl font-semibold text-[#191816]">RSVP</h2>
                <p className="mt-1.5 text-sm text-[#5C5852]">
                  {invitation.customization_data?.rsvp_note ||
                    'Kindly let us know if you will be able to join the celebration.'}
                </p>
              </div>

              {rsvpSuccess ? (
                <div className="text-center py-6 space-y-3">
                  <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-700" />
                  <h3 className="font-display text-2xl font-semibold text-[#191816]">
                    Thank You for Responding
                  </h3>
                  <p className="text-sm text-[#5C5852]">
                    Your RSVP has been recorded for {invitation.couple_or_person_names}.
                  </p>
                  {rsvpWhatsAppUrl && (
                    <div className="pt-2">
                      <a
                        href={rsvpWhatsAppUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white rounded-lg transition-opacity hover:opacity-90"
                        style={{ backgroundColor: theme.primary }}
                      >
                        Send RSVP on WhatsApp
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleRsvpSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#5C5852] mb-1">
                      Your Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Enter your name"
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg focus:outline-none focus:border-[#8C6D32]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#5C5852] mb-1">
                        Will you attend?
                      </label>
                      <select
                        value={attendance}
                        onChange={(e) => setAttendance(e.target.value as typeof attendance)}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg bg-white focus:outline-none focus:border-[#8C6D32]"
                      >
                        <option value="attending">Joyfully Attending</option>
                        <option value="maybe">Tentative / Maybe</option>
                        <option value="not_attending">Unable to Attend</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#5C5852] mb-1">
                        Number of Guests
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={guestCount}
                        onChange={(e) => setGuestCount(Number(e.target.value) || 1)}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg tabular-nums focus:outline-none focus:border-[#8C6D32]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#5C5852] mb-1">
                      Blessings or Message (Optional)
                    </label>
                    <textarea
                      rows={3}
                      value={rsvpMessage}
                      onChange={(e) => setRsvpMessage(e.target.value)}
                      placeholder="Write a warm note for the celebration..."
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg focus:outline-none focus:border-[#8C6D32]"
                    />
                  </div>

                  {rsvpError && (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      {rsvpError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={rsvpSubmitting}
                    className="w-full py-3 text-sm font-medium text-white rounded-lg transition-opacity disabled:opacity-60"
                    style={{ backgroundColor: theme.primary }}
                  >
                    {rsvpSubmitting ? 'Submitting RSVP...' : 'Confirm RSVP'}
                  </button>
                </form>
              )}
            </div>
          </section>
        )}

        <footer className="py-8 text-center text-xs text-[#5C5852] border-t border-[#E5E1DA] bg-white space-y-1.5">
          {sanitizeExternalUrl(settings.logo_url) && (
            <img
              src={sanitizeExternalUrl(settings.logo_url)}
              alt={settings.business_name}
              referrerPolicy="no-referrer"
              className="h-7 w-auto mx-auto object-contain mb-1"
            />
          )}
          <p>
            Digital Invitation Crafted by{' '}
            <Link to="/" className="font-medium text-[#191816] hover:text-[#8C6D32]">
              {settings.business_name}
            </Link>
          </p>
          <p className="text-[11px] text-[#7A7168]">
            Hosted by {settings.business_name} · Available for 1 year
            {invitation.expires_at
              ? ` (Active until ${formatEventDate(invitation.expires_at.slice(0, 10))})`
              : ''}
          </p>
        </footer>
      </div>

      {/* Lightbox */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxImg(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            aria-label="Close photo"
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxImg}
            alt="Invitation gallery full view"
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[85vh] rounded-lg object-contain"
          />
        </div>
      )}
    </>
  );
}
