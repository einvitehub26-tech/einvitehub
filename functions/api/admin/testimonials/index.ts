import { createTestimonial, listAdminTestimonials } from '../../../_lib/data';
import { errorResponse, jsonResponse, parseJsonBody } from '../../../_lib/http';
import { requireAdmin } from '../../../_lib/supabase';
import type { Env, PagesFunction, TestimonialRecord } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const testimonials = await listAdminTestimonials(auth.supabase);
    return jsonResponse({ testimonials });
  } catch (err) {
    return errorResponse((err as Error).message, 500);
  }
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const body = await parseJsonBody<Partial<TestimonialRecord>>(context.request);
    const testimonial = await createTestimonial(auth.supabase, body);
    return jsonResponse({ testimonial }, 201);
  } catch (err) {
    return errorResponse((err as Error).message, 400);
  }
};
