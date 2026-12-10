import { createCategory, listAdminCategories } from '../../../_lib/data';
import { errorResponse, jsonResponse, parseJsonBody } from '../../../_lib/http';
import { requireAdmin } from '../../../_lib/supabase';
import type { CategoryRecord, Env, PagesFunction } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const categories = await listAdminCategories(auth.supabase);
    return jsonResponse({ categories });
  } catch (err) {
    return errorResponse((err as Error).message, 500);
  }
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const body = await parseJsonBody<Partial<CategoryRecord>>(context.request);
    const category = await createCategory(auth.supabase, body);
    return jsonResponse({ category }, 201);
  } catch (err) {
    return errorResponse((err as Error).message, 400);
  }
};
