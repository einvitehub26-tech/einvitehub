import { uploadMediaAsset } from '../../../_lib/data';
import { errorResponse, jsonResponse, parseJsonBody } from '../../../_lib/http';
import { requireAdmin } from '../../../_lib/supabase';
import type { Env, PagesFunction } from '../../../_lib/types';

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const contentType = (context.request.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('application/json') || !contentType) {
      const body = await parseJsonBody<{
        filename?: string;
        mimeType?: string;
        dataBase64?: string;
      }>(context.request);
      const asset = await uploadMediaAsset(auth.supabase, body);
      return jsonResponse({ asset }, 201);
    }

    const rawHeaderName = context.request.headers.get('x-file-name') || 'audio.mp3';
    let filename = 'audio.mp3';
    try {
      filename = decodeURIComponent(rawHeaderName);
    } catch {
      filename = rawHeaderName;
    }
    const rawBytes = new Uint8Array(await context.request.arrayBuffer());
    const mimeType = contentType.split(';')[0].trim();
    const asset = await uploadMediaAsset(auth.supabase, {
      filename,
      mimeType,
      rawBytes,
    });
    return jsonResponse({ asset }, 201);
  } catch (err) {
    return errorResponse((err as Error).message, 400);
  }
};
