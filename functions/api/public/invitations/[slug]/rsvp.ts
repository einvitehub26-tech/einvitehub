import { submitPublicRsvp } from '../../../../_lib/data';
import { errorResponse, jsonResponse, parseJsonBody } from '../../../../_lib/http';
import type { Env, PagesFunction } from '../../../../_lib/types';

export const onRequestPost: PagesFunction<Env, 'slug'> = async (context) => {
  try {
    const invitationIdOrSlug = decodeURIComponent(context.params.slug || '');
    const body = await parseJsonBody<{
      guest_name?: unknown;
      attendance?: unknown;
      guest_count?: unknown;
      message?: unknown;
    }>(context.request);
    const rsvp = await submitPublicRsvp(context.env, invitationIdOrSlug, body);
    return jsonResponse({ rsvp }, 201);
  } catch (err) {
    return errorResponse((err as Error).message, 400);
  }
};
