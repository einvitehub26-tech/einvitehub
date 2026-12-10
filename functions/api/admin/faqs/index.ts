import { createFaq, listAdminFaqs } from '../../../_lib/data';
import { errorResponse, jsonResponse, parseJsonBody } from '../../../_lib/http';
import { requireAdmin } from '../../../_lib/supabase';
import type { Env, FAQRecord, PagesFunction } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const faqs = await listAdminFaqs(auth.supabase);
    return jsonResponse({ faqs });
  } catch (err) {
    return errorResponse((err as Error).message, 500);
  }
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const body = await parseJsonBody<Partial<FAQRecord>>(context.request);
    const faq = await createFaq(auth.supabase, body);
    return jsonResponse({ faq }, 201);
  } catch (err) {
    return errorResponse((err as Error).message, 400);
  }
};
