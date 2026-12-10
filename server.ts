import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  hashPassword,
  isSupabasePublicConfigured,
  isSupabaseServerConfigured,
  requireAdminAuth,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.js';
import * as dataService from './server/dataService.js';
import { readLocalStore, writeLocalStore, UPLOADS_DIR } from './server/store.js';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function injectDynamicMeta(html: string, reqPath: string, origin: string): Promise<string> {
  try {
    const settings = await dataService.getSettings();
    const canonicalBase = (settings.seo_defaults?.canonical_domain || origin || 'https://einvitehub.com').replace(
      /\/+$/,
      ''
    );

    let title = settings.seo_defaults?.site_title || 'E-Invite Hub — Beautiful Invitations. Unforgettable Experiences.';
    let description =
      settings.seo_defaults?.site_description ||
      'Discover beautifully designed digital invitations for your special moments. Choose your favourite design, personalize every detail with our team and share your celebration through one beautiful link.';
    let ogImage = settings.seo_defaults?.og_image || settings.homepage_content?.hero_image || '';
    let canonical = `${canonicalBase}${reqPath === '/' ? '/' : reqPath}`;
    let robotsTag = '<meta name="robots" content="index, follow" />';

    if (reqPath.startsWith('/admin')) {
      title = 'Admin Console | E-Invite Hub';
      description = 'Authorized administrator console for E-Invite Hub.';
      robotsTag = '<meta name="robots" content="noindex, nofollow" />';
    } else if (reqPath.startsWith('/demo/')) {
      const slug = reqPath.replace(/^\/demo\//, '').split('/')[0];
      const demo = await dataService.getDemoBySlugOrCode(decodeURIComponent(slug), false);
      if (demo) {
        title = demo.seo_title || `${demo.name} (${demo.demo_code}) | E-Invite Hub`;
        description = demo.seo_description || demo.short_description || description;
        if (demo.cover_image) ogImage = demo.cover_image;
      }
    } else if (reqPath.startsWith('/category/')) {
      const slug = reqPath.replace(/^\/category\//, '').split('/')[0];
      const cats = await dataService.listCategories(false);
      const cat = cats.find((c) => c.slug === decodeURIComponent(slug));
      if (cat) {
        title = cat.seo_title || `${cat.name} | E-Invite Hub`;
        description = cat.seo_description || cat.description || description;
        if (cat.cover_image) ogImage = cat.cover_image;
      }
    } else if (reqPath.startsWith('/invite/')) {
      const parts = reqPath.replace(/^\/invite\//, '').split('/').filter(Boolean);
      const invSlug = parts[0] ? decodeURIComponent(parts[0]) : '';
      if (invSlug) {
        const inv = await dataService.getPublicInvitationBySlug(invSlug);
        if (inv) {
          title = inv.seo_title || `${inv.couple_or_person_names} — ${inv.event_title} | E-Invite Hub`;
          description =
            inv.seo_description ||
            `You are warmly invited to celebrate ${inv.couple_or_person_names}${inv.venue_details?.venue_name ? ` at ${inv.venue_details.venue_name}` : ''}.`;
          if (inv.customization_data?.hero_photo) {
            ogImage = inv.customization_data.hero_photo;
          } else if (inv.gallery_images?.[0]) {
            ogImage = inv.gallery_images[0];
          }
          robotsTag = '<meta name="robots" content="noindex, nofollow" />';
        }
      }
    }

    const resolvedOgImage =
      ogImage && ogImage.startsWith('/') ? `${origin}${ogImage}` : ogImage;

    let out = html
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`)
      .replace(
        /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="description" content="${escapeHtml(description)}" />`
      )
      .replace(
        /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:title" content="${escapeHtml(title)}" />`
      )
      .replace(
        /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:description" content="${escapeHtml(description)}" />`
      )
      .replace(
        /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:url" content="${escapeHtml(canonical)}" />`
      )
      .replace(
        /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="twitter:title" content="${escapeHtml(title)}" />`
      )
      .replace(
        /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="twitter:description" content="${escapeHtml(description)}" />`
      )
      .replace(
        /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
        `<link rel="canonical" href="${escapeHtml(canonical)}" />`
      );

    const extraTags = [
      robotsTag,
      resolvedOgImage ? `<meta property="og:image" content="${escapeHtml(resolvedOgImage)}" />` : '',
      resolvedOgImage ? `<meta name="twitter:image" content="${escapeHtml(resolvedOgImage)}" />` : '',
    ]
      .filter(Boolean)
      .join('\n    ');

    out = out.replace('</head>', `    ${extraTags}\n  </head>`);
    return out;
  } catch {
    return html;
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));

  // Serve locally uploaded media safely with strict path confinement
  app.get('/media/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename || '');
    if (!safeName) {
      res.status(404).end();
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, safeName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.sendFile(resolved);
  });

  // SEO robots.txt & sitemap.xml
  app.get('/robots.txt', async (req, res) => {
    const settings = await dataService.getSettings();
    const base = (settings.seo_defaults?.canonical_domain || `${req.protocol}://${req.get('host')}`).replace(
      /\/+$/,
      ''
    );
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api/',
        'Disallow: /invite/',
        '',
        `Sitemap: ${base}/sitemap.xml`,
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', async (req, res) => {
    try {
      const [settings, categories, demos] = await Promise.all([
        dataService.getSettings(),
        dataService.listCategories(false),
        dataService.listDemos({ includeUnpublished: false }),
      ]);
      const base = (settings.seo_defaults?.canonical_domain || `${req.protocol}://${req.get('host')}`).replace(
        /\/+$/,
        ''
      );
      const urls: Array<{ loc: string; lastmod?: string; priority: string }> = [
        { loc: `${base}/`, priority: '1.0' },
        { loc: `${base}/designs`, priority: '0.9' },
        ...categories.map((c) => ({
          loc: `${base}/category/${encodeURIComponent(c.slug)}`,
          lastmod: c.updated_at?.slice(0, 10),
          priority: '0.8',
        })),
        ...demos.map((d) => ({
          loc: `${base}/demo/${encodeURIComponent(d.slug)}`,
          lastmod: d.updated_at?.slice(0, 10),
          priority: '0.8',
        })),
      ];

      const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls.map(
          (u) =>
            `  <url><loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `<lastmod>${escapeXml(u.lastmod)}</lastmod>` : ''}<priority>${u.priority}</priority></url>`
        ),
        '</urlset>',
      ].join('\n');

      res.type('application/xml').send(xml);
    } catch {
      res.status(500).send('');
    }
  });

  // =========================================================================
  // PUBLIC API ROUTES (strictly excludes private customer data & drafts)
  // =========================================================================
  app.get('/api/public/bootstrap', async (_req, res) => {
    try {
      const [settings, categories, featuredDemos, testimonials, faqs] = await Promise.all([
        dataService.getSettings(),
        dataService.listCategories(false),
        dataService.listDemos({ includeUnpublished: false, featuredOnly: true }),
        dataService.listTestimonials(false),
        dataService.listFaqs(false),
      ]);
      res.json({ settings, categories, featuredDemos, testimonials, faqs });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/public/demos', async (req, res) => {
    try {
      const demos = await dataService.listDemos({
        includeUnpublished: false,
        categorySlug: typeof req.query.category === 'string' ? req.query.category : undefined,
        featuredOnly: req.query.featured === 'true',
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        sort: typeof req.query.sort === 'string' ? req.query.sort : undefined,
      });
      res.json({ demos });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/public/demos/:slug', async (req, res) => {
    try {
      const demo = await dataService.getDemoBySlugOrCode(req.params.slug, false);
      if (!demo) {
        res.status(404).json({ error: 'Invitation design not found.' });
        return;
      }
      res.json({ demo });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/public/invitations/:slug', async (req, res) => {
    try {
      const invitation = await dataService.getPublicInvitationBySlug(req.params.slug);
      if (!invitation) {
        res.status(404).json({ error: 'Invitation not found or not yet published.' });
        return;
      }
      res.json({ invitation });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/public/invitations/:id/rsvp', async (req, res) => {
    try {
      const rsvp = await dataService.submitRsvp(req.params.id, req.body || {});
      res.status(201).json({ rsvp });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // =========================================================================
  // ADMIN AUTHENTICATION ROUTES
  // =========================================================================
  app.get('/api/admin/auth/status', (_req, res) => {
    const db = readLocalStore();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const mode = isSupabaseServerConfigured && isSupabasePublicConfigured ? 'supabase' : 'local';
    const needsSetup = mode === 'local' && !envPasscode && !db.admin_credential;
    res.json({
      mode,
      needsSetup,
      supabasePublicConfigured: isSupabasePublicConfigured,
      supabaseServerConfigured: isSupabaseServerConfigured,
    });
  });

  app.post('/api/admin/auth/setup', (req, res) => {
    if (isSupabaseServerConfigured && isSupabasePublicConfigured) {
      res.status(400).json({ error: 'Use Supabase Authentication when Supabase is configured.' });
      return;
    }
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode) {
      res.status(403).json({ error: 'Admin passcode is managed via environment secrets.' });
      return;
    }
    const db = readLocalStore();
    if (db.admin_credential) {
      res.status(403).json({ error: 'Administrator account has already been claimed.' });
      return;
    }
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Please enter a valid administrator email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    db.admin_credential = {
      email,
      password_hash: hashPassword(password),
      role: 'super_admin',
      created_at: new Date().toISOString(),
    };
    writeLocalStore(db);

    const token = signSessionToken({ email, role: 'super_admin' });
    res.status(201).json({ token, user: { email, role: 'super_admin' } });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();

    if (envPasscode) {
      if (password !== envPasscode) {
        res.status(401).json({ error: 'Invalid administrator credentials.' });
        return;
      }
      const resolvedEmail = email || 'admin@einvitehub.com';
      const token = signSessionToken({ email: resolvedEmail, role: 'super_admin' });
      res.json({ token, user: { email: resolvedEmail, role: 'super_admin' } });
      return;
    }

    const db = readLocalStore();
    if (!db.admin_credential) {
      res.status(400).json({ error: 'Administrator setup required first.' });
      return;
    }
    if (
      db.admin_credential.email.toLowerCase() !== email ||
      !verifyPassword(password, db.admin_credential.password_hash)
    ) {
      res.status(401).json({ error: 'Invalid administrator email or password.' });
      return;
    }

    const token = signSessionToken({
      email: db.admin_credential.email,
      role: db.admin_credential.role,
    });
    res.json({
      token,
      user: { email: db.admin_credential.email, role: db.admin_credential.role },
    });
  });

  app.get('/api/admin/auth/me', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    res.json({
      user: req.adminUser,
      mode: dataService.getStorageModeLabel(),
    });
  });

  // =========================================================================
  // PROTECTED ADMIN MANAGEMENT ROUTES
  // =========================================================================
  app.get('/api/admin/stats', requireAdminAuth, async (_req, res) => {
    try {
      const stats = await dataService.getAdminStats();
      res.json({ stats });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Categories CRUD
  app.get('/api/admin/categories', requireAdminAuth, async (_req, res) => {
    try {
      const categories = await dataService.listCategories(true);
      res.json({ categories });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/categories', requireAdminAuth, async (req, res) => {
    try {
      const category = await dataService.createCategory(req.body || {});
      res.status(201).json({ category });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.put('/api/admin/categories/:id', requireAdminAuth, async (req, res) => {
    try {
      const category = await dataService.updateCategory(req.params.id, req.body || {});
      res.json({ category });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/admin/categories/:id', requireAdminAuth, async (req, res) => {
    try {
      await dataService.deleteCategory(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Demos CRUD
  app.get('/api/admin/demos', requireAdminAuth, async (_req, res) => {
    try {
      const demos = await dataService.listDemos({ includeUnpublished: true });
      res.json({ demos });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/demos', requireAdminAuth, async (req, res) => {
    try {
      const demo = await dataService.createDemo(req.body || {});
      res.status(201).json({ demo });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.put('/api/admin/demos/:id', requireAdminAuth, async (req, res) => {
    try {
      const demo = await dataService.updateDemo(req.params.id, req.body || {});
      res.json({ demo });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/admin/demos/:id', requireAdminAuth, async (req, res) => {
    try {
      await dataService.deleteDemo(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Customer Invitations CRUD
  app.get('/api/admin/invitations', requireAdminAuth, async (_req, res) => {
    try {
      const invitations = await dataService.listCustomerInvitations(true);
      res.json({ invitations });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/admin/invitations/check-slug', requireAdminAuth, async (req, res) => {
    try {
      const slug = typeof req.query.slug === 'string' ? req.query.slug : '';
      const excludeId = typeof req.query.excludeId === 'string' ? req.query.excludeId : undefined;
      const result = await dataService.checkInvitationSlugAvailability(slug, excludeId);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/invitations', requireAdminAuth, async (req, res) => {
    try {
      const invitation = await dataService.createCustomerInvitation(req.body || {});
      res.status(201).json({ invitation });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.put('/api/admin/invitations/:id', requireAdminAuth, async (req, res) => {
    try {
      const invitation = await dataService.updateCustomerInvitation(req.params.id, req.body || {});
      res.json({ invitation });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/admin/invitations/:id', requireAdminAuth, async (req, res) => {
    try {
      await dataService.deleteCustomerInvitation(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/admin/invitations/:id/rsvps', requireAdminAuth, async (req, res) => {
    try {
      const rsvps = await dataService.listRsvpsForInvitation(req.params.id);
      res.json({ rsvps });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Enquiries & Orders CRUD
  app.get('/api/admin/enquiries', requireAdminAuth, async (_req, res) => {
    try {
      const enquiries = await dataService.listEnquiries();
      res.json({ enquiries });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/enquiries', requireAdminAuth, async (req, res) => {
    try {
      const enquiry = await dataService.createEnquiry(req.body || {});
      res.status(201).json({ enquiry });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.put('/api/admin/enquiries/:id', requireAdminAuth, async (req, res) => {
    try {
      const enquiry = await dataService.updateEnquiry(req.params.id, req.body || {});
      res.json({ enquiry });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/admin/enquiries/:id', requireAdminAuth, async (req, res) => {
    try {
      await dataService.deleteEnquiry(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Testimonials CRUD
  app.get('/api/admin/testimonials', requireAdminAuth, async (_req, res) => {
    try {
      const testimonials = await dataService.listTestimonials(true);
      res.json({ testimonials });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/testimonials', requireAdminAuth, async (req, res) => {
    try {
      const testimonial = await dataService.createTestimonial(req.body || {});
      res.status(201).json({ testimonial });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.put('/api/admin/testimonials/:id', requireAdminAuth, async (req, res) => {
    try {
      const testimonial = await dataService.updateTestimonial(req.params.id, req.body || {});
      res.json({ testimonial });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/admin/testimonials/:id', requireAdminAuth, async (req, res) => {
    try {
      await dataService.deleteTestimonial(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // FAQs CRUD
  app.get('/api/admin/faqs', requireAdminAuth, async (_req, res) => {
    try {
      const faqs = await dataService.listFaqs(true);
      res.json({ faqs });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/faqs', requireAdminAuth, async (req, res) => {
    try {
      const faq = await dataService.createFaq(req.body || {});
      res.status(201).json({ faq });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.put('/api/admin/faqs/:id', requireAdminAuth, async (req, res) => {
    try {
      const faq = await dataService.updateFaq(req.params.id, req.body || {});
      res.json({ faq });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/admin/faqs/:id', requireAdminAuth, async (req, res) => {
    try {
      await dataService.deleteFaq(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Settings
  app.get('/api/admin/settings', requireAdminAuth, async (_req, res) => {
    try {
      const settings = await dataService.getSettings();
      res.json({ settings });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.put('/api/admin/settings', requireAdminAuth, async (req, res) => {
    try {
      const settings = await dataService.updateSettings(req.body || {});
      res.json({ settings });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Media Library
  app.get('/api/admin/media', requireAdminAuth, async (_req, res) => {
    try {
      const assets = await dataService.listMediaAssets();
      res.json({ assets });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/media/upload', requireAdminAuth, async (req, res) => {
    try {
      const asset = await dataService.uploadMediaAsset(req.body || {});
      res.status(201).json({ asset });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/admin/media/:id', requireAdminAuth, async (req, res) => {
    try {
      await dataService.deleteMediaAsset(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/admin/schema-sql', requireAdminAuth, (_req, res) => {
    const schemaPath = path.resolve(process.cwd(), 'supabase', 'schema.sql');
    if (!fs.existsSync(schemaPath)) {
      res.status(404).json({ error: 'Schema file not found.' });
      return;
    }
    res.type('text/plain').send(fs.readFileSync(schemaPath, 'utf8'));
  });

  // =========================================================================
  // VITE / STATIC SPA SERVING WITH DYNAMIC SEO META INJECTION
  // =========================================================================
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      try {
        const templatePath = path.resolve(process.cwd(), 'index.html');
        let template = fs.readFileSync(templatePath, 'utf8');
        template = await vite.transformIndexHtml(req.originalUrl, template);
        const origin = `${req.protocol}://${req.get('host')}`;
        const routePath = req.originalUrl.split('?')[0];
        const finalHtml = await injectDynamicMeta(template, routePath, origin);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(finalHtml);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.use('*', async (req, res) => {
      if (req.originalUrl.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      const indexHtmlPath = path.join(distDir, 'index.html');
      const template = fs.readFileSync(indexHtmlPath, 'utf8');
      const origin = `${req.protocol}://${req.get('host')}`;
      const routePath = req.originalUrl.split('?')[0];
      const finalHtml = await injectDynamicMeta(template, routePath, origin);
      res.status(200).set({ 'Content-Type': 'text/html' }).end(finalHtml);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`E-Invite Hub server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
