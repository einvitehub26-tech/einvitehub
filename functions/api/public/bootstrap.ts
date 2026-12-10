import {
  getPublicSettings,
  listPublicCategories,
  listPublicDemos,
  listPublicFaqs,
  listPublicTestimonials,
} from '../../_lib/data';
import { errorResponse, jsonResponse } from '../../_lib/http';
import type { Env, PagesFunction } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  try {
    const [settings, categories, featuredDemos, testimonials, faqs] = await Promise.all([
      getPublicSettings(context.env),
      listPublicCategories(context.env),
      listPublicDemos(context.env, { featuredOnly: true }),
      listPublicTestimonials(context.env),
      listPublicFaqs(context.env),
    ]);
    return jsonResponse({ settings, categories, featuredDemos, testimonials, faqs });
  } catch (err) {
    return errorResponse((err as Error).message, 500);
  }
};
