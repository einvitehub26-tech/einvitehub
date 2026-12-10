import { deleteDemo, updateDemo } from '../../../_lib/data';
import { errorResponse, jsonResponse, parseJsonBody } from '../../../_lib/http';
import { requireAdmin } from '../../../_lib/supabase';
import type { DemoTemplateRecord, Env, PagesFunction } from '../../../_lib/types';

export const onRequestPut: PagesFunction<Env, 'id'> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const id = decodeURIComponent(context.params.id || '');
    const body = await parseJsonBody<Partial<DemoTemplateRecord>>(context.request);
    const demo = await updateDemo(auth.supabase, id, body);
    return jsonResponse({ demo });
  } catch (err) {
    return errorResponse((err as Error).message, 400);
  }
};

export const onRequestDelete: PagesFunction<Env, 'id'> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const id = decodeURIComponent(context.params.id || '');
    await deleteDemo(auth.supabase, id);
    return jsonResponse({ ok: true });
  } catch (err) {
    return errorResponse((err as Error).message, 400);
  }
};
