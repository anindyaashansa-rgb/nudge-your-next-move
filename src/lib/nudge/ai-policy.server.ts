import { createClient } from '@supabase/supabase-js';
import { liveAiAllowed } from './ai-policy';
export async function authorizeLiveAi(request: Request): Promise<boolean> {
  if (!liveAiAllowed(process.env['NUDGE_LIVE_AI_ENABLED'], 'gate')) return false;
  const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!url || !key || !token || token.split('.').length !== 3) return false;
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => { const headers = new Headers(init?.headers); if (headers.get('authorization') === `Bearer ${key}`) headers.delete('authorization'); headers.set('apikey', key); return fetch(input, { ...init, headers }); } } });
  const { data, error } = await client.auth.getClaims(token);
  return !error && liveAiAllowed(process.env['NUDGE_LIVE_AI_ENABLED'], data?.claims?.sub ?? null);
}
