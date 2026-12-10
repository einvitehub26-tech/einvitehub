import { listRsvpsForInvitation } from '../../../../_lib/data';
import { errorResponse, jsonResponse } from '../../../../_lib/http';
import { requireAdmin } from '../../../../_lib/supabase';
import type { Env, PagesFunction } from '../../../../_lib/types';

export const onRequestGet: PagesFunction<Env, 'id'> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const id = decodeURIComponent(context.params.id || '');
    const rsvps = await listRsvpsForInvitation(auth.supabase, id);
    return jsonResponse({ rsvps });
  } catch (err) {
    return errorResponse((err as Error).message, 500);
  }
};
