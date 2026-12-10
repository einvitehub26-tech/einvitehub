# E-Invite Hub — Cloudflare Workers & Pages + Supabase Deployment Guide

Bespoke digital invitation showcase, concierge personalization workflow, hosted client invitations, and administrator console built with React, Vite, Tailwind CSS, Cloudflare Workers / Pages Functions, and Supabase.

---

## Architecture Overview (100% Free Tier Friendly)

- **Static Frontend (`dist/`)**: React 19 + Vite + TypeScript + Tailwind CSS with native Cloudflare SPA routing (`not_found_handling: "single-page-application"` — no `_redirects` file required).
- **Backend API & Edge SEO (`worker.ts` + `functions/`)**: Shared fetch handlers serving `/api/public/*`, `/api/admin/*`, `/sitemap.xml`, `/robots.txt`, and per-route HTML SEO metadata injection.
- **Database, Auth & Storage (`supabase/schema.sql`)**:
  - Public storefront reads and guest RSVP submissions use the Supabase **anon key** governed by **Row Level Security (RLS)**.
  - Admin operations (`/admin` and `/api/admin/*`) authenticate with **Supabase Auth (email + password)**, verified on every request against Supabase Auth JWT + `public.admin_users` before using `SUPABASE_SERVICE_ROLE_KEY`.
  - Media uploads are stored in the Supabase Storage **`einvite-media`** public bucket.

---

## Step-by-Step Deployment Instructions

### a) Create Supabase Project, Run Schema & Create Admin User

1. Create a free project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor** -> **New query**, paste the full contents of `supabase/schema.sql`, and click **Run**.
3. Disable public signups in **Authentication** -> **Providers** -> **Email** so customers cannot register.
4. Create your administrator login in **Authentication** -> **Users** -> **Add user** -> **Create new user** (email + password, with *Auto Confirm User* checked).
5. Grant admin access to that email in **SQL Editor**:
   ```sql
   insert into public.admin_users (email, role)
   values ('your-admin@einvitehub.com', 'super_admin')
   on conflict (email) do nothing;
   ```
6. Copy your project credentials from **Project Settings** -> **API**:
   - **Project URL** (`VITE_SUPABASE_URL` / `SUPABASE_URL`)
   - **anon public key** (`VITE_SUPABASE_ANON_KEY`)
   - **service_role secret key** (`SUPABASE_SERVICE_ROLE_KEY`)

---

### b) Deploy on Cloudflare Workers (Recommended — Default Cloudflare Git Integration)

1. Push your latest code (including `wrangler.jsonc`, `worker.ts`, `bun.lock`, and `package.json`) to GitHub.
2. In the [Cloudflare Dashboard](https://dash.cloudflare.com/) -> **Workers & Pages** -> **Create** -> **Import a repository**, connect your repository with:
   - **Build command**: `bun run build` (or `npm run build`)
   - **Deploy command**: `npx wrangler deploy`
3. Configure **BOTH Build variables and Runtime secrets** in your Cloudflare Worker settings:
   - **Settings -> Build -> Variables and secrets** (embedded into the Vite frontend bundle during build):
     - `VITE_SUPABASE_URL`
     - `VITE_SUPABASE_ANON_KEY`
   - **Settings -> Variables and secrets** (available to `worker.ts` at runtime; mark `SUPABASE_SERVICE_ROLE_KEY` as **Secret**):
     - `SUPABASE_URL`
     - `SUPABASE_SERVICE_ROLE_KEY`
     - `VITE_SUPABASE_URL`
     - `VITE_SUPABASE_ANON_KEY`
4. Trigger a deployment, then attach `einvitehub.com` under **Settings -> Domains & Routes**.

---

### c) Alternative: Deploy on Cloudflare Pages

If you prefer a **Cloudflare Pages** project (`Looking to deploy Pages? Get started`), set:
- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **Environment variables** (`Production` and `Preview`): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` (Secret).
*(If deploying to Pages via Git, remove `wrangler.jsonc` or switch it to `"pages_build_output_dir": "./dist"` without `"main"`.)*
