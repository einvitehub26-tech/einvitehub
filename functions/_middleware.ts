import {
  getPublicDemoBySlugOrCode,
  getPublicInvitationBySlug,
  getPublicSettings,
  listPublicCategories,
} from './_lib/data';
import { escapeHtml } from './_lib/http';
import { isSupabasePublicConfigured } from './_lib/supabase';
import type { Env, PagesFunction } from './_lib/types';

function replaceOrAppendMeta(html: string, pattern: RegExp, replacement: string): string {
  if (pattern.test(html)) {
    return html.replace(pattern, replacement);
  }
  return html.replace('</head>', `    ${replacement}\n  </head>`);
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  const reqPath = url.pathname;

  if (
    context.request.method !== 'GET' ||
    reqPath.startsWith('/api/') ||
    reqPath === '/sitemap.xml' ||
    reqPath === '/robots.txt' ||
    /\.[a-z0-9]+$/i.test(reqPath)
  ) {
    return context.next();
  }

  const response = await context.next();
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) {
    return response;
  }

  try {
    const html = await response.text();
    const origin = url.origin;

    let title = 'E-Invite Hub — Beautiful Invitations. Unforgettable Experiences.';
    let description =
      'Discover beautifully designed digital invitations for your special moments. Choose your favourite design, personalize every detail with our team and share your celebration through one beautiful link.';
    let ogImage = '/src/assets/images/hero_einvite_showcase_1796870454622.webp';
    let logoUrl = '';
    let canonicalBase = 'https://einvitehub.com';
    let robots = 'index, follow';

    if (isSupabasePublicConfigured(context.env)) {
      try {
        const settings = await getPublicSettings(context.env);
        canonicalBase = (
          settings.seo_defaults?.canonical_domain ||
          origin ||
          'https://einvitehub.com'
        ).replace(/\/+$/, '');
        title = settings.seo_defaults?.site_title || title;
        description = settings.seo_defaults?.site_description || description;
        ogImage =
          settings.seo_defaults?.og_image ||
          settings.homepage_content?.hero_image ||
          ogImage;
        logoUrl = (settings.logo_url || '').trim();
      } catch {
        // Fall back gracefully to static defaults if Supabase is temporarily unavailable
      }
    }

    const cleanPath = reqPath === '/' ? '/' : reqPath.replace(/\/+$/, '');
    const isMainSpaHtml = /<div\s+id=["']root["']\s*><\/div>/i.test(html);
    let passthroughStandaloneHtml = false;

    if (cleanPath === '/admnrfq' || cleanPath.startsWith('/admnrfq/')) {
      title = 'Admin Console | E-Invite Hub';
      description = 'Authorized administrator console for E-Invite Hub.';
      robots = 'noindex, nofollow';
    } else if (cleanPath === '/designs') {
      title = 'Explore Invitation Designs | E-Invite Hub';
      description =
        'Explore handcrafted digital invitation demos for weddings, Nikah, engagements, birthdays, anniversaries, and special celebrations.';
    } else if (cleanPath.startsWith('/category/') && isSupabasePublicConfigured(context.env)) {
      const slug = decodeURIComponent(cleanPath.replace(/^\/category\//, '').split('/')[0] || '');
      if (slug) {
        try {
          const cats = await listPublicCategories(context.env);
          const cat = cats.find((c) => c.slug === slug);
          if (cat) {
            title = cat.seo_title || `${cat.name} | E-Invite Hub`;
            description = cat.seo_description || cat.description || description;
            if (cat.cover_image) ogImage = cat.cover_image;
          }
        } catch {
          // Keep default metadata
        }
      }
    } else if (cleanPath.startsWith('/demo/') && isSupabasePublicConfigured(context.env)) {
      const slug = decodeURIComponent(cleanPath.replace(/^\/demo\//, '').split('/')[0] || '');
      if (slug) {
        try {
          const demo = await getPublicDemoBySlugOrCode(context.env, slug);
          if (demo) {
            title = demo.seo_title || `${demo.name} (${demo.demo_code}) | E-Invite Hub`;
            description = demo.seo_description || demo.short_description || description;
            if (demo.cover_image) ogImage = demo.cover_image;
          }
        } catch {
          // Keep default metadata
        }
      }
    } else if (cleanPath.startsWith('/live-demo/')) {
      robots = 'noindex, nofollow';
      const slug = decodeURIComponent(cleanPath.replace(/^\/live-demo\//, '').split('/')[0] || '');
      if (slug && isSupabasePublicConfigured(context.env)) {
        try {
          const demo = await getPublicDemoBySlugOrCode(context.env, slug);
          if (demo) {
            title = `Live Demo — ${demo.name} (${demo.demo_code}) | E-Invite Hub`;
            description = demo.short_description || description;
            if (demo.cover_image) ogImage = demo.cover_image;
          }
        } catch {
          // Keep default metadata
        }
      }
    } else if (cleanPath === '/palace-story') {
      title = 'Palace Story — Royal Wedding Invitation | E-Invite Hub';
      description =
        'Royal palace wedding invitation with cinematic opening film, multi-event schedule, gallery, countdown and RSVP.';
      ogImage = '/palace-story/assets/hero-palace.webp';
      robots = 'index, follow';

      const inviteSlug = (url.searchParams.get('invite') || '').trim();
      if (inviteSlug) {
        robots = 'noindex, nofollow';
        if (isSupabasePublicConfigured(context.env)) {
          try {
            const inv = await getPublicInvitationBySlug(context.env, inviteSlug);
            if (inv) {
              title =
                inv.seo_title ||
                `${inv.couple_or_person_names} — ${inv.event_title} | E-Invite Hub`;
              description =
                inv.seo_description ||
                `You are warmly invited to celebrate ${inv.couple_or_person_names}${
                  inv.venue_details?.venue_name ? ` at ${inv.venue_details.venue_name}` : ''
                }.`;
              if (inv.customization_data?.hero_photo) {
                ogImage = inv.customization_data.hero_photo;
              } else if (inv.gallery_images?.[0]) {
                ogImage = inv.gallery_images[0];
              }
            }
          } catch {
            // Keep Palace Story demo metadata if lookup fails
          }
        }
      }
    } else if (cleanPath === '/noor-mahal') {
      title = 'Noor Mahal — Nikah Invitation | E-Invite Hub';
      robots = 'index, follow';

      const inviteSlug = (url.searchParams.get('invite') || '').trim();
      if (inviteSlug) {
        robots = 'noindex, nofollow';
        if (isSupabasePublicConfigured(context.env)) {
          try {
            const inv = await getPublicInvitationBySlug(context.env, inviteSlug);
            if (inv) {
              title =
                inv.seo_title ||
                `${inv.couple_or_person_names} — ${inv.event_title} | E-Invite Hub`;
              description =
                inv.seo_description ||
                `You are warmly invited to celebrate ${inv.couple_or_person_names}${
                  inv.venue_details?.venue_name ? ` at ${inv.venue_details.venue_name}` : ''
                }.`;
              if (inv.customization_data?.hero_photo) {
                ogImage = inv.customization_data.hero_photo;
              } else if (inv.gallery_images?.[0]) {
                ogImage = inv.gallery_images[0];
              }
            }
          } catch {
            // Keep Noor Mahal demo metadata if lookup fails
          }
        }
      }
    } else if (cleanPath.startsWith('/i/')) {
      const iParts = cleanPath.replace(/^\/i\//, '').split('/').filter(Boolean);
      if (iParts.length === 2) {
        robots = 'noindex, nofollow';
        const namesPart = decodeURIComponent(iParts[0]);
        const codePart = decodeURIComponent(iParts[1]);
        const invSlug = `${namesPart}-${codePart}`.toLowerCase();
        if (invSlug && isSupabasePublicConfigured(context.env)) {
          try {
            const inv = await getPublicInvitationBySlug(context.env, invSlug);
            if (inv) {
              title =
                inv.seo_title ||
                `${inv.couple_or_person_names} — ${inv.event_title} | E-Invite Hub`;
              description =
                inv.seo_description ||
                `You are warmly invited to celebrate ${inv.couple_or_person_names}${
                  inv.venue_details?.venue_name ? ` at ${inv.venue_details.venue_name}` : ''
                }.`;
              if (inv.customization_data?.hero_photo) {
                ogImage = inv.customization_data.hero_photo;
              } else if (inv.gallery_images?.[0]) {
                ogImage = inv.gallery_images[0];
              }
            }
          } catch {
            // Keep default metadata
          }
        }
      } else {
        title = 'Page Not Found | E-Invite Hub';
        description = 'The requested page could not be found on E-Invite Hub.';
        robots = 'noindex, nofollow';
      }
    } else if (!isMainSpaHtml) {
      passthroughStandaloneHtml = true;
    } else if (cleanPath !== '/') {
      title = 'Page Not Found | E-Invite Hub';
      description = 'The requested page could not be found on E-Invite Hub.';
      robots = 'noindex, nofollow';
    }

    if (passthroughStandaloneHtml) {
      const headers = new Headers(response.headers);
      headers.delete('content-length');
      headers.set('content-type', 'text/html; charset=utf-8');
      return new Response(html, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }

    const normalizedPath = reqPath === '/' ? '/' : reqPath.replace(/\/+$/, '');
    const canonical = `${canonicalBase}${normalizedPath}`;
    const resolvedOgImage =
      ogImage && ogImage.startsWith('/') ? `${canonicalBase}${ogImage}` : ogImage;

    let out = html;
    out = replaceOrAppendMeta(
      out,
      /<title>[\s\S]*?<\/title>/i,
      `<title>${escapeHtml(title)}</title>`
    );
    out = replaceOrAppendMeta(
      out,
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapeHtml(description)}" />`
    );
    out = replaceOrAppendMeta(
      out,
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="robots" content="${escapeHtml(robots)}" />`
    );
    out = replaceOrAppendMeta(
      out,
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapeHtml(title)}" />`
    );
    out = replaceOrAppendMeta(
      out,
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${escapeHtml(description)}" />`
    );
    out = replaceOrAppendMeta(
      out,
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${escapeHtml(canonical)}" />`
    );
    out = replaceOrAppendMeta(
      out,
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${escapeHtml(title)}" />`
    );
    out = replaceOrAppendMeta(
      out,
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${escapeHtml(description)}" />`
    );
    out = replaceOrAppendMeta(
      out,
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeHtml(canonical)}" />`
    );

    if (resolvedOgImage) {
      out = replaceOrAppendMeta(
        out,
        /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:image" content="${escapeHtml(resolvedOgImage)}" />`
      );
      out = replaceOrAppendMeta(
        out,
        /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="twitter:image" content="${escapeHtml(resolvedOgImage)}" />`
      );
    }

    if (logoUrl && (logoUrl.startsWith('/') || /^https?:\/\//i.test(logoUrl))) {
      const resolvedFavicon = logoUrl.startsWith('/') ? `${canonicalBase}${logoUrl}` : logoUrl;
      out = replaceOrAppendMeta(
        out,
        /<link\s+rel="icon"\s+href="[^"]*"\s*\/?>/i,
        `<link rel="icon" href="${escapeHtml(resolvedFavicon)}" />`
      );
      out = replaceOrAppendMeta(
        out,
        /<link\s+rel="apple-touch-icon"\s+href="[^"]*"\s*\/?>/i,
        `<link rel="apple-touch-icon" href="${escapeHtml(resolvedFavicon)}" />`
      );
    }

    const headers = new Headers(response.headers);
    headers.delete('content-length');
    headers.set('content-type', 'text/html; charset=utf-8');
    return new Response(out, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch {
    return response;
  }
};
