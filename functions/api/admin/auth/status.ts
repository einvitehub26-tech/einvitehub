import { jsonResponse } from '../../../_lib/http';
import {
  isSupabasePublicConfigured,
  isSupabaseServerConfigured,
} from '../../../_lib/supabase';
import type { Env, PagesFunction } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  return jsonResponse({
    mode: 'supabase',
    supabasePublicConfigured: isSupabasePublicConfigured(context.env),
    supabaseServerConfigured: isSupabaseServerConfigured(context.env),
  });
};
