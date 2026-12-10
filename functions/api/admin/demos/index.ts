import { createDemo, listAdminDemos } from '../../../_lib/data';
import { errorResponse, jsonResponse, parseJsonBody } from '../../../_lib/http';
import { requireAdmin } from '../../../_lib/supabase';
import type { DemoTemplateRecord, Env, PagesFunction } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const demos = await listAdminDemos(auth.supabase);
    return jsonResponse({ demos });
  } catch (err) {
    return errorResponse((err as Error).message, 500);
  }
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const body = await parseJsonBody<Partial<DemoTemplateRecord>>(context.request);
    const demo = await createDemo(auth.supabase, body);
    return jsonResponse({ demo }, 201);
  } catch (err) {
    return errorResponse((err as Error).message, 400);
  }
};
