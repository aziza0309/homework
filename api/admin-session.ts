import {
  authenticateAdmin,
  clearAdminSessionCookie,
  createAdminSessionCookie,
  hasAdminSession,
} from '../serverless/admin-auth.ts';
import { handleApiError, type ApiRequest, type ApiResponse } from '../serverless/supabase.ts';

interface SessionRequest extends ApiRequest {
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

export default function handler(req: SessionRequest, res: ApiResponse) {
  try {
    if (req.method === 'GET') {
      return res.status(200).json({ authenticated: hasAdminSession(req) });
    }

    if (req.method === 'DELETE') {
      res.setHeader('Set-Cookie', clearAdminSessionCookie());
      return res.status(200).json({ authenticated: false });
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    const body = req.body && typeof req.body === 'object' ? req.body as Record<string, unknown> : {};
    if (!authenticateAdmin(body.password)) {
      return res.status(401).json({ error: 'Неверный пароль' });
    }

    res.setHeader('Set-Cookie', createAdminSessionCookie());
    return res.status(200).json({ authenticated: true });
  } catch (error) {
    return handleApiError(res, error);
  }
}
