export interface ApiRequest {
  method?: string;
}

export interface ApiResponse {
  status(code: number): ApiResponse;
  json(body: unknown): void;
  setHeader(name: string, value: string): void;
}

interface SupabaseError {
  message?: string;
  details?: string;
  hint?: string;
}

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !key) {
    throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the Vercel project environment variables.');
  }

  return { url, key };
}

export async function getSupabaseRows<T>(
  table: string,
  columns: string,
  filters: Record<string, string> = {}
): Promise<T[]> {
  const { url, key } = getSupabaseConfig();
  const rows: T[] = [];
  const pageSize = 1000;

  for (let offset = 0; ; offset += pageSize) {
    const query = new URLSearchParams({ select: columns, order: 'id.asc', ...filters });
    const response = await fetch(`${url}/rest/v1/${table}?${query.toString()}`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Range: `${offset}-${offset + pageSize - 1}`,
        'Range-Unit': 'items',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      let detail = `HTTP ${response.status}`;
      try {
        const error = await response.json() as SupabaseError;
        detail = error.message || error.details || detail;
      } catch {
        detail = `HTTP ${response.status}`;
      }
      throw new Error(`Supabase request for "${table}" failed: ${detail}`);
    }

    const page = await response.json() as T[];
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

export async function insertSupabaseRow<T>(table: string, values: Record<string, unknown>): Promise<T> {
  const { url, key } = getSupabaseConfig();
  const response = await fetch(`${url}/rest/v1/${table}`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(values),
    cache: 'no-store',
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const error = await response.json() as SupabaseError;
      detail = error.message || error.details || detail;
    } catch {
      detail = `HTTP ${response.status}`;
    }
    throw new Error(`Supabase insert into "${table}" failed: ${detail}`);
  }

  const rows = await response.json() as T[];
  if (!rows[0]) throw new Error(`Supabase insert into "${table}" returned no row`);
  return rows[0];
}

export function handleApiError(res: ApiResponse, error: unknown): void {
  const message = error instanceof Error ? error.message : 'Unexpected API error';
  console.error(message);
  res.status(500).json({ error: message });
}
