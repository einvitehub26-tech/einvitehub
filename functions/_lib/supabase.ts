import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { errorResponse } from './http';
import type { AdminUser, Env, EventContext } from './types';

export function getSupabaseUrl(env: Env): string {
  return String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim();
}

export function getSupabaseAnonKey(env: Env): string {
  return String(env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || '').trim();
}

export function getSupabaseServiceRoleKey(env: Env): string {
  return String(env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
}

export function isSupabasePublicConfigured(env: Env): boolean {
  return Boolean(getSupabaseUrl(env) && getSupabaseAnonKey(env));
}

export function isSupabaseServerConfigured(env: Env): boolean {
  return Boolean(getSupabaseUrl(env) && getSupabaseServiceRoleKey(env));
}

export function getAnonSupabase(env: Env): SupabaseClient | null {
  const url = getSupabaseUrl(env);
  const anonKey = getSupabaseAnonKey(env);
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export function getServiceSupabase(env: Env): SupabaseClient | null {
  const url = getSupabaseUrl(env);
  const serviceKey = getSupabaseServiceRoleKey(env);
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export async function requireAdmin<P extends string = string>(
  context: EventContext<Env, P>
): Promise<
  | { ok: true; adminUser: AdminUser; supabase: SupabaseClient }
  | { ok: false; response: Response }
> {
  const supabase = getServiceSupabase(context.env);
  if (!supabase) {
    return {
      ok: false,
      response: errorResponse(
        'Supabase Functions credentials (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY) are not configured.',
        503
      ),
    };
  }

  const authHeader = context.request.headers.get('authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const token = match?.[1]?.trim();

  if (!token) {
    return {
      ok: false,
      response: errorResponse('Administrator authentication required.', 401),
    };
  }

  const { data: authData, error: authErr } = await supabase.auth.getUser(token);
  if (authErr || !authData?.user) {
    return {
      ok: false,
      response: errorResponse('Session expired or invalid administrator token.', 401),
    };
  }

  const user = authData.user;
  const userEmail = (user.email || '').trim().toLowerCase();

  let adminRecord: { id: string; user_id: string | null; email: string; role: string } | null = null;

  const byUid = await supabase
    .from('admin_users')
    .select('id, user_id, email, role')
    .eq('user_id', user.id)
    .maybeSingle();

  if (byUid.data) {
    adminRecord = byUid.data;
  } else if (userEmail) {
    const byEmail = await supabase
      .from('admin_users')
      .select('id, user_id, email, role')
      .ilike('email', userEmail)
      .maybeSingle();
    if (byEmail.data) {
      adminRecord = byEmail.data;
      if (!byEmail.data.user_id) {
        await supabase.from('admin_users').update({ user_id: user.id }).eq('id', byEmail.data.id);
      }
    }
  }

  if (!adminRecord) {
    return {
      ok: false,
      response: errorResponse('This account is not authorized in public.admin_users.', 403),
    };
  }

  return {
    ok: true,
    adminUser: {
      id: user.id,
      email: userEmail || adminRecord.email,
      role: adminRecord.role,
    },
    supabase,
  };
}
