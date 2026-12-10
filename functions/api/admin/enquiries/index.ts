import { createEnquiry, listEnquiries } from '../../../_lib/data';
import { errorResponse, jsonResponse, parseJsonBody } from '../../../_lib/http';
import { requireAdmin } from '../../../_lib/supabase';
import type { EnquiryOrderRecord, Env, PagesFunction } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const enquiries = await listEnquiries(auth.supabase);
    return jsonResponse({ enquiries });
  } catch (err) {
    return errorResponse((err as Error).message, 500);
  }
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const body = await parseJsonBody<Partial<EnquiryOrderRecord>>(context.request);
    const enquiry = await createEnquiry(auth.supabase, body);
    return jsonResponse({ enquiry }, 201);
  } catch (err) {
    return errorResponse((err as Error).message, 400);
  }
};
