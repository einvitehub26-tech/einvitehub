import { getPublicSettings } from './_lib/data';
import { isSupabasePublicConfigured } from './_lib/supabase';
import type { Env, PagesFunction } from './_lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const origin = new URL(context.request.url).origin;
  let canonicalBase = origin || 'https://einvitehub.com';

  if (isSupabasePublicConfigured(context.env)) {
    try {
      const settings = await getPublicSettings(context.env);
      if (settings.seo_defaults?.canonical_domain) {
        canonicalBase = settings.seo_defaults.canonical_domain;
      }
    } catch {
      // Keep origin fallback
    }
  }

  const base = canonicalBase.replace(/\/+$/, '');
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admnrfq',
    'Disallow: /api/',
    'Disallow: /invite/',
    'Disallow: /live-demo/',
    '',
    `Sitemap: ${base}/sitemap.xml`,
  ].join('\n');

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
