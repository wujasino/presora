import { createClient } from '@supabase/supabase-js';
import ws from 'ws';
import { resetCodeEmail } from './_lib/emails.js';

// Node < 22 has no native WebSocket — supabase-js inits Realtime eagerly.
if (!globalThis.WebSocket) {
  globalThis.WebSocket = ws;
}

const supabase = createClient(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const ALLOWED_ORIGINS = ['https://presora.app', 'https://www.presora.app'];

// IP-based throttle, on top of the per-email cap below — without it, an
// attacker can cycle through arbitrary target email addresses (no account
// required) and spam real inboxes / burn Resend send quota, since the
// per-email limit alone doesn't cap requests across different emails.
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_IP = 10;
const requestStore = new Map();
const getIp = (event) => event.headers['x-nf-client-connection-ip'] || 'unknown';
const shouldRateLimit = (key) => {
  const current = Date.now();
  const entry = requestStore.get(key) || { count: 0, windowStart: current };
  if (current - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    entry.windowStart = current;
    entry.count = 0;
  }
  entry.count += 1;
  requestStore.set(key, entry);
  return entry.count > MAX_REQUESTS_PER_IP;
};

function corsHeaders(event) {
  const origin = event.headers?.origin || event.headers?.Origin || '';
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : 'https://presora.app';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };
}

function json(statusCode, body, event) {
  return { statusCode, headers: corsHeaders(event), body: JSON.stringify(body) };
}

// Same server-side reCAPTCHA v3 check as contact.js — fails open when the
// secret isn't configured, so this is additive on top of the IP throttle
// above, not a hard dependency on it being set up.
const RECAPTCHA_MIN_SCORE = 0.5;
async function verifyRecaptcha(token) {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: token }),
    });
    const data = await res.json();
    return data.success === true && (data.score === undefined || data.score >= RECAPTCHA_MIN_SCORE);
  } catch (err) {
    console.error('reCAPTCHA verify error:', err.message);
    return true;
  }
}

// Cryptographically random 6-digit code
function generateOtp() {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(arr[0] % 1_000_000).padStart(6, '0');
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: corsHeaders(event) };
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' }, event);

  // A reCAPTCHA v3 token alone is over 2,000 characters.
  if ((event.body?.length ?? 0) > 8 * 1024) return json(400, { error: 'Payload too large' }, event);

  if (shouldRateLimit(getIp(event))) {
    return json(429, { error: 'Zbyt wiele prób. Spróbuj za 10 minut.' }, event);
  }

  let email, recaptchaToken;
  try {
    ({ email, recaptchaToken } = JSON.parse(event.body ?? '{}'));
  } catch {
    return json(400, { error: 'Invalid JSON' }, event);
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return json(400, { error: 'Invalid email' }, event);
  }

  if (!(await verifyRecaptcha(recaptchaToken))) {
    return json(400, { error: 'reCAPTCHA verification failed.' }, event);
  }

  const normalizedEmail = email.trim().toLowerCase();

  // Rate limit: max 3 OTPs per email per 10 minutes
  const { count } = await supabase
    .from('password_reset_otps')
    .select('*', { count: 'exact', head: true })
    .eq('email', normalizedEmail)
    .gte('created_at', new Date(Date.now() - 10 * 60 * 1000).toISOString());

  if (count >= 3) {
    return json(429, { error: 'Zbyt wiele prób. Spróbuj za 10 minut.' }, event);
  }

  // Generate and store OTP
  const otp = generateOtp();
  const codeHash = await sha256(otp);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  const { error: dbError } = await supabase
    .from('password_reset_otps')
    .insert({ email: normalizedEmail, code_hash: codeHash, expires_at: expiresAt });

  if (dbError) {
    console.error('DB insert error:', dbError.message);
    return json(500, { error: 'Błąd serwera. Spróbuj ponownie.' }, event);
  }

  // Send via Resend
  const resendRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || 'noreply@presora.app',
      to: normalizedEmail,
      subject: `${otp} — kod resetowania hasła Presora`,
      html: resetCodeEmail(otp),
    }),
  });

  if (!resendRes.ok) {
    const err = await resendRes.text();
    console.error('Resend error:', err);
    return json(500, { error: 'Nie udało się wysłać e-maila. Spróbuj ponownie.' }, event);
  }

  return json(200, { ok: true }, event);
};
