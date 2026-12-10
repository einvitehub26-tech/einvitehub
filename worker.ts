import type { Env, EventContext, PagesFunction } from './functions/_lib/types';
import { errorResponse } from './functions/_lib/http';
import { onRequest as seoMiddleware } from './functions/_middleware';
import { onRequestGet as robotsGet } from './functions/robots.txt';
import { onRequestGet as sitemapGet } from './functions/sitemap.xml';
import { onRequestGet as publicBootstrapGet } from './functions/api/public/bootstrap';
import { onRequestGet as publicDemosGet } from './functions/api/public/demos/index';
import { onRequestGet as publicDemoBySlugGet } from './functions/api/public/demos/[slug]';
import { onRequestGet as publicInvitationBySlugGet } from './functions/api/public/invitations/[slug]';
import { onRequestPost as publicInvitationRsvpPost } from './functions/api/public/invitations/[slug]/rsvp';
import { onRequestGet as adminAuthStatusGet } from './functions/api/admin/auth/status';
import { onRequestGet as adminAuthMeGet } from './functions/api/admin/auth/me';
import { onRequestGet as adminStatsGet } from './functions/api/admin/stats';
import {
  onRequestGet as adminSettingsGet,
  onRequestPut as adminSettingsPut,
} from './functions/api/admin/settings';
import {
  onRequestGet as adminCategoriesGet,
  onRequestPost as adminCategoriesPost,
} from './functions/api/admin/categories/index';
import {
  onRequestDelete as adminCategoryDelete,
  onRequestPut as adminCategoryPut,
} from './functions/api/admin/categories/[id]';
import {
  onRequestGet as adminDemosGet,
  onRequestPost as adminDemosPost,
} from './functions/api/admin/demos/index';
import {
  onRequestDelete as adminDemoDelete,
  onRequestPut as adminDemoPut,
} from './functions/api/admin/demos/[id]';
import {
  onRequestGet as adminInvitationsGet,
  onRequestPost as adminInvitationsPost,
} from './functions/api/admin/invitations/index';
import { onRequestGet as adminInvitationCheckSlugGet } from './functions/api/admin/invitations/check-slug';
import {
  onRequestDelete as adminInvitationDelete,
  onRequestPut as adminInvitationPut,
} from './functions/api/admin/invitations/[id]';
import { onRequestGet as adminInvitationRsvpsGet } from './functions/api/admin/invitations/[id]/rsvps';
import {
  onRequestGet as adminEnquiriesGet,
  onRequestPost as adminEnquiriesPost,
} from './functions/api/admin/enquiries/index';
import {
  onRequestDelete as adminEnquiryDelete,
  onRequestPut as adminEnquiryPut,
} from './functions/api/admin/enquiries/[id]';
import {
  onRequestGet as adminTestimonialsGet,
  onRequestPost as adminTestimonialsPost,
} from './functions/api/admin/testimonials/index';
import {
  onRequestDelete as adminTestimonialDelete,
  onRequestPut as adminTestimonialPut,
} from './functions/api/admin/testimonials/[id]';
import {
  onRequestGet as adminFaqsGet,
  onRequestPost as adminFaqsPost,
} from './functions/api/admin/faqs/index';
import {
  onRequestDelete as adminFaqDelete,
  onRequestPut as adminFaqPut,
} from './functions/api/admin/faqs/[id]';
import { onRequestGet as adminMediaGet } from './functions/api/admin/media/index';
import { onRequestPost as adminMediaUploadPost } from './functions/api/admin/media/upload';
import { onRequestDelete as adminMediaDelete } from './functions/api/admin/media/[id]';

type ExecutionContext = {
  waitUntil: (promise: Promise<unknown>) => void;
  passThroughOnException: () => void;
};

function makeContext<P extends string = string>(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  params: Record<P, string>,
  nextFn?: (input?: Request | string, init?: RequestInit) => Promise<Response>
): EventContext<Env, P> {
  const url = new URL(request.url);
  return {
    request,
    functionPath: url.pathname,
    waitUntil: (p) => ctx.waitUntil(p),
    passThroughOnException: () => ctx.passThroughOnException(),
    next:
      nextFn ||
      (async (input?: Request | string, init?: RequestInit) => {
        if (!env.ASSETS) {
          return new Response('Static assets binding unavailable.', { status: 500 });
        }
        return env.ASSETS.fetch(input ?? request, init);
      }),
    env,
    params,
    data: {},
  };
}

async function runHandler<P extends string = string>(
  handler: PagesFunction<Env, P>,
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  params: Record<P, string>
): Promise<Response> {
  return handler(makeContext(request, env, ctx, params));
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method.toUpperCase();

    // SEO endpoints
    if (pathname === '/robots.txt' && method === 'GET') {
      return runHandler(robotsGet, request, env, ctx, {});
    }
    if (pathname === '/sitemap.xml' && method === 'GET') {
      return runHandler(sitemapGet, request, env, ctx, {});
    }

    // Public API routes
    if (pathname === '/api/public/bootstrap') {
      if (method !== 'GET') return errorResponse('Method not allowed.', 405);
      return runHandler(publicBootstrapGet, request, env, ctx, {});
    }
    if (pathname === '/api/public/demos') {
      if (method !== 'GET') return errorResponse('Method not allowed.', 405);
      return runHandler(publicDemosGet, request, env, ctx, {});
    }
    const publicDemoMatch = /^\/api\/public\/demos\/([^/]+)$/.exec(pathname);
    if (publicDemoMatch) {
      if (method !== 'GET') return errorResponse('Method not allowed.', 405);
      return runHandler(publicDemoBySlugGet, request, env, ctx, { slug: publicDemoMatch[1] });
    }
    const publicInvRsvpMatch = /^\/api\/public\/invitations\/([^/]+)\/rsvp$/.exec(pathname);
    if (publicInvRsvpMatch) {
      if (method !== 'POST') return errorResponse('Method not allowed.', 405);
      return runHandler(publicInvitationRsvpPost, request, env, ctx, { slug: publicInvRsvpMatch[1] });
    }
    const publicInvMatch = /^\/api\/public\/invitations\/([^/]+)$/.exec(pathname);
    if (publicInvMatch) {
      if (method !== 'GET') return errorResponse('Method not allowed.', 405);
      return runHandler(publicInvitationBySlugGet, request, env, ctx, { slug: publicInvMatch[1] });
    }

    // Admin auth & overview routes
    if (pathname === '/api/admin/auth/status') {
      if (method !== 'GET') return errorResponse('Method not allowed.', 405);
      return runHandler(adminAuthStatusGet, request, env, ctx, {});
    }
    if (pathname === '/api/admin/auth/me') {
      if (method !== 'GET') return errorResponse('Method not allowed.', 405);
      return runHandler(adminAuthMeGet, request, env, ctx, {});
    }
    if (pathname === '/api/admin/stats') {
      if (method !== 'GET') return errorResponse('Method not allowed.', 405);
      return runHandler(adminStatsGet, request, env, ctx, {});
    }
    if (pathname === '/api/admin/settings') {
      if (method === 'GET') return runHandler(adminSettingsGet, request, env, ctx, {});
      if (method === 'PUT') return runHandler(adminSettingsPut, request, env, ctx, {});
      return errorResponse('Method not allowed.', 405);
    }

    // Admin categories
    if (pathname === '/api/admin/categories') {
      if (method === 'GET') return runHandler(adminCategoriesGet, request, env, ctx, {});
      if (method === 'POST') return runHandler(adminCategoriesPost, request, env, ctx, {});
      return errorResponse('Method not allowed.', 405);
    }
    const adminCategoryIdMatch = /^\/api\/admin\/categories\/([^/]+)$/.exec(pathname);
    if (adminCategoryIdMatch) {
      if (method === 'PUT') return runHandler(adminCategoryPut, request, env, ctx, { id: adminCategoryIdMatch[1] });
      if (method === 'DELETE') return runHandler(adminCategoryDelete, request, env, ctx, { id: adminCategoryIdMatch[1] });
      return errorResponse('Method not allowed.', 405);
    }

    // Admin demos
    if (pathname === '/api/admin/demos') {
      if (method === 'GET') return runHandler(adminDemosGet, request, env, ctx, {});
      if (method === 'POST') return runHandler(adminDemosPost, request, env, ctx, {});
      return errorResponse('Method not allowed.', 405);
    }
    const adminDemoIdMatch = /^\/api\/admin\/demos\/([^/]+)$/.exec(pathname);
    if (adminDemoIdMatch) {
      if (method === 'PUT') return runHandler(adminDemoPut, request, env, ctx, { id: adminDemoIdMatch[1] });
      if (method === 'DELETE') return runHandler(adminDemoDelete, request, env, ctx, { id: adminDemoIdMatch[1] });
      return errorResponse('Method not allowed.', 405);
    }

    // Admin invitations
    if (pathname === '/api/admin/invitations') {
      if (method === 'GET') return runHandler(adminInvitationsGet, request, env, ctx, {});
      if (method === 'POST') return runHandler(adminInvitationsPost, request, env, ctx, {});
      return errorResponse('Method not allowed.', 405);
    }
    if (pathname === '/api/admin/invitations/check-slug') {
      if (method !== 'GET') return errorResponse('Method not allowed.', 405);
      return runHandler(adminInvitationCheckSlugGet, request, env, ctx, {});
    }
    const adminInvRsvpsMatch = /^\/api\/admin\/invitations\/([^/]+)\/rsvps$/.exec(pathname);
    if (adminInvRsvpsMatch) {
      if (method !== 'GET') return errorResponse('Method not allowed.', 405);
      return runHandler(adminInvitationRsvpsGet, request, env, ctx, { id: adminInvRsvpsMatch[1] });
    }
    const adminInvIdMatch = /^\/api\/admin\/invitations\/([^/]+)$/.exec(pathname);
    if (adminInvIdMatch) {
      if (method === 'PUT') return runHandler(adminInvitationPut, request, env, ctx, { id: adminInvIdMatch[1] });
      if (method === 'DELETE') return runHandler(adminInvitationDelete, request, env, ctx, { id: adminInvIdMatch[1] });
      return errorResponse('Method not allowed.', 405);
    }

    // Admin enquiries
    if (pathname === '/api/admin/enquiries') {
      if (method === 'GET') return runHandler(adminEnquiriesGet, request, env, ctx, {});
      if (method === 'POST') return runHandler(adminEnquiriesPost, request, env, ctx, {});
      return errorResponse('Method not allowed.', 405);
    }
    const adminEnquiryIdMatch = /^\/api\/admin\/enquiries\/([^/]+)$/.exec(pathname);
    if (adminEnquiryIdMatch) {
      if (method === 'PUT') return runHandler(adminEnquiryPut, request, env, ctx, { id: adminEnquiryIdMatch[1] });
      if (method === 'DELETE') return runHandler(adminEnquiryDelete, request, env, ctx, { id: adminEnquiryIdMatch[1] });
      return errorResponse('Method not allowed.', 405);
    }

    // Admin testimonials
    if (pathname === '/api/admin/testimonials') {
      if (method === 'GET') return runHandler(adminTestimonialsGet, request, env, ctx, {});
      if (method === 'POST') return runHandler(adminTestimonialsPost, request, env, ctx, {});
      return errorResponse('Method not allowed.', 405);
    }
    const adminTestimonialIdMatch = /^\/api\/admin\/testimonials\/([^/]+)$/.exec(pathname);
    if (adminTestimonialIdMatch) {
      if (method === 'PUT') return runHandler(adminTestimonialPut, request, env, ctx, { id: adminTestimonialIdMatch[1] });
      if (method === 'DELETE') return runHandler(adminTestimonialDelete, request, env, ctx, { id: adminTestimonialIdMatch[1] });
      return errorResponse('Method not allowed.', 405);
    }

    // Admin FAQs
    if (pathname === '/api/admin/faqs') {
      if (method === 'GET') return runHandler(adminFaqsGet, request, env, ctx, {});
      if (method === 'POST') return runHandler(adminFaqsPost, request, env, ctx, {});
      return errorResponse('Method not allowed.', 405);
    }
    const adminFaqIdMatch = /^\/api\/admin\/faqs\/([^/]+)$/.exec(pathname);
    if (adminFaqIdMatch) {
      if (method === 'PUT') return runHandler(adminFaqPut, request, env, ctx, { id: adminFaqIdMatch[1] });
      if (method === 'DELETE') return runHandler(adminFaqDelete, request, env, ctx, { id: adminFaqIdMatch[1] });
      return errorResponse('Method not allowed.', 405);
    }

    // Admin media
    if (pathname === '/api/admin/media') {
      if (method !== 'GET') return errorResponse('Method not allowed.', 405);
      return runHandler(adminMediaGet, request, env, ctx, {});
    }
    if (pathname === '/api/admin/media/upload') {
      if (method !== 'POST') return errorResponse('Method not allowed.', 405);
      return runHandler(adminMediaUploadPost, request, env, ctx, {});
    }
    const adminMediaIdMatch = /^\/api\/admin\/media\/([^/]+)$/.exec(pathname);
    if (adminMediaIdMatch) {
      if (method !== 'DELETE') return errorResponse('Method not allowed.', 405);
      return runHandler(adminMediaDelete, request, env, ctx, { id: adminMediaIdMatch[1] });
    }

    // Unknown API paths must return JSON 404 instead of SPA HTML
    if (pathname.startsWith('/api/')) {
      return errorResponse('API endpoint not found.', 404);
    }

    // Static assets + SPA HTML fallback wrapped with dynamic SEO meta injection
    return seoMiddleware(makeContext(request, env, ctx, {}));
  },
};
