import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  MessageCircle,
  Music,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { adminApi } from '../../lib/api';
import {
  buildCustomerInvitationPath,
  buildWhatsAppUrl,
  formatPrice,
  generateInvitationCode,
  slugify,
  splitInvitationSlug,
  toTimeInputValue,
} from '../../lib/utils';
import {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  type Category,
  type CustomerInvitation,
  type DemoTemplate,
  type EnquiryOrder,
  type InvitationStatus,
  type MediaAsset,
  type RSVPResponse,
  type ScheduleEventItem,
  type WebsiteSettings,
} from '../../types';
import { AdminImageField } from './AdminImageField';

const EVENT_TYPES = [
  'Wedding',
  'Muslim / Nikah',
  'Engagement',
  'Birthday',
  'Anniversary',
  'Baby Shower',
  'Housewarming',
  'Save the Date',
  'Other Celebration',
];

function isCoupleEvent(eventType: string): boolean {
  return ['Wedding', 'Muslim / Nikah', 'Engagement', 'Anniversary', 'Save the Date'].includes(
    eventType
  );
}

interface TemplateEventPreset {
  title: string;
  time: string;
  note: string;
}

const PALACE_STORY_EVENTS: TemplateEventPreset[] = [
  { title: 'Mehendi', time: '16:00', note: 'Greens & florals encouraged' },
  { title: 'Haldi', time: '10:00', note: 'Yellow & ivory tones' },
  { title: 'Sangeet', time: '19:30', note: 'An evening of music and performances' },
  { title: 'Shaadi', time: '18:30', note: 'Festive Indian — pastels, ivory & gold' },
  { title: 'Reception', time: '19:30', note: 'Candlelit dinner and celebration' },
];

const ROYAL_IVORY_EVENTS: TemplateEventPreset[] = [
  { title: 'Welcome High Tea & Mehndi', time: '16:00', note: 'Courtyard celebration' },
  { title: 'Wedding Ceremony & Vows', time: '11:00', note: 'Morning ceremony' },
  { title: 'Grand Candlelight Reception', time: '19:30', note: 'Dinner & celebration' },
];

const NIKAH_EVENTS: TemplateEventPreset[] = [
  { title: 'Mehndi', time: '18:00', note: 'Traditional evening gathering' },
  { title: 'Nikah', time: '11:30', note: 'Sacred Nikah ceremony' },
  { title: 'Baraat', time: '18:30', note: 'Welcome of the groom & family' },
  { title: 'Walima', time: '19:30', note: 'Wedding banquet & reception' },
];

const ENGAGEMENT_EVENTS: TemplateEventPreset[] = [
  { title: 'Ring Ceremony', time: '18:00', note: 'Exchange of rings & blessings' },
  { title: 'Cocktail Evening', time: '19:30', note: 'Music & celebration' },
  { title: 'Engagement Dinner', time: '20:30', note: 'Family dinner & toast' },
];

const CELEBRATION_EVENTS: TemplateEventPreset[] = [
  { title: 'Welcome Gathering', time: '17:30', note: 'Arrival & refreshments' },
  { title: 'Main Celebration', time: '19:00', note: 'Ceremony & festivities' },
  { title: 'Dinner & Toast', time: '20:30', note: 'Dinner with family & friends' },
];

function getTemplateAvailableEvents(
  eventType: string,
  demo?: DemoTemplate,
  publishedUrl?: string
): { label: string; events: TemplateEventPreset[] } {
  const combinedUrl = `${demo?.preview_url || ''} ${publishedUrl || ''}`.toLowerCase();
  if (combinedUrl.includes('palace-story')) {
    return { label: 'Palace Story Template Events', events: PALACE_STORY_EVENTS };
  }
  if (demo?.demo_code === 'WED001' || combinedUrl.includes('live-demo')) {
    return { label: `${demo?.name || 'Template'} Events`, events: ROYAL_IVORY_EVENTS };
  }
  if (eventType === 'Muslim / Nikah') {
    return { label: 'Muslim / Nikah Ceremony Events', events: NIKAH_EVENTS };
  }
  if (eventType === 'Engagement') {
    return { label: 'Engagement Events', events: ENGAGEMENT_EVENTS };
  }
  if (isCoupleEvent(eventType)) {
    return { label: 'Wedding Template Events', events: PALACE_STORY_EVENTS };
  }
  return { label: `${eventType} Events`, events: CELEBRATION_EVENTS };
}

function defaultExpiryDate(): string {
  return new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10);
}

interface CustomerInvitationsSectionProps {
  invitations: CustomerInvitation[];
  demos: DemoTemplate[];
  settings: WebsiteSettings;
  mediaAssets: MediaAsset[];
  onRefresh: () => Promise<void>;
  onMediaUploaded: (asset: MediaAsset) => void;
  notify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminInvitationsSection({
  invitations,
  demos,
  settings,
  mediaAssets,
  onRefresh,
  onMediaUploaded,
  notify,
}: CustomerInvitationsSectionProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [rsvpModalInv, setRsvpModalInv] = useState<CustomerInvitation | null>(null);
  const [rsvps, setRsvps] = useState<RSVPResponse[]>([]);
  const [showEventPicker, setShowEventPicker] = useState(false);
  const [musicUploading, setMusicUploading] = useState(false);
  const [musicError, setMusicError] = useState('');
  const musicFileRef = useRef<HTMLInputElement | null>(null);
  const slugRetryCountRef = useRef(0);
  const [slugCheck, setSlugCheck] = useState<{
    checking: boolean;
    available: boolean | null;
    suggestions: string[];
  }>({ checking: false, available: null, suggestions: [] });

  const [form, setForm] = useState({
    id: '',
    demo_id: '',
    demo_code_snapshot: '',
    customer_name: '',
    customer_contact: '',
    event_type: 'Wedding',
    event_title: '',
    couple_or_person_names: '',
    partner_one_name: '',
    partner_two_name: '',
    partner_one_parents: '',
    partner_two_parents: '',
    slug_base: '',
    slug_code: '',
    slug_manual: false,
    slug_base_manual: false,
    slug: '',
    event_date: '',
    event_time: '',
    greeting_line: '',
    invitation_message: '',
    host_names: '',
    family_details: '',
    dress_code: '',
    schedule: [] as ScheduleEventItem[],
    venue_name: '',
    address: '',
    city: '',
    google_maps_url: '',
    directions_note: '',
    hero_photo: '',
    music_url: '',
    gallery_images: [] as string[],
    theme_accent: 'gold',
    rsvp_enabled: true,
    rsvp_note: '',
    gift_note: '',
    extra_notes: '',
    published_url: '',
    status: 'draft' as InvitationStatus,
    expires_at: '',
    seo_title: '',
    seo_description: '',
  });

  const canonicalDomain = (settings.seo_defaults?.canonical_domain || 'https://einvitehub.com').replace(
    /\/+$/,
    ''
  );

  const openCreate = () => {
    const firstDemo = demos[0];
    const initialCode = generateInvitationCode(6);
    slugRetryCountRef.current = 0;
    setShowEventPicker(false);
    setForm({
      id: '',
      demo_id: firstDemo?.id || '',
      demo_code_snapshot: firstDemo?.demo_code || 'BESPOKE',
      customer_name: '',
      customer_contact: '',
      event_type: 'Wedding',
      event_title: '',
      couple_or_person_names: '',
      partner_one_name: '',
      partner_two_name: '',
      partner_one_parents: '',
      partner_two_parents: '',
      slug_base: '',
      slug_code: initialCode,
      slug_manual: false,
      slug_base_manual: false,
      slug: '',
      event_date: '',
      event_time: '',
      greeting_line: '',
      invitation_message: '',
      host_names: '',
      family_details: '',
      dress_code: '',
      schedule: [],
      venue_name: '',
      address: '',
      city: '',
      google_maps_url: '',
      directions_note: '',
      hero_photo: '',
      music_url: '',
      gallery_images: [],
      theme_accent: 'gold',
      rsvp_enabled: true,
      rsvp_note: '',
      gift_note: '',
      extra_notes: '',
      published_url: '',
      status: 'draft',
      expires_at: defaultExpiryDate(),
      seo_title: '',
      seo_description: '',
    });
    setSlugCheck({ checking: false, available: null, suggestions: [] });
    setEditing(true);
  };

  const openEdit = (inv: CustomerInvitation) => {
    const split = splitInvitationSlug(inv.slug);
    const ed = inv.event_details || {};
    const parsedNames = String(inv.couple_or_person_names || '')
      .split(/\s*(?:&|\band\b)\s*/i)
      .filter(Boolean);
    slugRetryCountRef.current = 0;
    setShowEventPicker(false);
    setForm({
      id: inv.id,
      demo_id: inv.demo_id || '',
      demo_code_snapshot: inv.demo_code_snapshot || 'BESPOKE',
      customer_name: inv.customer_name || '',
      customer_contact: inv.customer_contact || '',
      event_type: inv.event_type || 'Wedding',
      event_title: inv.event_title || '',
      couple_or_person_names: inv.couple_or_person_names || '',
      partner_one_name: ed.partner_one_name || parsedNames[0] || '',
      partner_two_name: ed.partner_two_name || parsedNames[1] || '',
      partner_one_parents: ed.partner_one_parents || '',
      partner_two_parents: ed.partner_two_parents || '',
      slug_base: split.names,
      slug_code: split.code,
      slug_manual: true,
      slug_base_manual: true,
      slug: inv.slug || '',
      event_date: ed.event_date || '',
      event_time: toTimeInputValue(ed.event_time) || ed.event_time || '',
      greeting_line: ed.greeting_line || '',
      invitation_message: ed.invitation_message || '',
      host_names: ed.host_names || '',
      family_details: ed.family_details || '',
      dress_code: ed.dress_code || '',
      schedule: (ed.schedule || []).map((s) => ({
        ...s,
        time: toTimeInputValue(s.time) || s.time || '',
      })),
      venue_name: inv.venue_details?.venue_name || '',
      address: inv.venue_details?.address || '',
      city: inv.venue_details?.city || '',
      google_maps_url: inv.venue_details?.google_maps_url || '',
      directions_note: inv.venue_details?.directions_note || '',
      hero_photo: inv.customization_data?.hero_photo || '',
      music_url: inv.customization_data?.music_url || '',
      gallery_images: inv.gallery_images || [],
      theme_accent: inv.customization_data?.theme_accent || 'gold',
      rsvp_enabled: inv.customization_data?.rsvp_enabled !== false,
      rsvp_note: inv.customization_data?.rsvp_note || '',
      gift_note: inv.customization_data?.gift_note || '',
      extra_notes: inv.customization_data?.extra_notes || '',
      published_url: inv.published_url || '',
      status: inv.status,
      expires_at: inv.expires_at ? inv.expires_at.slice(0, 10) : defaultExpiryDate(),
      seo_title: inv.seo_title || '',
      seo_description: inv.seo_description || '',
    });
    setSlugCheck({ checking: false, available: true, suggestions: [] });
    setEditing(true);
  };

  useEffect(() => {
    if (!editing || !form.slug.trim()) {
      setSlugCheck({ checking: false, available: null, suggestions: [] });
      return;
    }
    let active = true;
    const timer = setTimeout(async () => {
      setSlugCheck((s) => ({ ...s, checking: true }));
      try {
        const res = await adminApi.checkInvitationSlug(form.slug, form.id || undefined);
        if (!active) return;
        if (!res.available && !form.id && !form.slug_manual && form.slug_base && slugRetryCountRef.current < 10) {
          slugRetryCountRef.current += 1;
          const nextCode = generateInvitationCode(6);
          setForm((f) => ({
            ...f,
            slug_code: nextCode,
            slug: f.slug_base ? `${f.slug_base}-${nextCode}` : '',
          }));
          return;
        }
        setSlugCheck({ checking: false, available: res.available, suggestions: res.suggestions });
      } catch {
        if (active) {
          setSlugCheck({ checking: false, available: null, suggestions: [] });
        }
      }
    }, 280);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [editing, form.slug, form.id, form.slug_manual, form.slug_base]);

  const handleSave = async (e: React.FormEvent, nextStatus?: InvitationStatus) => {
    e.preventDefault();
    const coupleMode = isCoupleEvent(form.event_type);
    const composedNames = coupleMode
      ? [form.partner_one_name.trim(), form.partner_two_name.trim()].filter(Boolean).join(' & ')
      : form.couple_or_person_names.trim();

    if (!composedNames) {
      notify(coupleMode ? 'Both couple names are required.' : 'Honoree / Celebration names are required.', 'error');
      return;
    }

    const baseFromForm = form.slug_base || slugify(composedNames);
    const finalSlug = slugify(
      form.slug || (baseFromForm ? `${baseFromForm}-${form.slug_code || generateInvitationCode(6)}` : '')
    );
    const lastHyphen = finalSlug.lastIndexOf('-');
    if (!finalSlug || lastHyphen <= 0 || lastHyphen >= finalSlug.length - 1) {
      notify('URL slug must be in <names>-<code> format (e.g. rahul-priya-sdf52a).', 'error');
      return;
    }

    setSaving(true);
    try {
      const selectedDemo = demos.find((d) => d.id === form.demo_id);
      const payload: Partial<CustomerInvitation> = {
        demo_id: form.demo_id || null,
        demo_code_snapshot: selectedDemo?.demo_code || form.demo_code_snapshot || 'BESPOKE',
        customer_name: form.customer_name,
        customer_contact: form.customer_contact,
        event_type: form.event_type,
        event_title: form.event_title || `${form.event_type} Celebration`,
        couple_or_person_names: composedNames,
        slug: finalSlug,
        event_details: {
          event_date: form.event_date,
          event_time: form.event_time,
          greeting_line: form.greeting_line,
          invitation_message: form.invitation_message,
          partner_one_name: coupleMode ? form.partner_one_name.trim() : undefined,
          partner_two_name: coupleMode ? form.partner_two_name.trim() : undefined,
          partner_one_parents: coupleMode ? form.partner_one_parents.trim() : undefined,
          partner_two_parents: coupleMode ? form.partner_two_parents.trim() : undefined,
          host_names: form.host_names,
          family_details: form.family_details,
          dress_code: form.dress_code,
          schedule: form.schedule,
        },
        venue_details: {
          venue_name: form.venue_name,
          address: form.address,
          city: form.city,
          google_maps_url: form.google_maps_url,
          directions_note: form.directions_note,
        },
        gallery_images: form.gallery_images,
        customization_data: {
          hero_photo: form.hero_photo,
          music_url: form.music_url.trim(),
          theme_accent: form.theme_accent,
          rsvp_enabled: form.rsvp_enabled,
          rsvp_note: form.rsvp_note,
          gift_note: form.gift_note,
          extra_notes: form.extra_notes,
        },
        published_url: form.published_url,
        status: nextStatus || form.status,
        expires_at: form.expires_at ? new Date(`${form.expires_at}T23:59:59Z`).toISOString() : null,
        seo_title: form.seo_title,
        seo_description: form.seo_description,
      };

      if (form.id) {
        await adminApi.updateInvitation(form.id, payload);
        notify('Customer invitation updated.');
      } else {
        await adminApi.createInvitation(payload);
        notify('Customer invitation created.');
      }
      setEditing(false);
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (inv: CustomerInvitation) => {
    if (!window.confirm(`Delete personalized invitation for "${inv.couple_or_person_names}"?`)) return;
    try {
      await adminApi.deleteInvitation(inv.id);
      notify('Customer invitation deleted.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const handleCopyLink = async (inv: CustomerInvitation) => {
    const path = buildCustomerInvitationPath(inv.slug);
    const fullUrl = `${canonicalDomain}${path}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedId(inv.id);
      notify(`Copied URL: ${fullUrl}`);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      notify('Unable to copy automatically. Copy from the address preview.', 'error');
    }
  };

  const openRsvps = async (inv: CustomerInvitation) => {
    setRsvpModalInv(inv);
    try {
      const res = await adminApi.getInvitationRsvps(inv.id);
      setRsvps(res.rsvps);
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const addScheduleRow = (preset?: TemplateEventPreset) => {
    setForm((f) => ({
      ...f,
      schedule: [
        ...f.schedule,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: preset?.title || '',
          date: f.event_date,
          time: preset?.time || '',
          venue: f.venue_name,
          description: preset?.note || '',
        },
      ],
    }));
    setShowEventPicker(false);
  };

  const addAllTemplateEvents = (presets: TemplateEventPreset[]) => {
    setForm((f) => {
      const existing = new Set(f.schedule.map((item) => item.title.trim().toLowerCase()));
      const additions = presets
        .filter((p) => !existing.has(p.title.toLowerCase()))
        .map((p, i) => ({
          id: `${Date.now()}-${i}`,
          title: p.title,
          date: f.event_date,
          time: p.time,
          venue: f.venue_name,
          description: p.note,
        }));
      return {
        ...f,
        schedule: [...f.schedule, ...additions],
      };
    });
    setShowEventPicker(false);
  };

  const handleGalleryUpload = async (file: File) => {
    try {
      const asset = await adminApi.uploadMediaFile(file);
      onMediaUploaded(asset);
      setForm((f) => ({ ...f, gallery_images: [...f.gallery_images, asset.url] }));
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const handleMusicUpload = async (file: File) => {
    setMusicUploading(true);
    setMusicError('');
    try {
      const asset = await adminApi.uploadAudioFile(file);
      onMediaUploaded(asset);
      setForm((f) => ({ ...f, music_url: asset.url }));
      notify('Background music MP3 uploaded.');
    } catch (err) {
      const msg = (err as Error).message;
      setMusicError(msg);
      notify(msg, 'error');
    } finally {
      setMusicUploading(false);
      if (musicFileRef.current) musicFileRef.current.value = '';
    }
  };

  if (editing) {
    const coupleMode = isCoupleEvent(form.event_type);
    const selectedDemo = demos.find((d) => d.id === form.demo_id);
    const availableTemplate = getTemplateAvailableEvents(
      form.event_type,
      selectedDemo,
      form.published_url
    );
    const previewSlug =
      form.slug ||
      (form.slug_base
        ? `${form.slug_base}-${form.slug_code || 'xxxxxx'}`
        : `rahul-priya-${form.slug_code || 'sdf52a'}`);
    const previewPath = buildCustomerInvitationPath(previewSlug);
    const previewFullUrl = `${canonicalDomain}${previewPath}`;

    return (
      <div className="bg-white border border-[#E5E1DA] rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E5E1DA]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#191816]">
              {form.id ? `Edit Invitation: ${form.couple_or_person_names}` : 'Create Personalized Customer Invitation'}
            </h2>
            <p className="text-xs text-[#5C5852] mt-0.5">
              Final short link preview:{' '}
              <span className="font-mono-tabular text-[#191816]">{previewFullUrl}</span>
            </p>
          </div>
          <button type="button" onClick={() => setEditing(false)} className="p-2 text-[#5C5852]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => handleSave(e)} className="mt-6 space-y-6">
          {/* Customer & Design Link */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Customer Name (Internal) *
              </label>
              <input
                type="text"
                required
                value={form.customer_name}
                onChange={(e) => setForm((f) => ({ ...f, customer_name: e.target.value }))}
                placeholder="Client full name"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Customer WhatsApp / Contact (Private)
              </label>
              <input
                type="text"
                value={form.customer_contact}
                onChange={(e) => setForm((f) => ({ ...f, customer_contact: e.target.value }))}
                placeholder="e.g. +91 98765 43210 (receives guest RSVPs)"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Selected Demo Design
              </label>
              <select
                value={form.demo_id}
                onChange={(e) => {
                  const id = e.target.value;
                  const demo = demos.find((d) => d.id === id);
                  setForm((f) => ({
                    ...f,
                    demo_id: id,
                    demo_code_snapshot: demo?.demo_code || f.demo_code_snapshot || 'BESPOKE',
                  }));
                }}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E1DA] rounded-lg"
              >
                <option value="">Custom Bespoke Build</option>
                {demos.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.demo_code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Celebration Type & Event Title */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Celebration Type *
              </label>
              <select
                value={form.event_type}
                onChange={(e) => setForm((f) => ({ ...f, event_type: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E1DA] rounded-lg"
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Event Title / Subtitle
              </label>
              <input
                type="text"
                value={form.event_title}
                onChange={(e) => setForm((f) => ({ ...f, event_title: e.target.value }))}
                placeholder={coupleMode ? 'e.g. Wedding Celebration' : 'e.g. Milestone Celebration'}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
          </div>

          {/* Separate Couple Names & Parents Names (or Honoree Name for non-couple events) */}
          {coupleMode ? (
            <div className="p-4 rounded-xl bg-[#FAF9F7] border border-[#E5E1DA] space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5C5852] mb-1">
                    Bride / Partner 1 Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.partner_one_name}
                    onChange={(e) => {
                      const p1 = e.target.value;
                      setForm((f) => {
                        const composed = [p1.trim(), f.partner_two_name.trim()]
                          .filter(Boolean)
                          .join(' & ');
                        const autoBase = !f.id && !f.slug_base_manual && !f.slug_manual ? slugify(composed) : f.slug_base;
                        return {
                          ...f,
                          partner_one_name: p1,
                          couple_or_person_names: composed,
                          slug_base: autoBase,
                          slug:
                            !f.id && !f.slug_manual
                              ? autoBase
                                ? `${autoBase}-${f.slug_code}`
                                : ''
                              : f.slug,
                        };
                      });
                    }}
                    placeholder="e.g. Priya"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E1DA] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5C5852] mb-1">
                    Bride / Partner 1 Parents Name
                  </label>
                  <input
                    type="text"
                    value={form.partner_one_parents}
                    onChange={(e) => setForm((f) => ({ ...f, partner_one_parents: e.target.value }))}
                    placeholder="e.g. D/O Mr. Rajesh & Mrs. Sunita Sharma"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E1DA] rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5C5852] mb-1">
                    Groom / Partner 2 Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.partner_two_name}
                    onChange={(e) => {
                      const p2 = e.target.value;
                      setForm((f) => {
                        const composed = [f.partner_one_name.trim(), p2.trim()]
                          .filter(Boolean)
                          .join(' & ');
                        const autoBase = !f.id && !f.slug_base_manual && !f.slug_manual ? slugify(composed) : f.slug_base;
                        return {
                          ...f,
                          partner_two_name: p2,
                          couple_or_person_names: composed,
                          slug_base: autoBase,
                          slug:
                            !f.id && !f.slug_manual
                              ? autoBase
                                ? `${autoBase}-${f.slug_code}`
                                : ''
                              : f.slug,
                        };
                      });
                    }}
                    placeholder="e.g. Rahul"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E1DA] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5C5852] mb-1">
                    Groom / Partner 2 Parents Name
                  </label>
                  <input
                    type="text"
                    value={form.partner_two_parents}
                    onChange={(e) => setForm((f) => ({ ...f, partner_two_parents: e.target.value }))}
                    placeholder="e.g. S/O Mr. Arvind & Mrs. Kavita Mehta"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E1DA] rounded-lg"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Honoree / Celebration Names *
              </label>
              <input
                type="text"
                required
                value={form.couple_or_person_names}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((f) => {
                    const autoBase =
                      !f.id && !f.slug_base_manual && !f.slug_manual ? slugify(val) : f.slug_base;
                    return {
                      ...f,
                      couple_or_person_names: val,
                      slug_base: autoBase,
                      slug:
                        !f.id && !f.slug_manual
                          ? autoBase
                            ? `${autoBase}-${f.slug_code}`
                            : ''
                          : f.slug,
                    };
                  });
                }}
                placeholder="e.g. Aarav’s 1st Birthday"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
          )}

          {/* Unique Slug Generator & Checker */}
          <div className="p-4 rounded-xl bg-[#FAF9F7] border border-[#E5E1DA] space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
              {!form.id && (
                <div>
                  <label className="block text-xs font-medium text-[#5C5852] mb-1">
                    URL Name Part (Auto-appends 6-char code)
                  </label>
                  <input
                    type="text"
                    value={form.slug_base}
                    onChange={(e) => {
                      const base = slugify(e.target.value);
                      slugRetryCountRef.current = 0;
                      setForm((f) => ({
                        ...f,
                        slug_base: base,
                        slug_base_manual: true,
                        slug_manual: false,
                        slug: base ? `${base}-${f.slug_code}` : '',
                      }));
                    }}
                    placeholder="rahul-priya"
                    className="w-full px-3.5 py-2 text-sm font-mono-tabular bg-white border border-[#E5E1DA] rounded-lg"
                  />
                </div>
              )}

              <div className={form.id ? 'md:col-span-2' : ''}>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-[#5C5852]">
                    Final Saved Slug (Editable) *
                  </label>
                  {!form.id && (
                    <button
                      type="button"
                      onClick={() => {
                        const newCode = generateInvitationCode(6);
                        slugRetryCountRef.current = 0;
                        setForm((f) => {
                          const base =
                            f.slug_base ||
                            splitInvitationSlug(f.slug || slugify(f.couple_or_person_names)).names;
                          return {
                            ...f,
                            slug_base: base,
                            slug_code: newCode,
                            slug_manual: false,
                            slug: base ? `${base}-${newCode}` : '',
                          };
                        });
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5C1E2E] hover:underline"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>New Random Code</span>
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={form.slug}
                  onChange={(e) => {
                    const manual = slugify(e.target.value);
                    const parts = splitInvitationSlug(manual);
                    setForm((f) => ({
                      ...f,
                      slug_manual: true,
                      slug: manual,
                      slug_base: parts.names,
                      slug_code: parts.code,
                    }));
                  }}
                  placeholder="rahul-priya-sdf52a"
                  className="w-full px-3.5 py-2 text-sm font-mono-tabular bg-white border border-[#E5E1DA] rounded-lg"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-[#E5E1DA]/70 text-xs">
              <div className="text-[#5C5852]">
                Final short link:{' '}
                <span className="font-mono-tabular font-medium text-[#191816] select-all">
                  {previewFullUrl}
                </span>
              </div>
              <div>
                {slugCheck.checking ? (
                  <span className="text-[#5C5852]">Checking availability...</span>
                ) : slugCheck.available === true ? (
                  <span className="text-emerald-700 font-medium">Unique slug available</span>
                ) : slugCheck.available === false ? (
                  <div className="text-red-700">
                    <span>Slug already taken. Suggestions: </span>
                    {slugCheck.suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          const parts = splitInvitationSlug(s);
                          setForm((f) => ({
                            ...f,
                            slug: s,
                            slug_base: parts.names,
                            slug_code: parts.code,
                          }));
                        }}
                        className="underline font-mono-tabular mr-2 text-[#191816]"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {/* Event Date, Time & Greeting */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">Event Date</label>
              <input
                type="date"
                value={form.event_date}
                onChange={(e) => setForm((f) => ({ ...f, event_date: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">Event Time</label>
              <input
                type="time"
                value={toTimeInputValue(form.event_time) || form.event_time}
                onChange={(e) => setForm((f) => ({ ...f, event_time: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Opening Greeting Line
              </label>
              <input
                type="text"
                value={form.greeting_line}
                onChange={(e) => setForm((f) => ({ ...f, greeting_line: e.target.value }))}
                placeholder={
                  form.event_type === 'Muslim / Nikah'
                    ? 'In the name of Allah, the Most Merciful'
                    : 'Together with our families'
                }
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1">
              Invitation Message
            </label>
            <textarea
              rows={3}
              value={form.invitation_message}
              onChange={(e) => setForm((f) => ({ ...f, invitation_message: e.target.value }))}
              placeholder="Warmly invite your guests with a personal note..."
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
            />
          </div>

          {/* Host / Family Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                {coupleMode ? 'Additional Hosts (Optional)' : 'Hosted By'}
              </label>
              <input
                type="text"
                value={form.host_names}
                onChange={(e) => setForm((f) => ({ ...f, host_names: e.target.value }))}
                placeholder={coupleMode ? 'Additional host names if any' : 'Names of parents or hosts'}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Dress Code (Optional)
              </label>
              <input
                type="text"
                value={form.dress_code}
                onChange={(e) => setForm((f) => ({ ...f, dress_code: e.target.value }))}
                placeholder="e.g. Formal Pastel / Traditional Attire"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1">
              Family / Additional Celebration Details
            </label>
            <textarea
              rows={2}
              value={form.family_details}
              onChange={(e) => setForm((f) => ({ ...f, family_details: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
            />
          </div>

          {/* Ceremony / Event Schedule */}
          <div className="p-4 rounded-xl bg-[#FAF9F7] border border-[#E5E1DA] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-sans text-sm font-semibold text-[#191816]">
                {coupleMode ? 'Ceremony & Event Schedule' : 'Event Schedule (Optional)'}
              </h3>
              <button
                type="button"
                onClick={() => setShowEventPicker((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white border border-[#E5E1DA] rounded-md hover:bg-[#F3F1ED]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Event</span>
              </button>
            </div>

            {showEventPicker && (
              <div className="p-3.5 rounded-lg bg-white border border-[#E2D8C8] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5E544C]">
                    {availableTemplate.label}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => addAllTemplateEvents(availableTemplate.events)}
                      className="px-2.5 py-1 text-[11px] font-medium text-[#5C1E2E] bg-[#FAF6F0] border border-[#DED5C8] rounded hover:bg-[#F2ECE2]"
                    >
                      Add All Template Events
                    </button>
                    <button
                      type="button"
                      onClick={() => addScheduleRow()}
                      className="px-2.5 py-1 text-[11px] font-medium text-[#191816] bg-white border border-[#E5E1DA] rounded hover:bg-[#F3F1ED]"
                    >
                      + Custom Blank Event
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {availableTemplate.events.map((preset) => {
                    const alreadyAdded = form.schedule.some(
                      (item) => item.title.trim().toLowerCase() === preset.title.toLowerCase()
                    );
                    return (
                      <button
                        key={preset.title}
                        type="button"
                        onClick={() => addScheduleRow(preset)}
                        className="text-left p-2.5 rounded-lg border border-[#E5E1DA] hover:border-[#5C1E2E] hover:bg-[#FAF6F0]/60 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-semibold text-[#191816]">{preset.title}</span>
                          {alreadyAdded && (
                            <span className="text-[10px] font-medium text-emerald-700">Added</span>
                          )}
                        </div>
                        {preset.note && (
                          <p className="text-[11px] text-[#5C5852] mt-0.5 line-clamp-1">{preset.note}</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {form.schedule.map((item, idx) => (
              <div
                key={item.id || idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-white p-3 rounded-lg border border-[#E5E1DA]"
              >
                <input
                  type="text"
                  placeholder="Event name (e.g. Mehendi / Shaadi)"
                  value={item.title}
                  onChange={(e) => {
                    const next = [...form.schedule];
                    next[idx] = { ...next[idx], title: e.target.value };
                    setForm((f) => ({ ...f, schedule: next }));
                  }}
                  className="sm:col-span-3 px-2.5 py-1.5 text-xs border border-[#E5E1DA] rounded"
                />
                <input
                  type="date"
                  value={item.date}
                  onChange={(e) => {
                    const next = [...form.schedule];
                    next[idx] = { ...next[idx], date: e.target.value };
                    setForm((f) => ({ ...f, schedule: next }));
                  }}
                  className="sm:col-span-2 px-2.5 py-1.5 text-xs border border-[#E5E1DA] rounded"
                />
                <input
                  type="time"
                  value={toTimeInputValue(item.time) || item.time}
                  onChange={(e) => {
                    const next = [...form.schedule];
                    next[idx] = { ...next[idx], time: e.target.value };
                    setForm((f) => ({ ...f, schedule: next }));
                  }}
                  className="sm:col-span-2 px-2.5 py-1.5 text-xs border border-[#E5E1DA] rounded bg-white"
                />
                <input
                  type="text"
                  placeholder="Venue"
                  value={item.venue}
                  onChange={(e) => {
                    const next = [...form.schedule];
                    next[idx] = { ...next[idx], venue: e.target.value };
                    setForm((f) => ({ ...f, schedule: next }));
                  }}
                  className="sm:col-span-2 px-2.5 py-1.5 text-xs border border-[#E5E1DA] rounded"
                />
                <input
                  type="text"
                  placeholder="Note / Dress code"
                  value={item.description || ''}
                  onChange={(e) => {
                    const next = [...form.schedule];
                    next[idx] = { ...next[idx], description: e.target.value };
                    setForm((f) => ({ ...f, schedule: next }));
                  }}
                  className="sm:col-span-2 px-2.5 py-1.5 text-xs border border-[#E5E1DA] rounded"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm((f) => ({ ...f, schedule: f.schedule.filter((_, i) => i !== idx) }))
                  }
                  className="sm:col-span-1 flex items-center justify-center text-red-600 hover:bg-red-50 rounded"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Venue Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">Venue Name</label>
              <input
                type="text"
                value={form.venue_name}
                onChange={(e) => setForm((f) => ({ ...f, venue_name: e.target.value }))}
                placeholder="Grand Ballroom / Residence"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Google Maps URL
              </label>
              <input
                type="url"
                value={form.google_maps_url}
                onChange={(e) => setForm((f) => ({ ...f, google_maps_url: e.target.value }))}
                placeholder="https://maps.google.com/..."
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">Street Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">City</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
          </div>

          {/* Customer Photos */}
          <AdminImageField
            label="Primary Customer / Couple Photograph"
            value={form.hero_photo}
            onChange={(url) => setForm((f) => ({ ...f, hero_photo: url }))}
            mediaAssets={mediaAssets}
            onMediaUploaded={onMediaUploaded}
          />

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#5C5852]">
              Customer Photo Gallery
            </label>
            <div className="flex flex-wrap gap-3">
              {form.gallery_images.map((url, idx) => (
                <div
                  key={url + idx}
                  className="relative w-24 h-20 rounded-lg overflow-hidden border border-[#E5E1DA]"
                >
                  <img
                    src={url}
                    alt={`Customer photo ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        gallery_images: f.gallery_images.filter((_, i) => i !== idx),
                      }))
                    }
                    className="absolute top-1 right-1 p-1 rounded bg-black/70 text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
            <label className="inline-block px-3 py-1.5 text-xs font-medium bg-[#F3F1ED] border border-[#E5E1DA] rounded-lg cursor-pointer hover:bg-[#EAE5DC]">
              Upload Gallery Photo
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleGalleryUpload(file);
                }}
              />
            </label>
          </div>

          {/* Background Music (MP3) */}
          <div className="space-y-2 pt-2 border-t border-[#E5E1DA]">
            <label className="block text-xs font-medium text-[#5C5852]">
              Background Music (MP3)
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={form.music_url}
                  onChange={(e) => {
                    setMusicError('');
                    setForm((f) => ({ ...f, music_url: e.target.value }));
                  }}
                  placeholder="Upload an MP3 or paste music URL..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E1DA] rounded-lg focus:outline-none focus:border-[#8C6D32]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <input
                  ref={musicFileRef}
                  type="file"
                  accept=".mp3"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleMusicUpload(file);
                  }}
                />
                <button
                  type="button"
                  disabled={musicUploading}
                  onClick={() => musicFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#191816] text-white rounded-lg hover:bg-[#2F2D29] disabled:opacity-60"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {musicUploading ? 'Uploading MP3...' : form.music_url ? 'Replace MP3' : 'Upload MP3'}
                  </span>
                </button>
                {form.music_url && (
                  <button
                    type="button"
                    onClick={() => {
                      setMusicError('');
                      setForm((f) => ({ ...f, music_url: '' }));
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
            {form.music_url && (
              <div className="flex items-center gap-2.5 pt-1">
                <Music className="w-4 h-4 text-[#8C6D32] shrink-0" />
                <audio controls preload="none" src={form.music_url} className="h-8 w-full max-w-sm" />
              </div>
            )}
            <p className="text-[11px] text-[#5C5852]">
              Optional .mp3 audio file (max 10 MB) uploaded to einvite-media, or leave blank for no custom music.
            </p>
            {musicError && <p className="text-xs text-red-700">{musicError}</p>}
          </div>

          {/* Theme, RSVP & External Hosted Override */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#E5E1DA]">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Accent Palette
              </label>
              <select
                value={form.theme_accent}
                onChange={(e) => setForm((f) => ({ ...f, theme_accent: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E1DA] rounded-lg"
              >
                <option value="gold">Champagne Gold</option>
                <option value="emerald">Royal Emerald</option>
                <option value="rose">Rose Blush</option>
                <option value="charcoal">Classic Charcoal</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Publication Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as InvitationStatus }))}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E1DA] rounded-lg"
              >
                <option value="draft">Draft</option>
                <option value="published">Published Live</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <label className="flex items-center gap-2.5 px-4 py-2.5 border border-[#E5E1DA] rounded-lg cursor-pointer self-end">
              <input
                type="checkbox"
                checked={form.rsvp_enabled}
                onChange={(e) => setForm((f) => ({ ...f, rsvp_enabled: e.target.checked }))}
              />
              <span className="text-sm font-medium text-[#191816]">Enable Guest RSVP</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Hosting Expiry Date (1-Year Standard)
              </label>
              <input
                type="date"
                value={form.expires_at}
                onChange={(e) => setForm((f) => ({ ...f, expires_at: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg tabular-nums"
              />
              <p className="text-[11px] text-[#5C5852] mt-1">
                Invitations are hosted for 1 year from publication and expire automatically after this date.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                External Custom Invitation URL Override (Optional)
              </label>
              <input
                type="url"
                value={form.published_url}
                onChange={(e) => setForm((f) => ({ ...f, published_url: e.target.value }))}
                placeholder="Leave blank to use E-Invite Hub’s built-in renderer"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-[#E5E1DA]">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={(e) => handleSave(e, 'draft')}
              className="px-4 py-2.5 text-sm border border-[#E5E1DA] bg-[#FAF9F7] rounded-lg"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={(e) => handleSave(e, 'published')}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#191816] rounded-lg"
            >
              {saving ? 'Saving...' : 'Publish Invitation'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#191816]">
            Customer Invitations
          </h2>
          <p className="text-sm text-[#5C5852]">
            Create and publish personalized client invitations with unique shareable URLs—kept completely separate from your original demo designs.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#191816] rounded-lg self-start"
        >
          <Plus className="w-4 h-4" />
          <span>New Customer Invitation</span>
        </button>
      </div>

      {invitations.length === 0 ? (
        <div className="bg-white border border-[#E5E1DA] rounded-xl p-12 text-center">
          <p className="font-display text-2xl font-semibold text-[#191816]">
            No Personalized Invitations Yet
          </p>
          <p className="mt-2 text-sm text-[#5C5852] max-w-md mx-auto">
            When a customer books a design, create their personalized invitation here to generate a dedicated public guest URL.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#191816] rounded-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Create Customer Invitation</span>
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E5E1DA] rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-[#E5E1DA] text-xs font-semibold text-[#5C5852] bg-[#FAF9F7]">
                <th className="py-3 px-4">Celebration & Customer</th>
                <th className="py-3 px-4">Design</th>
                <th className="py-3 px-4">Shareable URL</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E1DA] text-sm">
              {invitations.map((inv) => {
                const path = buildCustomerInvitationPath(inv.slug);
                const fullUrl = `${canonicalDomain}${path}`;
                const waDeliveryUrl = buildWhatsAppUrl(
                  inv.customer_contact || settings.whatsapp_number,
                  `Hello ${inv.customer_name || ''}! Your personalized E-Invite Hub invitation for ${inv.couple_or_person_names} is now live:\n\n${fullUrl}`
                );
                return (
                  <tr key={inv.id} className="hover:bg-[#FAF9F7]/60">
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#191816]">{inv.couple_or_person_names}</div>
                      <div className="text-xs text-[#5C5852]">
                        {inv.event_type} · Client: {inv.customer_name}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-xs">
                      {inv.demo_code_snapshot || 'BESPOKE'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono-tabular text-xs text-[#5C5852] truncate max-w-[260px]" title={fullUrl}>
                          {fullUrl}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyLink(inv)}
                          title="Copy final short URL"
                          className="p-1 rounded hover:bg-[#F3F1ED] text-[#191816]"
                        >
                          {copiedId === inv.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span
                        className={
                          inv.status === 'published'
                            ? 'text-emerald-700 font-medium capitalize'
                            : inv.status === 'draft'
                              ? 'text-amber-700 font-medium capitalize'
                              : 'text-[#5C5852] capitalize'
                        }
                      >
                        {inv.status}
                      </span>
                      {inv.expires_at && (
                        <div className="text-[11px] text-[#5C5852] font-mono-tabular mt-0.5">
                          {new Date(inv.expires_at).getTime() < Date.now() ? (
                            <span className="text-red-700">Expired {inv.expires_at.slice(0, 10)}</span>
                          ) : (
                            <span>Expires {inv.expires_at.slice(0, 10)}</span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openRsvps(inv)}
                          title="View Guest RSVPs"
                          className="p-1.5 rounded-md text-[#5C5852] hover:bg-[#F3F1ED]"
                        >
                          <Users className="w-4 h-4" />
                        </button>
                        {waDeliveryUrl && inv.status === 'published' && (
                          <a
                            href={waDeliveryUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Share link via WhatsApp"
                            className="p-1.5 rounded-md text-[#8C6D32] hover:bg-[#F3F1ED]"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}
                        {inv.status === 'published' && (
                          <a
                            href={path}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open Published Invitation"
                            className="p-1.5 rounded-md text-[#5C5852] hover:bg-[#F3F1ED]"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(inv)}
                          title="Edit Invitation"
                          className="p-1.5 rounded-md text-[#5C5852] hover:bg-[#F3F1ED]"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(inv)}
                          title="Delete Invitation"
                          className="p-1.5 rounded-md text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* RSVP Viewer Modal */}
      {rsvpModalInv && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E1DA] rounded-xl max-w-xl w-full p-6 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E1DA]">
              <h3 className="font-display text-2xl font-semibold text-[#191816]">
                Guest RSVPs — {rsvpModalInv.couple_or_person_names}
              </h3>
              <button
                type="button"
                onClick={() => setRsvpModalInv(null)}
                className="p-1.5 text-[#5C5852]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 overflow-y-auto flex-1">
              {rsvps.length === 0 ? (
                <p className="text-sm text-[#5C5852] py-6 text-center">No RSVP responses recorded yet.</p>
              ) : (
                <div className="divide-y divide-[#E5E1DA]">
                  {rsvps.map((r) => (
                    <div key={r.id} className="py-3 flex items-start justify-between gap-4">
                      <div>
                        <div className="font-medium text-sm text-[#191816]">{r.guest_name}</div>
                        {r.message && <p className="text-xs text-[#5C5852] mt-1">{r.message}</p>}
                      </div>
                      <div className="text-right text-xs shrink-0">
                        <div className="font-medium capitalize text-[#191816]">
                          {r.attendance.replace('_', ' ')}
                        </div>
                        <div className="text-[#5C5852] tabular-nums">{r.guest_count} guests</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminEnquiriesSection({
  enquiries,
  demos,
  categories,
  invitations,
  onRefresh,
  notify,
}: {
  enquiries: EnquiryOrder[];
  demos: DemoTemplate[];
  categories: Category[];
  invitations: CustomerInvitation[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    id: '',
    customer_name: '',
    whatsapp_number: '',
    email: '',
    demo_id: '',
    event_type: 'Wedding Invitations',
    event_date: '',
    quoted_price: '',
    payment_status: 'Unpaid',
    order_status: 'New Enquiry',
    notes: '',
    invitation_id: '',
  });

  const openCreate = () => {
    setForm({
      id: '',
      customer_name: '',
      whatsapp_number: '',
      email: '',
      demo_id: '',
      event_type: categories[0]?.name || 'Wedding Invitations',
      event_date: '',
      quoted_price: '',
      payment_status: 'Unpaid',
      order_status: 'New Enquiry',
      notes: '',
      invitation_id: '',
    });
    setEditing(true);
  };

  const openEdit = (e: EnquiryOrder) => {
    setForm({
      id: e.id,
      customer_name: e.customer_name,
      whatsapp_number: e.whatsapp_number,
      email: e.email,
      demo_id: e.demo_id || '',
      event_type: e.event_type,
      event_date: e.event_date,
      quoted_price:
        e.quoted_price === null || e.quoted_price === undefined ? '' : String(e.quoted_price),
      payment_status: e.payment_status,
      order_status: e.order_status,
      notes: e.notes,
      invitation_id: e.invitation_id || '',
    });
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        demo_id: form.demo_id || null,
        invitation_id: form.invitation_id || null,
        quoted_price: form.quoted_price === '' ? null : Number(form.quoted_price),
      };
      if (form.id) {
        await adminApi.updateEnquiry(form.id, payload);
        notify('Enquiry updated.');
      } else {
        await adminApi.createEnquiry(payload);
        notify('Enquiry logged.');
      }
      setEditing(false);
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (e: EnquiryOrder) => {
    if (!window.confirm(`Delete enquiry from "${e.customer_name}"?`)) return;
    try {
      await adminApi.deleteEnquiry(e.id);
      notify('Enquiry deleted.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  if (editing) {
    return (
      <div className="bg-white border border-[#E5E1DA] rounded-xl p-6 max-w-3xl">
        <div className="flex items-center justify-between pb-4 border-b border-[#E5E1DA]">
          <h2 className="font-display text-2xl font-semibold text-[#191816]">
            {form.id ? `Edit Enquiry: ${form.customer_name}` : 'Record Customer Enquiry / Order'}
          </h2>
          <button type="button" onClick={() => setEditing(false)} className="p-2 text-[#5C5852]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                required
                value={form.customer_name}
                onChange={(e) => setForm((f) => ({ ...f, customer_name: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                WhatsApp Number *
              </label>
              <input
                type="text"
                required
                value={form.whatsapp_number}
                onChange={(e) => setForm((f) => ({ ...f, whatsapp_number: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Email (Optional)
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Selected Demo
              </label>
              <select
                value={form.demo_id}
                onChange={(e) => setForm((f) => ({ ...f, demo_id: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E5E1DA] rounded-lg"
              >
                <option value="">Not specified</option>
                {demos.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.demo_code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">Event Type</label>
              <input
                type="text"
                value={form.event_type}
                onChange={(e) => setForm((f) => ({ ...f, event_type: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">Event Date</label>
              <input
                type="date"
                value={form.event_date}
                onChange={(e) => setForm((f) => ({ ...f, event_date: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">Quoted Price</label>
              <input
                type="number"
                step="0.01"
                value={form.quoted_price}
                onChange={(e) => setForm((f) => ({ ...f, quoted_price: e.target.value }))}
                className="w-full px-3 py-2 text-sm tabular-nums border border-[#E5E1DA] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Payment Status
              </label>
              <select
                value={form.payment_status}
                onChange={(e) => setForm((f) => ({ ...f, payment_status: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E5E1DA] rounded-lg"
              >
                {PAYMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">Order Status</label>
              <select
                value={form.order_status}
                onChange={(e) => setForm((f) => ({ ...f, order_status: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E5E1DA] rounded-lg"
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1">
              Link to Customer Invitation
            </label>
            <select
              value={form.invitation_id}
              onChange={(e) => setForm((f) => ({ ...f, invitation_id: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E5E1DA] rounded-lg"
            >
              <option value="">None linked yet</option>
              {invitations.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.couple_or_person_names} ({buildCustomerInvitationPath(inv.slug)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1">
              Customization Notes
            </label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#E5E1DA] rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-[#E5E1DA]">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2 text-sm border border-[#E5E1DA] rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-[#191816] rounded-lg"
            >
              {saving ? 'Saving...' : 'Save Enquiry'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#191816]">
            Enquiries & Orders
          </h2>
          <p className="text-sm text-[#5C5852]">
            Internal pipeline for tracking WhatsApp enquiries, quotes, customization progress, and linked invitations.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#191816] rounded-lg self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Log Enquiry</span>
        </button>
      </div>

      {enquiries.length === 0 ? (
        <div className="bg-white border border-[#E5E1DA] rounded-xl p-12 text-center">
          <p className="font-display text-2xl font-semibold text-[#191816]">
            No Enquiries Recorded Yet
          </p>
          <p className="mt-2 text-sm text-[#5C5852] max-w-md mx-auto">
            Log incoming WhatsApp customer enquiries here to track pricing quotes, payments, and delivery status.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#191816] rounded-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Record First Enquiry</span>
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E5E1DA] rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-[#E5E1DA] text-xs font-semibold text-[#5C5852] bg-[#FAF9F7]">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Design / Event</th>
                <th className="py-3 px-4 text-right">Quote</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Order Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E1DA] text-sm">
              {enquiries.map((e) => (
                <tr key={e.id} className="hover:bg-[#FAF9F7]/60">
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#191816]">{e.customer_name}</div>
                    <div className="font-mono-tabular text-xs text-[#5C5852]">
                      {e.whatsapp_number}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#5C5852]">
                    <div className="font-medium text-[#191816]">{e.demo_name || 'Custom'}</div>
                    <div>
                      {e.event_type} {e.event_date ? `· ${e.event_date}` : ''}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums">
                    {e.quoted_price !== null && e.quoted_price !== undefined
                      ? formatPrice(e.quoted_price)
                      : '—'}
                  </td>
                  <td className="py-3 px-4 text-xs">{e.payment_status}</td>
                  <td className="py-3 px-4 text-xs font-medium text-[#191816]">
                    {e.order_status}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(e)}
                        className="p-1.5 rounded-md text-[#5C5852] hover:bg-[#F3F1ED]"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(e)}
                        className="p-1.5 rounded-md text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
