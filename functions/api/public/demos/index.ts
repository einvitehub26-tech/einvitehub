import { listPublicDemos } from '../../../_lib/data';
import { errorResponse, jsonResponse } from '../../../_lib/http';
import type { Env, PagesFunction } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  try {
    const url = new URL(context.request.url);
    const demos = await listPublicDemos(context.env, {
      categorySlug: url.searchParams.get('category') || undefined,
      featuredOnly: url.searchParams.get('featured') === 'true',
      search: url.searchParams.get('search') || undefined,
      sort: url.searchParams.get('sort') || undefined,
    });
    return jsonResponse({ demos });
  } catch (err) {
    return errorResponse((err as Error).message, 500);
  }
};
