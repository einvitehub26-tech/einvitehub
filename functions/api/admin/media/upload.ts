import { uploadMediaAsset } from '../../../_lib/data';
import { errorResponse, jsonResponse, parseJsonBody } from '../../../_lib/http';
import { requireAdmin } from '../../../_lib/supabase';
import type { Env, PagesFunction } from '../../../_lib/types';

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const body = await parseJsonBody<{
      filename?: string;
      mimeType?: string;
      dataBase64?: string;
    }>(context.request);
    const asset = await uploadMediaAsset(auth.supabase, body);
    return jsonResponse({ asset }, 201);
  } catch (err) {
    return errorResponse((err as Error).message, 400);
  }
};
