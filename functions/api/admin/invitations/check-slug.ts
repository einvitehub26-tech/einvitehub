import { checkInvitationSlugAvailability } from '../../../_lib/data';
import { errorResponse, jsonResponse } from '../../../_lib/http';
import { requireAdmin } from '../../../_lib/supabase';
import type { Env, PagesFunction } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const url = new URL(context.request.url);
    const slug = url.searchParams.get('slug') || '';
    const excludeId = url.searchParams.get('excludeId') || undefined;
    const result = await checkInvitationSlugAvailability(auth.supabase, slug, excludeId);
    return jsonResponse(result);
  } catch (err) {
    return errorResponse((err as Error).message, 400);
  }
};
