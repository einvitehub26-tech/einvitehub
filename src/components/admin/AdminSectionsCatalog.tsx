import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { adminApi } from '../../lib/api';
import { formatPrice, slugify } from '../../lib/utils';
import type { Category, DemoTemplate, MediaAsset } from '../../types';
import { AdminImageField } from './AdminImageField';

interface DemosSectionProps {
  demos: DemoTemplate[];
  categories: Category[];
  mediaAssets: MediaAsset[];
  onRefresh: () => Promise<void>;
  onMediaUploaded: (asset: MediaAsset) => void;
  notify: (msg: string, type?: 'success' | 'error') => void;
}

const EMPTY_DEMO_FORM = {
  id: '',
  name: '',
  demo_code: '',
  slug: '',
  category_id: '',
  short_description: '',
  description: '',
  cover_image: '',
  gallery_images: [] as string[],
  preview_url: '',
  price: '',
  original_price: '',
  currency: 'USD',
  show_price: false,
  is_featured: false,
  is_published: true,
  display_order: 0,
  seo_title: '',
  seo_description: '',
};

export function AdminDemosSection({
  demos,
  categories,
  mediaAssets,
  onRefresh,
  onMediaUploaded,
  notify,
}: DemosSectionProps) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(EMPTY_DEMO_FORM);
  const [saving, setSaving] = useState(false);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');

  const openCreate = () => {
    setForm({
      ...EMPTY_DEMO_FORM,
      category_id: categories[0]?.id || '',
      display_order: demos.length + 1,
    });
    setEditing(true);
  };

  const openEdit = (d: DemoTemplate) => {
    setForm({
      id: d.id,
      name: d.name,
      demo_code: d.demo_code,
      slug: d.slug,
      category_id: d.category_id,
      short_description: d.short_description,
      description: d.description,
      cover_image: d.cover_image,
      gallery_images: d.gallery_images || [],
      preview_url: d.preview_url,
      price: d.price === null || d.price === undefined ? '' : String(d.price),
      original_price:
        d.original_price === null || d.original_price === undefined ? '' : String(d.original_price),
      currency: d.currency || 'USD',
      show_price: d.show_price,
      is_featured: d.is_featured,
      is_published: d.is_published,
      display_order: d.display_order,
      seo_title: d.seo_title,
      seo_description: d.seo_description,
    });
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent, overridePublish?: boolean) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Partial<DemoTemplate> = {
        name: form.name,
        demo_code: form.demo_code,
        slug: form.slug || slugify(`${form.name}-${form.demo_code}`),
        category_id: form.category_id,
        short_description: form.short_description,
        description: form.description,
        cover_image: form.cover_image,
        gallery_images: form.gallery_images,
        preview_url: form.preview_url,
        price: form.price === '' ? null : Number(form.price),
        original_price: form.original_price === '' ? null : Number(form.original_price),
        currency: form.currency || 'USD',
        show_price: form.show_price,
        is_featured: form.is_featured,
        is_published: overridePublish !== undefined ? overridePublish : form.is_published,
        display_order: Number(form.display_order || 0),
        seo_title: form.seo_title,
        seo_description: form.seo_description,
      };
      if (form.id) {
        await adminApi.updateDemo(form.id, payload);
        notify('Demo updated successfully.');
      } else {
        await adminApi.createDemo(payload);
        notify('Demo created successfully.');
      }
      setEditing(false);
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (d: DemoTemplate) => {
    if (!window.confirm(`Delete demo "${d.name}" (${d.demo_code})? This cannot be undone.`)) return;
    try {
      await adminApi.deleteDemo(d.id);
      notify('Demo deleted.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const togglePublish = async (d: DemoTemplate) => {
    try {
      await adminApi.updateDemo(d.id, { is_published: !d.is_published });
      notify(d.is_published ? 'Demo moved to drafts.' : 'Demo published live.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const toggleFeatured = async (d: DemoTemplate) => {
    try {
      await adminApi.updateDemo(d.id, { is_featured: !d.is_featured });
      notify(d.is_featured ? 'Removed from featured.' : 'Marked as featured.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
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

  if (editing) {
    return (
      <div className="bg-white border border-[#E5E1DA] rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E5E1DA]">
          <h2 className="font-display text-2xl font-semibold text-[#191816]">
            {form.id ? `Edit Demo: ${form.name}` : 'Add New Invitation Demo'}
          </h2>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="p-2 rounded-lg text-[#5C5852] hover:bg-[#F3F1ED]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => handleSave(e)} className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Demo Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm((f) => ({
                    ...f,
                    name,
                    slug: f.id ? f.slug : slugify(`${name}-${f.demo_code}`),
                  }));
                }}
                placeholder="e.g. Royal Ivory Suite"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg focus:outline-none focus:border-[#8C6D32]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Unique Demo ID *
              </label>
              <input
                type="text"
                required
                value={form.demo_code}
                onChange={(e) => {
                  const code = e.target.value.toUpperCase();
                  setForm((f) => ({
                    ...f,
                    demo_code: code,
                    slug: f.id ? f.slug : slugify(`${f.name}-${code}`),
                  }));
                }}
                placeholder="e.g. WED001"
                className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-[#E5E1DA] rounded-lg focus:outline-none focus:border-[#8C6D32]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Category *
              </label>
              <select
                required
                value={form.category_id}
                onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E1DA] rounded-lg focus:outline-none focus:border-[#8C6D32]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                URL Slug *
              </label>
              <input
                type="text"
                required
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
                placeholder="royal-ivory-suite-wed001"
                className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-[#E5E1DA] rounded-lg focus:outline-none focus:border-[#8C6D32]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Actual Demo Preview URL
              </label>
              <input
                type="url"
                value={form.preview_url}
                onChange={(e) => setForm((f) => ({ ...f, preview_url: e.target.value }))}
                placeholder="https://demos.einvitehub.com/wed001"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg focus:outline-none focus:border-[#8C6D32]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1">
              Short Description
            </label>
            <input
              type="text"
              value={form.short_description}
              onChange={(e) => setForm((f) => ({ ...f, short_description: e.target.value }))}
              placeholder="Concise 1-2 line overview displayed on demo cards"
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg focus:outline-none focus:border-[#8C6D32]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1">
              Full Description
            </label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Describe the design features, animations, included sections, and supported celebrations..."
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg focus:outline-none focus:border-[#8C6D32]"
            />
          </div>

          <AdminImageField
            label="Featured Cover Image"
            value={form.cover_image}
            onChange={(url) => setForm((f) => ({ ...f, cover_image: url }))}
            mediaAssets={mediaAssets}
            onMediaUploaded={onMediaUploaded}
            helpText="Recommended 4:3 aspect ratio (JPG, PNG, WebP, or AVIF up to 5 MB)."
          />

          {/* Additional Gallery Images */}
          <div className="space-y-2 pt-2 border-t border-[#E5E1DA]">
            <label className="block text-xs font-medium text-[#5C5852]">
              Additional Gallery Images (Optional)
            </label>
            <div className="flex flex-wrap gap-3">
              {form.gallery_images.map((url, idx) => (
                <div
                  key={url + idx}
                  className="relative w-24 h-20 rounded-lg overflow-hidden border border-[#E5E1DA] bg-[#F3F1ED]"
                >
                  <img
                    src={url}
                    alt={`Gallery ${idx + 1}`}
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
                    className="absolute top-1 right-1 p-1 rounded bg-black/70 text-white hover:bg-black"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="url"
                value={newGalleryUrl}
                onChange={(e) => setNewGalleryUrl(e.target.value)}
                placeholder="Paste gallery image URL..."
                className="px-3 py-1.5 text-xs border border-[#E5E1DA] rounded-lg w-64"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newGalleryUrl.trim()) return;
                  setForm((f) => ({
                    ...f,
                    gallery_images: [...f.gallery_images, newGalleryUrl.trim()],
                  }));
                  setNewGalleryUrl('');
                }}
                className="px-3 py-1.5 text-xs font-medium border border-[#E5E1DA] rounded-lg hover:bg-[#F3F1ED]"
              >
                Add URL
              </button>
              <label className="px-3 py-1.5 text-xs font-medium bg-[#F3F1ED] border border-[#E5E1DA] rounded-lg cursor-pointer hover:bg-[#EAE5DC]">
                Upload Photo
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
          </div>

          {/* Pricing Controls */}
          <div className="p-4 rounded-xl bg-[#FAF9F7] border border-[#E5E1DA] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-sans text-sm font-semibold text-[#191816]">
                  Pricing Configuration (Admin Controlled)
                </h3>
                <p className="text-xs text-[#5C5852]">
                  Leave disabled or empty to hide pricing on public cards.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#191816] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.show_price}
                  onChange={(e) => setForm((f) => ({ ...f, show_price: e.target.checked }))}
                  className="rounded border-[#E5E1DA]"
                />
                <span>Display Price Publicly</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#5C5852] mb-1">
                  Starting Price
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#E5E1DA] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5852] mb-1">
                  Original Price (Optional)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.original_price}
                  onChange={(e) => setForm((f) => ({ ...f, original_price: e.target.value }))}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#E5E1DA] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5852] mb-1">Currency</label>
                <select
                  value={form.currency}
                  onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E5E1DA] rounded-lg"
                >
                  <option value="USD">USD ($)</option>
                  <option value="INR">INR (₹)</option>
                  <option value="AED">AED</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="MYR">MYR (RM)</option>
                  <option value="SGD">SGD (S$)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Visibility, Display Order & SEO */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">Display Order</label>
              <input
                type="number"
                value={form.display_order}
                onChange={(e) => setForm((f) => ({ ...f, display_order: Number(e.target.value) || 0 }))}
                className="w-full px-3.5 py-2.5 text-sm tabular-nums border border-[#E5E1DA] rounded-lg"
              />
            </div>
            <label className="flex items-center gap-2.5 px-4 py-2.5 border border-[#E5E1DA] rounded-lg cursor-pointer self-end">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm((f) => ({ ...f, is_featured: e.target.checked }))}
              />
              <span className="text-sm font-medium text-[#191816]">Featured (Premium Tag)</span>
            </label>
            <label className="flex items-center gap-2.5 px-4 py-2.5 border border-[#E5E1DA] rounded-lg cursor-pointer self-end">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => setForm((f) => ({ ...f, is_published: e.target.checked }))}
              />
              <span className="text-sm font-medium text-[#191816]">Published Live</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E5E1DA]">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">SEO Title</label>
              <input
                type="text"
                value={form.seo_title}
                onChange={(e) => setForm((f) => ({ ...f, seo_title: e.target.value }))}
                placeholder="Optional custom page title"
                className="w-full px-3.5 py-2 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                SEO Description
              </label>
              <input
                type="text"
                value={form.seo_description}
                onChange={(e) => setForm((f) => ({ ...f, seo_description: e.target.value }))}
                placeholder="Optional search engine summary"
                className="w-full px-3.5 py-2 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#E5E1DA]">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2.5 text-sm font-medium border border-[#E5E1DA] rounded-lg text-[#5C5852] hover:text-[#191816]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={(e) => handleSave(e, false)}
              className="px-4 py-2.5 text-sm font-medium border border-[#E5E1DA] rounded-lg text-[#191816] bg-[#FAF9F7] hover:bg-[#F3F1ED]"
            >
              Save as Draft
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#191816] hover:bg-[#2F2D29] rounded-lg disabled:opacity-60"
            >
              {saving ? 'Saving...' : form.id ? 'Save Changes' : 'Save Demo'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  const maxSales = demos.reduce((max, d) => Math.max(max, d.sales_count ?? 0), 0);
  const totalTemplateSales = demos.reduce((sum, d) => sum + (d.sales_count ?? 0), 0);
  const sortedDemos = [...demos].sort(
    (a, b) =>
      (b.sales_count ?? 0) - (a.sales_count ?? 0) ||
      a.display_order - b.display_order ||
      a.name.localeCompare(b.name)
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#191816]">Demo Management</h2>
          <p className="text-sm text-[#5C5852]">
            Upload cover artwork, demo IDs, pricing, and preview URLs for your invitation showcase.
            {demos.length > 0 && (
              <span className="ml-2 font-medium text-[#191816] tabular-nums">
                ({totalTemplateSales} {totalTemplateSales === 1 ? 'total sale' : 'total sales'})
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#191816] hover:bg-[#2F2D29] rounded-lg self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Demo</span>
        </button>
      </div>

      {sortedDemos.length === 0 ? (
        <div className="bg-white border border-[#E5E1DA] rounded-xl p-12 text-center">
          <p className="font-display text-2xl font-semibold text-[#191816]">No Demos Uploaded Yet</p>
          <p className="mt-2 text-sm text-[#5C5852] max-w-md mx-auto">
            Add your first real invitation demo design with its Demo ID, category, cover artwork, and live preview URL.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#191816] rounded-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Add First Demo</span>
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E5E1DA] rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="border-b border-[#E5E1DA] text-xs font-semibold text-[#5C5852] bg-[#FAF9F7]">
                <th className="py-3 px-4">Design</th>
                <th className="py-3 px-4">Demo ID</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Sales &amp; RSVPs</th>
                <th className="py-3 px-4 text-right">Price</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Order</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E1DA] text-sm">
              {sortedDemos.map((d) => {
                const salesCount = d.sales_count ?? 0;
                const publishedCount = d.published_invitations_count ?? 0;
                const rsvpCount = d.rsvp_count ?? 0;
                const isBestSeller = maxSales > 0 && salesCount === maxSales;
                return (
                  <tr
                    key={d.id}
                    className={
                      isBestSeller
                        ? 'bg-[#FAF6EE]/60 hover:bg-[#FAF6EE]'
                        : 'hover:bg-[#FAF9F7]/60'
                    }
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-9 rounded bg-[#F3F1ED] border border-[#E5E1DA] overflow-hidden shrink-0">
                          {d.cover_image && (
                            <img
                              src={d.cover_image}
                              alt={d.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div>
                          <div className="font-medium text-[#191816] flex flex-wrap items-center gap-1.5">
                            <span>
                              {d.name} ({d.demo_code}) — {salesCount}{' '}
                              {salesCount === 1 ? 'sale' : 'sales'}
                            </span>
                            {isBestSeller && (
                              <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-[#FAF6EE] text-[#8C6D32] border border-[#E5D8BC] rounded">
                                Best Seller
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#5C5852]">/{d.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-xs">{d.demo_code}</td>
                    <td className="py-3 px-4 text-[#5C5852]">{d.category_name}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#191816] tabular-nums">
                        {salesCount} {salesCount === 1 ? 'sale' : 'sales'}
                      </div>
                      <div className="text-xs text-[#5C5852] tabular-nums">
                        {publishedCount} published · {rsvpCount} {rsvpCount === 1 ? 'RSVP' : 'RSVPs'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {d.show_price && d.price !== null ? formatPrice(d.price, d.currency) : 'Hidden'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 text-xs">
                        <span className={d.is_published ? 'text-emerald-700 font-medium' : 'text-amber-700'}>
                          {d.is_published ? 'Published' : 'Draft'}
                        </span>
                        {d.is_featured && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#8C6D32] font-medium">Featured</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">{d.display_order}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => toggleFeatured(d)}
                        title={d.is_featured ? 'Remove Featured' : 'Mark Featured'}
                        className={`p-1.5 rounded-md hover:bg-[#F3F1ED] ${
                          d.is_featured ? 'text-[#8C6D32]' : 'text-[#5C5852]'
                        }`}
                      >
                        <Star className="w-4 h-4" fill={d.is_featured ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePublish(d)}
                        title={d.is_published ? 'Unpublish' : 'Publish'}
                        className="p-1.5 rounded-md text-[#5C5852] hover:bg-[#F3F1ED] hover:text-[#191816]"
                      >
                        {d.is_published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                      {d.is_published && (
                        <a
                          href={`/demo/${d.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Preview Public Page"
                          className="p-1.5 rounded-md text-[#5C5852] hover:bg-[#F3F1ED] hover:text-[#191816]"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(d)}
                        title="Edit Demo"
                        className="p-1.5 rounded-md text-[#5C5852] hover:bg-[#F3F1ED] hover:text-[#191816]"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(d)}
                        title="Delete Demo"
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
    </div>
  );
}

interface CategoriesSectionProps {
  categories: Category[];
  mediaAssets: MediaAsset[];
  onRefresh: () => Promise<void>;
  onMediaUploaded: (asset: MediaAsset) => void;
  notify: (msg: string, type?: 'success' | 'error') => void;
}

const EMPTY_CAT_FORM = {
  id: '',
  name: '',
  slug: '',
  description: '',
  cover_image: '',
  display_order: 0,
  is_active: true,
  seo_title: '',
  seo_description: '',
};

export function AdminCategoriesSection({
  categories,
  mediaAssets,
  onRefresh,
  onMediaUploaded,
  notify,
}: CategoriesSectionProps) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(EMPTY_CAT_FORM);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setForm({ ...EMPTY_CAT_FORM, display_order: categories.length + 1 });
    setEditing(true);
  };

  const openEdit = (c: Category) => {
    setForm({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      cover_image: c.cover_image,
      display_order: c.display_order,
      is_active: c.is_active,
      seo_title: c.seo_title,
      seo_description: c.seo_description,
    });
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        slug: form.slug || slugify(form.name),
      };
      if (form.id) {
        await adminApi.updateCategory(form.id, payload);
        notify('Category updated.');
      } else {
        await adminApi.createCategory(payload);
        notify('Category created.');
      }
      setEditing(false);
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: Category) => {
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    try {
      await adminApi.deleteCategory(c.id);
      notify('Category deleted.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const toggleActive = async (c: Category) => {
    try {
      await adminApi.updateCategory(c.id, { is_active: !c.is_active });
      notify(c.is_active ? 'Category deactivated.' : 'Category activated.');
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
            {form.id ? `Edit Category: ${form.name}` : 'Add Category'}
          </h2>
          <button type="button" onClick={() => setEditing(false)} className="p-2 text-[#5C5852]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                Category Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm((f) => ({ ...f, name, slug: f.id ? f.slug : slugify(name) }));
                }}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">Slug *</label>
              <input
                type="text"
                required
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
                className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-[#E5E1DA] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg"
            />
          </div>

          <AdminImageField
            label="Category Cover Image (Optional)"
            value={form.cover_image}
            onChange={(url) => setForm((f) => ({ ...f, cover_image: url }))}
            mediaAssets={mediaAssets}
            onMediaUploaded={onMediaUploaded}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">Display Order</label>
              <input
                type="number"
                value={form.display_order}
                onChange={(e) => setForm((f) => ({ ...f, display_order: Number(e.target.value) || 0 }))}
                className="w-full px-3.5 py-2.5 text-sm tabular-nums border border-[#E5E1DA] rounded-lg"
              />
            </div>
            <label className="flex items-center gap-2.5 px-4 py-2.5 border border-[#E5E1DA] rounded-lg cursor-pointer self-end">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
              />
              <span className="text-sm font-medium text-[#191816]">Active on Public Site</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E5E1DA]">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">SEO Title</label>
              <input
                type="text"
                value={form.seo_title}
                onChange={(e) => setForm((f) => ({ ...f, seo_title: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1">
                SEO Description
              </label>
              <input
                type="text"
                value={form.seo_description}
                onChange={(e) => setForm((f) => ({ ...f, seo_description: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E1DA] rounded-lg"
              />
            </div>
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
              {saving ? 'Saving...' : 'Save Category'}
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
          <h2 className="font-display text-3xl font-semibold text-[#191816]">Categories</h2>
          <p className="text-sm text-[#5C5852]">
            Manage active occasion categories, display order, cover images, and SEO metadata.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#191816] rounded-lg self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </div>

      <div className="bg-white border border-[#E5E1DA] rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-[#E5E1DA] text-xs font-semibold text-[#5C5852] bg-[#FAF9F7]">
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Slug</th>
              <th className="py-3 px-4 text-right">Demos</th>
              <th className="py-3 px-4">Visibility</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E1DA] text-sm">
            {categories.map((c) => (
              <tr key={c.id} className="hover:bg-[#FAF9F7]/60">
                <td className="py-3 px-4 font-mono-tabular text-xs">{c.display_order}</td>
                <td className="py-3 px-4 font-medium text-[#191816]">{c.name}</td>
                <td className="py-3 px-4 font-mono-tabular text-xs text-[#5C5852]">{c.slug}</td>
                <td className="py-3 px-4 text-right tabular-nums">{c.demo_count ?? 0}</td>
                <td className="py-3 px-4 text-xs">
                  <span className={c.is_active ? 'text-emerald-700 font-medium' : 'text-[#5C5852]'}>
                    {c.is_active ? 'Active' : 'Hidden'}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => toggleActive(c)}
                      title={c.is_active ? 'Deactivate' : 'Activate'}
                      className="p-1.5 rounded-md text-[#5C5852] hover:bg-[#F3F1ED]"
                    >
                      {c.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="p-1.5 rounded-md text-[#5C5852] hover:bg-[#F3F1ED]"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(c)}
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
    </div>
  );
}

export function AdminFeaturedSection({
  demos,
  onRefresh,
  notify,
}: {
  demos: DemoTemplate[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const featured = demos.filter((d) => d.is_featured).sort((a, b) => a.display_order - b.display_order);
  const available = demos.filter((d) => !d.is_featured);

  const toggle = async (d: DemoTemplate) => {
    try {
      await adminApi.updateDemo(d.id, { is_featured: !d.is_featured });
      notify(d.is_featured ? 'Removed from Featured.' : 'Added to Featured.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const adjustOrder = async (d: DemoTemplate, delta: number) => {
    try {
      await adminApi.updateDemo(d.id, { display_order: Math.max(0, d.display_order + delta) });
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-semibold text-[#191816]">Featured Demos</h2>
        <p className="text-sm text-[#5C5852]">
          Curate which published invitation demos appear on the homepage and featured collections.
        </p>
      </div>

      <div className="bg-white border border-[#E5E1DA] rounded-xl p-6 space-y-4">
        <h3 className="font-sans text-sm font-semibold text-[#191816]">
          Currently Featured ({featured.length})
        </h3>

        {featured.length === 0 ? (
          <p className="text-sm text-[#5C5852]">
            No demos are marked as featured yet. Toggle a demo below once uploaded.
          </p>
        ) : (
          <div className="divide-y divide-[#E5E1DA]">
            {featured.map((d) => (
              <div key={d.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-sm text-[#191816]">
                    {d.name}{' '}
                    <span className="font-mono-tabular text-xs text-[#5C5852]">({d.demo_code})</span>
                  </div>
                  <div className="text-xs text-[#5C5852]">
                    {d.category_name} · Order {d.display_order} ·{' '}
                    {d.is_published ? 'Published' : 'Draft'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => adjustOrder(d, -1)}
                    className="p-1.5 border border-[#E5E1DA] rounded-md hover:bg-[#F3F1ED]"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustOrder(d, 1)}
                    className="p-1.5 border border-[#E5E1DA] rounded-md hover:bg-[#F3F1ED]"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggle(d)}
                    className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-md hover:bg-red-50"
                  >
                    Unfeature
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {available.length > 0 && (
        <div className="bg-white border border-[#E5E1DA] rounded-xl p-6 space-y-4">
          <h3 className="font-sans text-sm font-semibold text-[#191816]">
            Other Demos ({available.length})
          </h3>
          <div className="divide-y divide-[#E5E1DA]">
            {available.map((d) => (
              <div key={d.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-sm text-[#191816]">
                    {d.name}{' '}
                    <span className="font-mono-tabular text-xs text-[#5C5852]">({d.demo_code})</span>
                  </div>
                  <div className="text-xs text-[#5C5852]">{d.category_name}</div>
                </div>
                <button
                  type="button"
                  onClick={() => toggle(d)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#191816] text-white rounded-md hover:bg-[#2F2D29]"
                >
                  <Star className="w-3.5 h-3.5 text-[#C8A96A]" />
                  <span>Feature</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
