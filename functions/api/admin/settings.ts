import { getAdminSettings, updateAdminSettings } from '../../_lib/data';
import { errorResponse, jsonResponse, parseJsonBody } from '../../_lib/http';
import { requireAdmin } from '../../_lib/supabase';
import type { Env, PagesFunction, WebsiteSettingsRecord } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const settings = await getAdminSettings(auth.supabase);
    return jsonResponse({ settings });
  } catch (err) {
    return errorResponse((err as Error).message, 500);
  }
};

export const onRequestPut: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const body = await parseJsonBody<Partial<WebsiteSettingsRecord>>(context.request);
    const settings = await updateAdminSettings(auth.supabase, body);
    return jsonResponse({ settings });
  } catch (err) {
    return errorResponse((err as Error).message, 400);
  }
};
