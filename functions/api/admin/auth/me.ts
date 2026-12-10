import { jsonResponse } from '../../../_lib/http';
import { requireAdmin } from '../../../_lib/supabase';
import type { Env, PagesFunction } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  return jsonResponse({ user: auth.adminUser, mode: 'supabase' });
};
