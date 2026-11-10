import { createClient } from '@supabase/supabase-js';

// supabase-js reaches for a global WebSocket (realtime) that Node doesn't
// provide — without this the client construction throws in the Netlify
// runtime before any of the logic below ever runs.
if (!globalThis.WebSocket) {
  const ws = await import('ws');
  globalThis.WebSocket = ws.WebSocket || ws.default;
}

const ALLOWED_ORIGINS = new Set(['https://presora.app', 'https://www.presora.app']);

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

const jsonResponse = (statusCode, payload, extraHeaders = {}) => ({
  statusCode,
  headers: {
    'Content-Type': 'application/json',
    ...extraHeaders,
  },
  body: JSON.stringify(payload),
});

const corsHeaders = (origin) => ({
  'Access-Control-Allow-Origin': ALLOWED_ORIGINS.has(origin) ? origin : 'https://presora.app',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Vary': 'Origin',
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// In-memory rate limiter: this endpoint is reachable by guests (pre-auth),
// so we rate-limit by IP rather than user id.
const requestStore = new Map();
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 10;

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

const getIp = (event) =>
  event.headers['x-nf-client-connection-ip'] ||
  event.headers['X-NF-Client-Connection-IP'] ||
  event.headers['x-forwarded-for'] ||
  event.headers['X-Forwarded-For'] ||
  'unknown';

export async function handler(event) {
  const origin = event.headers.origin || event.headers.Origin || '';
  const CORS = corsHeaders(origin);

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: CORS, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: CORS, body: 'Method Not Allowed' };
  }

  const ip = getIp(event);
  if (shouldRateLimit(ip)) {
    return {
      statusCode: 429,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Too many requests. Please try again shortly.' }),
    };
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return {
      statusCode: 400,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Invalid JSON' }),
    };
  }

  const { email, brand_name } = body;

  if (!email || typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
    return {
      statusCode: 400,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Valid email is required' }),
    };
  }

  if (!brand_name || typeof brand_name !== 'string' || !brand_name.trim()) {
    return {
      statusCode: 400,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Brand name is required' }),
    };
  }

  if (!supabaseUrl || !supabaseServiceKey) {
    return {
      statusCode: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Server misconfigured' }),
    };
  }

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const { data, error } = await supabaseAdmin
      .from('guest_emails')
      .insert({
        email: email.trim().toLowerCase(),
        brand_name: brand_name.trim(),
        ip,
      })
      .select('id, created_at')
      .single();

    if (error) {
      console.error('capture-guest-email: supabase insert error:', error);
      return {
        statusCode: 500,
        headers: { ...CORS, 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Could not save email. Please try again.' }),
      };
    }

    return {
      statusCode: 200,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, id: data.id, created_at: data.created_at }),
    };
  } catch (err) {
    console.error('capture-guest-email: handler error:', err?.message || err);
    return {
      statusCode: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Could not save email. Please try again.' }),
    };
  }
}
