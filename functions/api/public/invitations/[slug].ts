import { getPublicInvitationBySlug } from '../../../_lib/data';
import { errorResponse, jsonResponse } from '../../../_lib/http';
import type { Env, PagesFunction } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env, 'slug'> = async (context) => {
  try {
    const slug = decodeURIComponent(context.params.slug || '');
    const invitation = await getPublicInvitationBySlug(context.env, slug);
    if (!invitation) {
      return errorResponse('Invitation not found or not yet published.', 404);
    }
    return jsonResponse({ invitation });
  } catch (err) {
    return errorResponse((err as Error).message, 500);
  }
};
