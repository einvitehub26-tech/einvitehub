import { useRef, useState } from 'react';
import { Copy, Edit3, Music, Plus, Trash2, Upload, X } from 'lucide-react';
import { adminApi } from '../../lib/api';
import type {
  CustomSocialLink,
  FAQItem,
  MediaAsset,
  Testimonial,
  WebsiteSettings,
} from '../../types';
import { AdminImageField } from './AdminImageField';

export function AdminTestimonialsSection({
  testimonials,
  onRefresh,
  notify,
}: {
  testimonials: Testimonial[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    id: '',
    client_name: '',
    event_label: '',
    quote: '',
    is_published: true,
    display_order: 0,
  });

  const openCreate = () => {
    setForm({
      id: '',
      client_name: '',
      event_label: '',
      quote: '',
      is_published: true,
      display_order: testimonials.length + 1,
    });
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (form.id) {
        await adminApi.updateTestimonial(form.id, form);
        notify('Testimonial updated.');
      } else {
        await adminApi.createTestimonial(form);
        notify('Testimonial added.');
      }
      setEditing(false);
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const handleDelete = async (t: Testimonial) => {
    if (!window.confirm(`Delete testimonial from "${t.client_name}"?`)) return;
    try {
      await adminApi.deleteTestimonial(t.id);
      notify('Testimonial deleted.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#191816]">Testimonials</h2>
          <p className="text-sm text-[#5C5852]">
            Add genuine client reviews. The public testimonials section appears automatically once published entries exist.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#191816] rounded-lg"
        >
          <Plus className="w-4 h-4" />
          <span>Add Testimonial</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#E5E1DA] rounded-xl p-6 space-y-4 max-w-2xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              placeholder="Client name"
              value={form.client_name}
              onChange={(e) => setForm((f) => ({ ...f, client_name: e.target.value }))}
              className="px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
            />
            <input
              type="text"
              placeholder="Event (e.g. Nikah Invitation)"
              value={form.event_label}
              onChange={(e) => setForm((f) => ({ ...f, event_label: e.target.value }))}
              className="px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
            />
          </div>
          <textarea
            rows={3}
            required
            placeholder="Client testimonial quote..."
            value={form.quote}
            onChange={(e) => setForm((f) => ({ ...f, quote: e.target.value }))}
            className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
          />
          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => setForm((f) => ({ ...f, is_published: e.target.checked }))}
              />
              <span>Published</span>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2 text-sm border border-[#E5E1DA] rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-medium text-white bg-[#191816] rounded-lg"
              >
                Save
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {testimonials.map((t) => (
          <div key={t.id} className="bg-white border border-[#E5E1DA] rounded-xl p-5 space-y-3">
            <p className="text-sm text-[#191816]">“{t.quote}”</p>
            <div className="flex items-center justify-between pt-3 border-t border-[#E5E1DA] text-xs">
              <div>
                <span className="font-semibold text-[#191816]">{t.client_name}</span>
                {t.event_label && <span className="text-[#5C5852]"> · {t.event_label}</span>}
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setForm(t);
                    setEditing(true);
                  }}
                  className="p-1.5 text-[#5C5852] hover:bg-[#F3F1ED] rounded"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(t)}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminFaqsSection({
  faqs,
  onRefresh,
  notify,
}: {
  faqs: FAQItem[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    id: '',
    question: '',
    answer: '',
    display_order: 0,
    is_published: true,
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (form.id) {
        await adminApi.updateFaq(form.id, form);
        notify('FAQ updated.');
      } else {
        await adminApi.createFaq(form);
        notify('FAQ added.');
      }
      setEditing(false);
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const handleDelete = async (f: FAQItem) => {
    if (!window.confirm('Delete this FAQ?')) return;
    try {
      await adminApi.deleteFaq(f.id);
      notify('FAQ deleted.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#191816]">FAQs</h2>
          <p className="text-sm text-[#5C5852]">
            Manage frequently asked questions shown on the homepage.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm({
              id: '',
              question: '',
              answer: '',
              display_order: faqs.length + 1,
              is_published: true,
            });
            setEditing(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#191816] rounded-lg"
        >
          <Plus className="w-4 h-4" />
          <span>Add FAQ</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#E5E1DA] rounded-xl p-6 space-y-4 max-w-2xl"
        >
          <input
            type="text"
            required
            placeholder="Question"
            value={form.question}
            onChange={(e) => setForm((f) => ({ ...f, question: e.target.value }))}
            className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
          />
          <textarea
            rows={3}
            required
            placeholder="Answer"
            value={form.answer}
            onChange={(e) => setForm((f) => ({ ...f, answer: e.target.value }))}
            className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
          />
          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => setForm((f) => ({ ...f, is_published: e.target.checked }))}
              />
              <span>Published</span>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2 text-sm border border-[#E5E1DA] rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-medium text-white bg-[#191816] rounded-lg"
              >
                Save FAQ
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#E5E1DA] rounded-xl divide-y divide-[#E5E1DA]">
        {faqs.map((faq) => (
          <div key={faq.id} className="p-5 flex items-start justify-between gap-4">
            <div>
              <h3 className="font-medium text-[#191816]">{faq.question}</h3>
              <p className="mt-1 text-sm text-[#5C5852]">{faq.answer}</p>
            </div>
            <div className="flex gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setForm(faq);
                  setEditing(true);
                }}
                className="p-1.5 text-[#5C5852] hover:bg-[#F3F1ED] rounded"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(faq)}
                className="p-1.5 text-red-600 hover:bg-red-50 rounded"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminMediaLibrarySection({
  mediaAssets,
  onRefresh,
  notify,
}: {
  mediaAssets: MediaAsset[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        await adminApi.uploadMediaFile(file);
      }
      notify('Image(s) uploaded.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleDelete = async (asset: MediaAsset) => {
    if (!window.confirm(`Delete "${asset.name}" from storage?`)) return;
    try {
      await adminApi.deleteMedia(asset.id);
      notify('Media file deleted.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#191816]">Media Library</h2>
          <p className="text-sm text-[#5C5852]">
            Upload cover artwork, customer photos, and brand assets (JPG, PNG, WebP, AVIF up to 5 MB).
          </p>
        </div>
        <div>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#191816] rounded-lg"
          >
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'Uploading...' : 'Upload Images'}</span>
          </button>
        </div>
      </div>

      {mediaAssets.length === 0 ? (
        <div className="bg-white border border-[#E5E1DA] rounded-xl p-12 text-center text-sm text-[#5C5852]">
          No uploaded media files yet. Upload images here or directly from any Demo / Category / Invitation form.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {mediaAssets.map((asset) => (
            <div
              key={asset.id}
              className="bg-white border border-[#E5E1DA] rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-[#F3F1ED] flex items-center justify-center">
                {asset.mime_type.startsWith('audio/') ||
                asset.name.toLowerCase().endsWith('.mp3') ? (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-3">
                    <Music className="w-7 h-7 text-[#8C6D32]" />
                    <audio controls preload="none" src={asset.url} className="w-full h-8" />
                  </div>
                ) : (
                  <img
                    src={asset.url}
                    alt={asset.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="p-3 flex items-center justify-between gap-2 text-xs">
                <span className="truncate text-[#5C5852]" title={asset.name}>
                  {asset.name}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(asset.url);
                      notify('Image URL copied.');
                    }}
                    title="Copy URL"
                    className="p-1 text-[#5C5852] hover:text-[#191816]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(asset)}
                    title="Delete"
                    className="p-1 text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminSettingsSection({
  section,
  settings,
  mediaAssets,
  onRefresh,
  onMediaUploaded,
  notify,
  storageMode,
}: {
  section: 'content' | 'social' | 'seo' | 'general';
  settings: WebsiteSettings;
  mediaAssets: MediaAsset[];
  onRefresh: () => Promise<void>;
  onMediaUploaded: (asset: MediaAsset) => void;
  notify: (msg: string, type?: 'success' | 'error') => void;
  storageMode: string;
}) {
  const [form, setForm] = useState<WebsiteSettings>(settings);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateSettings(form);
      notify('Settings saved successfully.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (section === 'content') {
    return (
      <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#191816]">Website Content</h2>
          <p className="text-sm text-[#5C5852]">
            Update homepage headlines, hero imagery, social journey copy, and footer text without editing code.
          </p>
        </div>

        <div className="bg-white border border-[#E5E1DA] rounded-xl p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1">Hero Headline</label>
            <input
              type="text"
              value={form.homepage_content.hero_headline}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  homepage_content: { ...f.homepage_content, hero_headline: e.target.value },
                }))
              }
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1">
              Hero Description
            </label>
            <textarea
              rows={3}
              value={form.homepage_content.hero_description}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  homepage_content: { ...f.homepage_content, hero_description: e.target.value },
                }))
              }
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
            />
          </div>

          <AdminImageField
            label="Hero Showcase Artwork"
            value={form.homepage_content.hero_image}
            onChange={(url) =>
              setForm((f) => ({
                ...f,
                homepage_content: { ...f.homepage_content, hero_image: url },
              }))
            }
            mediaAssets={mediaAssets}
            onMediaUploaded={onMediaUploaded}
          />

          <AdminImageField
            label="Experience Showcase Artwork"
            value={form.homepage_content.experience_image}
            onChange={(url) =>
              setForm((f) => ({
                ...f,
                homepage_content: { ...f.homepage_content, experience_image: url },
              }))
            }
            mediaAssets={mediaAssets}
            onMediaUploaded={onMediaUploaded}
          />

          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1">
              Footer Tagline
            </label>
            <input
              type="text"
              value={form.footer_content.tagline}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  footer_content: { ...f.footer_content, tagline: e.target.value },
                }))
              }
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#191816] rounded-lg"
        >
          {saving ? 'Saving...' : 'Save Website Content'}
        </button>
      </form>
    );
  }

  if (section === 'social') {
    const addCustomLink = () => {
      const next: CustomSocialLink = { id: String(Date.now()), platform: '', url: '' };
      setForm((f) => ({ ...f, custom_social_links: [...(f.custom_social_links || []), next] }));
    };

    return (
      <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#191816]">
            Social Media & WhatsApp
          </h2>
          <p className="text-sm text-[#5C5852]">
            Configure your official WhatsApp number (including country code) and social profile links.
          </p>
        </div>

        <div className="bg-white border border-[#E5E1DA] rounded-xl p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1">
              Official WhatsApp Number (with country code, digits or +)
            </label>
            <input
              type="text"
              value={form.whatsapp_number}
              onChange={(e) => setForm((f) => ({ ...f, whatsapp_number: e.target.value }))}
              placeholder="e.g. +919876543210"
              className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-[#E5E1DA] rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Instagram URL
              </label>
              <input
                type="url"
                value={form.instagram_url}
                onChange={(e) => setForm((f) => ({ ...f, instagram_url: e.target.value }))}
                placeholder="https://instagram.com/..."
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Facebook URL
              </label>
              <input
                type="url"
                value={form.facebook_url}
                onChange={(e) => setForm((f) => ({ ...f, facebook_url: e.target.value }))}
                placeholder="https://facebook.com/..."
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                YouTube URL
              </label>
              <input
                type="url"
                value={form.youtube_url}
                onChange={(e) => setForm((f) => ({ ...f, youtube_url: e.target.value }))}
                placeholder="https://youtube.com/..."
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Pinterest URL
              </label>
              <input
                type="url"
                value={form.pinterest_url}
                onChange={(e) => setForm((f) => ({ ...f, pinterest_url: e.target.value }))}
                placeholder="https://pinterest.com/..."
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5E1DA] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#5C5852]">
                Additional Social Platforms
              </span>
              <button
                type="button"
                onClick={addCustomLink}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-[#E5E1DA] rounded-md"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Platform</span>
              </button>
            </div>
            {(form.custom_social_links || []).map((item, idx) => (
              <div key={item.id || idx} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Platform (e.g. TikTok)"
                  value={item.platform}
                  onChange={(e) => {
                    const next = [...form.custom_social_links];
                    next[idx] = { ...next[idx], platform: e.target.value };
                    setForm((f) => ({ ...f, custom_social_links: next }));
                  }}
                  className="w-40 px-3 py-2 text-xs border border-[#E5E1DA] rounded-lg"
                />
                <input
                  type="url"
                  placeholder="https://..."
                  value={item.url}
                  onChange={(e) => {
                    const next = [...form.custom_social_links];
                    next[idx] = { ...next[idx], url: e.target.value };
                    setForm((f) => ({ ...f, custom_social_links: next }));
                  }}
                  className="flex-1 px-3 py-2 text-xs border border-[#E5E1DA] rounded-lg"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      custom_social_links: f.custom_social_links.filter((_, i) => i !== idx),
                    }))
                  }
                  className="p-2 text-red-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#191816] rounded-lg"
        >
          {saving ? 'Saving...' : 'Save Social Settings'}
        </button>
      </form>
    );
  }

  if (section === 'seo') {
    return (
      <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#191816]">SEO Settings</h2>
          <p className="text-sm text-[#5C5852]">
            Manage default search titles, canonical domain, OpenGraph image, and verify indexing endpoints.
          </p>
        </div>

        <div className="bg-white border border-[#E5E1DA] rounded-xl p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1">
              Default Site Title
            </label>
            <input
              type="text"
              value={form.seo_defaults.site_title}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  seo_defaults: { ...f.seo_defaults, site_title: e.target.value },
                }))
              }
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1">
              Default Meta Description
            </label>
            <textarea
              rows={3}
              value={form.seo_defaults.site_description}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  seo_defaults: { ...f.seo_defaults, site_description: e.target.value },
                }))
              }
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1">
              Canonical Domain
            </label>
            <input
              type="url"
              value={form.seo_defaults.canonical_domain}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  seo_defaults: { ...f.seo_defaults, canonical_domain: e.target.value },
                }))
              }
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
            />
          </div>
          <AdminImageField
            label="Default Open Graph Share Image"
            value={form.seo_defaults.og_image}
            onChange={(url) =>
              setForm((f) => ({
                ...f,
                seo_defaults: { ...f.seo_defaults, og_image: url },
              }))
            }
            mediaAssets={mediaAssets}
            onMediaUploaded={onMediaUploaded}
          />
          <div className="pt-3 border-t border-[#E5E1DA] flex flex-wrap gap-4 text-xs">
            <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="underline text-[#8C6D32]">
              View Live /sitemap.xml
            </a>
            <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="underline text-[#8C6D32]">
              View Live /robots.txt
            </a>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#191816] rounded-lg"
        >
          {saving ? 'Saving...' : 'Save SEO Settings'}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
      <div>
        <h2 className="font-display text-3xl font-semibold text-[#191816]">General Settings</h2>
        <p className="text-sm text-[#5C5852]">
          Configure business identity, upload your original E-Invite Hub logo, and connect Supabase.
        </p>
      </div>

      <div className="bg-white border border-[#E5E1DA] rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1">Business Name</label>
            <input
              type="text"
              value={form.business_name}
              onChange={(e) => setForm((f) => ({ ...f, business_name: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1">
              Business Email
            </label>
            <input
              type="email"
              value={form.business_email}
              onChange={(e) => setForm((f) => ({ ...f, business_email: e.target.value }))}
              placeholder="hello@einvitehub.com"
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
            />
          </div>
        </div>

        <AdminImageField
          label="Original E-Invite Hub Logo"
          value={form.logo_url}
          onChange={(url) => setForm((f) => ({ ...f, logo_url: url }))}
          mediaAssets={mediaAssets}
          onMediaUploaded={onMediaUploaded}
          helpText="Upload your original logo file (PNG/WebP with transparent background recommended) to replace the default wordmark mark across header and footer."
        />
      </div>

      <div className="bg-[#FAF9F7] border border-[#E5E1DA] rounded-xl p-6 space-y-3">
        <h3 className="font-sans text-sm font-semibold text-[#191816]">
          Supabase Database & Storage Status:{' '}
          <span className={storageMode === 'supabase' ? 'text-emerald-700' : 'text-[#8C6D32]'}>
            {storageMode === 'supabase' ? 'Connected to Supabase' : 'Supabase Setup Required'}
          </span>
        </h3>
        <p className="text-xs text-[#5C5852] leading-relaxed">
          To connect your Supabase project on Cloudflare Pages, run{' '}
          <code className="font-mono-tabular">supabase/schema.sql</code> in the Supabase SQL Editor, add your admin user to{' '}
          <code className="font-mono-tabular">public.admin_users</code>, and set{' '}
          <code className="font-mono-tabular">VITE_SUPABASE_URL</code>,{' '}
          <code className="font-mono-tabular">VITE_SUPABASE_ANON_KEY</code>,{' '}
          <code className="font-mono-tabular">SUPABASE_URL</code>, and{' '}
          <code className="font-mono-tabular">SUPABASE_SERVICE_ROLE_KEY</code> in Cloudflare Pages environment variables.
        </p>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="px-5 py-2.5 text-sm font-medium text-white bg-[#191816] rounded-lg"
      >
        {saving ? 'Saving...' : 'Save General Settings'}
      </button>
    </form>
  );
}
