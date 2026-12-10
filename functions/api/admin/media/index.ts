import { listMediaAssets } from '../../../_lib/data';
import { errorResponse, jsonResponse } from '../../../_lib/http';
import { requireAdmin } from '../../../_lib/supabase';
import type { Env, PagesFunction } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const assets = await listMediaAssets(auth.supabase);
    return jsonResponse({ assets });
  } catch (err) {
    return errorResponse((err as Error).message, 500);
  }
};
