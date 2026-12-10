import { getPublicDemoBySlugOrCode } from '../../../_lib/data';
import { errorResponse, jsonResponse } from '../../../_lib/http';
import type { Env, PagesFunction } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env, 'slug'> = async (context) => {
  try {
    const slug = decodeURIComponent(context.params.slug || '');
    const demo = await getPublicDemoBySlugOrCode(context.env, slug);
    if (!demo) {
      return errorResponse('Invitation design not found.', 404);
    }
    return jsonResponse({ demo });
  } catch (err) {
    return errorResponse((err as Error).message, 500);
  }
};
