import { getSupabaseRows, handleApiError, insertSupabaseRow, type ApiRequest, type ApiResponse } from '../serverless/supabase.ts';
import { requireAdminSession } from '../serverless/admin-auth.ts';

interface LeadRequest extends ApiRequest {
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface LeadRow {
  id: number;
  parent_name: string;
  phone: string;
  child_name: string;
  child_age: string;
  preferred_group: string;
  message: string;
  status: string;
  created_at: string;
}

export default async function handler(req: LeadRequest, res: ApiResponse) {
  try {
    if (req.method === 'GET') {
      if (!requireAdminSession(req, res)) return;
      const leads = await getSupabaseRows<LeadRow>(
        'enrollment_leads',
        'id,parent_name,phone,child_name,child_age,preferred_group,message,status,created_at'
      );
      return res.status(200).json(leads.reverse().map((lead) => ({
        id: lead.id,
        parentName: lead.parent_name,
        phone: lead.phone,
        childName: lead.child_name,
        childAge: lead.child_age,
        preferredGroup: lead.preferred_group,
        message: lead.message,
        status: lead.status,
        createdAt: lead.created_at,
      })));
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    const body = req.body && typeof req.body === 'object' ? req.body as Record<string, unknown> : {};
    const parentName = typeof body.parentName === 'string' ? body.parentName.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const childName = typeof body.childName === 'string' ? body.childName.trim() : '';
    const childAge = typeof body.childAge === 'string' || typeof body.childAge === 'number' ? String(body.childAge).trim() : '';

    if (!parentName || !phone || !childName || !childAge ||
      parentName.length > 120 || phone.length > 40 || childName.length > 120 || childAge.length > 40) {
      return res.status(400).json({ error: 'Заполните имя родителя, телефон, имя и возраст ребёнка' });
    }

    const lead = await insertSupabaseRow<LeadRow>('enrollment_leads', {
      parent_name: parentName,
      phone,
      child_name: childName,
      child_age: childAge,
      preferred_group: typeof body.preferredGroup === 'string' ? body.preferredGroup.trim().slice(0, 120) : '',
      message: typeof body.message === 'string' ? body.message.trim().slice(0, 2000) : '',
      status: 'new',
    });

    return res.status(201).json({ id: lead.id, status: lead.status, createdAt: lead.created_at });
  } catch (error) {
    return handleApiError(res, error);
  }
}
