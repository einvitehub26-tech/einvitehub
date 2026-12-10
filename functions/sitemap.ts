import {
  getPublicSettings,
  listPublicCategories,
  listPublicDemos,
} from './_lib/data';
import { escapeXml } from './_lib/http';
import { isSupabasePublicConfigured } from './_lib/supabase';
import type { Env, PagesFunction } from './_lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const origin = new URL(context.request.url).origin;
  let base = (origin || 'https://einvitehub.com').replace(/\/+$/, '');

  const urls: Array<{ loc: string; lastmod?: string; priority: string }> = [
    { loc: `${base}/`, priority: '1.0' },
    { loc: `${base}/designs`, priority: '0.9' },
  ];

  if (isSupabasePublicConfigured(context.env)) {
    try {
      const [settings, categories, demos] = await Promise.all([
        getPublicSettings(context.env),
        listPublicCategories(context.env),
        listPublicDemos(context.env),
      ]);
      base = (settings.seo_defaults?.canonical_domain || origin || 'https://einvitehub.com').replace(
        /\/+$/,
        ''
      );
      urls.length = 0;
      urls.push({ loc: `${base}/`, priority: '1.0' });
      urls.push({ loc: `${base}/designs`, priority: '0.9' });
      for (const c of categories) {
        urls.push({
          loc: `${base}/category/${encodeURIComponent(c.slug)}`,
          lastmod: c.updated_at?.slice(0, 10),
          priority: '0.8',
        });
      }
      for (const d of demos) {
        urls.push({
          loc: `${base}/demo/${encodeURIComponent(d.slug)}`,
          lastmod: d.updated_at?.slice(0, 10),
          priority: '0.8',
        });
      }
    } catch {
      // Serve static base URLs if Supabase lookup fails
    }
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      (u) =>
        `  <url><loc>${escapeXml(u.loc)}</loc>${
          u.lastmod ? `<lastmod>${escapeXml(u.lastmod)}</lastmod>` : ''
        }<priority>${u.priority}</priority></url>`
    ),
    '</urlset>',
  ].join('\n');

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=1800',
    },
  });
};
