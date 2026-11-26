/**
 * GET/PATCH/DELETE /.netlify/functions/dev-webhooks
 *
 * Manages a signed-in user's own webhooks (Developers.tsx > Webhooks tab).
 * Creation, testing, reactivation, and delivery are currently disabled;
 * existing configurations can still be inspected, paused, or deleted.
 */
import { createClient } from '@supabase/supabase-js';
import ws from 'ws';

if (!globalThis.WebSocket) globalThis.WebSocket = ws;

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;

let supabaseAdmin;
try {
  supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
} catch (err) {
  console.error('dev-webhooks: Supabase client init failed:', err.message);
}

const ALLOWED_ORIGINS = new Set(['https://presora.app', 'https://www.presora.app']);
const corsHeaders = (origin) => ({
  'Access-Control-Allow-Origin': ALLOWED_ORIGINS.has(origin) ? origin : 'https://presora.app',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json',
  'Vary': 'Origin',
});

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 30;
const requestStore = new Map();
const shouldRateLimit = (key) => {
  const current = Date.now();
  const entry = requestStore.get(key) || { count: 0, windowStart: current };
  if (current - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    entry.windowStart = current;
    entry.count = 0;
  }
  entry.count += 1;
  requestStore.set(key, entry);
  return entry.count > MAX_REQUESTS_PER_WINDOW;
};

export const handler = async (event) => {
  const headers = corsHeaders(event.headers.origin || '');
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers };

  if (!supabaseAdmin) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Server misconfiguration' }) };
  }

  const authHeader = event.headers.authorization || event.headers.Authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '');
  if (!token) return { statusCode: 401, headers, body: JSON.stringify({ error: 'Unauthorized' }) };

  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
  if (authError || !user) return { statusCode: 401, headers, body: JSON.stringify({ error: 'Unauthorized' }) };

  if (shouldRateLimit(user.id)) {
    return { statusCode: 429, headers, body: JSON.stringify({ error: 'Too many requests. Please try again later.' }) };
  }

  try {
    if (event.httpMethod === 'GET') {
      const [{ data: webhooks, error: whError }, { data: deliveries, error: delError }] = await Promise.all([
        supabaseAdmin.from('webhooks').select('id, url, events, active, created_at').eq('user_id', user.id).order('created_at', { ascending: false }),
        supabaseAdmin.from('webhook_deliveries').select('id, webhook_id, event, status_code, ok, error, created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(25),
      ]);
      if (whError) return { statusCode: 500, headers, body: JSON.stringify({ error: whError.message }) };
      if (delError) return { statusCode: 500, headers, body: JSON.stringify({ error: delError.message }) };
      return { statusCode: 200, headers, body: JSON.stringify({ webhooks: webhooks || [], deliveries: deliveries || [] }) };
    }

    if (event.httpMethod === 'POST') {
      return { statusCode: 403, headers, body: JSON.stringify({ error: 'Webhooks are currently unavailable on all plans.' }) };
    }

    if (event.httpMethod === 'PATCH') {
      let payload;
      try { payload = JSON.parse(event.body || '{}'); } catch { return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid JSON' }) }; }
      const id = typeof payload.id === 'string' ? payload.id : '';
      if (!id || typeof payload.active !== 'boolean') {
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'id and active are required' }) };
      }
      if (payload.active) {
        return { statusCode: 403, headers, body: JSON.stringify({ error: 'Webhooks are currently unavailable on all plans.' }) };
      }
      const { error } = await supabaseAdmin.from('webhooks').update({ active: payload.active }).eq('id', id).eq('user_id', user.id);
      if (error) return { statusCode: 500, headers, body: JSON.stringify({ error: error.message }) };
      return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
    }

    if (event.httpMethod === 'DELETE') {
      let payload;
      try { payload = JSON.parse(event.body || '{}'); } catch { return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid JSON' }) }; }
      const id = typeof payload.id === 'string' ? payload.id : '';
      if (!id) return { statusCode: 400, headers, body: JSON.stringify({ error: 'id is required' }) };
      const { error } = await supabaseAdmin.from('webhooks').delete().eq('id', id).eq('user_id', user.id);
      if (error) return { statusCode: 500, headers, body: JSON.stringify({ error: error.message }) };
      return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
    }

    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  } catch (err) {
    console.error('dev-webhooks handler error:', err.message);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Something went wrong. Please try again.' }) };
  }
};
