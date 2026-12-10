import { createCustomerInvitation, listAdminInvitations } from '../../../_lib/data';
import { errorResponse, jsonResponse, parseJsonBody } from '../../../_lib/http';
import { requireAdmin } from '../../../_lib/supabase';
import type { CustomerInvitationRecord, Env, PagesFunction } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const invitations = await listAdminInvitations(auth.supabase);
    return jsonResponse({ invitations });
  } catch (err) {
    return errorResponse((err as Error).message, 500);
  }
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  try {
    const body = await parseJsonBody<Partial<CustomerInvitationRecord>>(context.request);
    const invitation = await createCustomerInvitation(auth.supabase, body);
    return jsonResponse({ invitation }, 201);
  } catch (err) {
    return errorResponse((err as Error).message, 400);
  }
};
