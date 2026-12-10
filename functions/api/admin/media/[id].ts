import { deleteMediaAsset } from '../../../_lib/data';
import { errorResponse, jsonResponse } from '../../../_lib/http';
import { requireAdmin } from '../../../_lib/supabase';
import type { Env, PagesFunction } from '../../../_lib/types';

export const onRequestDelete: PagesFunction<Env, 'id'> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const id = decodeURIComponent(context.params.id || '');
    await deleteMediaAsset(auth.supabase, id);
    return jsonResponse({ ok: true });
  } catch (err) {
    return errorResponse((err as Error).message, 400);
  }
};
