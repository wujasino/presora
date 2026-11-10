/**
 * POST /.netlify/functions/capture-guest-user
 * Body: { email: string, brand_name: string }
 *
 * Mirrors the newsletter.js endpoint pattern (rate limiting, CORS, validation,
 * upsert, optional Google Sheets mirror, optional Resend welcome email) but
 * writes to the public.guest_users table instead of newsletter_subscribers.
 * Only service_role can access the table (RLS + revoked privileges for
 * anon/authenticated).
 */
import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import ws from 'ws';
import { appendRow } from './_lib/googleSheets.js';

// Node < 22 has no native WebSocket — supabase-js inits Realtime eagerly.
if (!globalThis.WebSocket) {
  globalThis.WebSocket = ws;
}

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

const ALLOWED_ORIGINS = new Set(['https://presora.app', 'https://www.presora.app']);

// Dedicated signing secret for unsubscribe links — falls back to the service
// role key until GUEST_USER_UNSUBSCRIBE_SECRET is set in Netlify.
const UNSUBSCRIBE_SECRET = process.env.GUEST_USER_UNSUBSCRIBE_SECRET || SUPABASE_SERVICE_KEY;
const signUnsubscribe = (email) =>
  crypto.createHmac('sha256', UNSUBSCRIBE_SECRET).update(email).digest('hex');

const corsHeaders = (origin) => ({
  'Access-Control-Allow-Origin': ALLOWED_ORIGINS.has(origin) ? origin : 'https://presora.app',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json',
  'Vary': 'Origin',
});

// Stricter email regex: requires TLD of at least 2 chars
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,253}\.[a-zA-Z]{2,}$/;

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

// Inlined branded email — keeps the function self-contained.
const buildWelcomeEmail = (unsubscribeUrl) => `<!DOCTYPE html>
<html lang="pl"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background-color:#0B0F19;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0B0F19;"><tr><td align="center" style="padding:48px 16px;">
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;background-color:#111827;border-radius:16px;border:1px solid #334155;overflow:hidden;">
      <tr><td style="padding:32px 40px 24px;border-bottom:1px solid #334155;text-align:center;">
        <img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAYAAABccqhmAAA3IElEQVR42u19abgkaVXm+36xZOSt6r1ocETw0RZBAX3EEReURm0WAUUHEUEQWQRHNgEfWYRuulFQFgUEB1BxRLZiGWhlX6psxQ1xUBgXVEYGkQaqt7p1b8byfd+ZHxGRNzIyIjLy1nar6rzPc6vuzSUyMzLOe95zvvOdAygUCoVCoVAoFAqFQqFQKBQKhUKhUCgUCoVCoVAoFAqFQqFQKBQKhUKhUCgUCoVCoVAoFAqFQqFQKBQKhUKhUCgUCoVCoVAoFAqFQqFQKBQKxd6HiBgRoZ4JheIcJwI9CwrFOYbNLLvzTTfddCEAHDp0KFQ1oFCcGx6fAJBmxW9lhf3TY1n2LY37lAgUex4qWY8PBACByeIwuEdI855Z4V4iIgdIWpIiIoGeJoUSwFkNL2lunQjOjwLz9Cy3f5Fl9rGf/rTEJJ2IBJofUCgBnOXnkkRhC3szgNt5yGsvu4P741lRXE7SkfSqBhRKAGfjSTQGxhiKIBQgEKAAMAvD4Ap4fDDNi99NRe5QqQEqESiUAM6mAMCjTvZ5AEF1XqUo7BaAgjSPRu4+nOf2vwOowwKtHVAoAZw18t/MT6VUP6YiA3jvtwRyaxMGr0pz+4HZrLiCpCcpumyoOJ0I9RScEBAizb9rAqj/NwRsUdjCGHNPJ+67ssK9Xpx5WZLwMwAgIgFJp6dSoQrgTAwCaiJYPq8EIFLeFnrvt0kWJjCPZ+A+lOb2aSIyrcOCK6/U1QKFKoAzjkdJ1sbelPNBQxHU9wUAfJEXWyRvE0XhS9Pc/vBsVlxD8iOVGggBOJKi51ahCuBMiAEIcMf4m0TQ/H2eHyBpABRFYW8B8L2gXJsW7rdnIl/fKCLS70ehBHAGhACGBGTZ8KXxu+n43wCICGyC9ASegNweSvO8Dgt8tVqgy4YKJYA96/3LJF9b6qPh9fsQADBShWLe+1sA3AowL81y9/6ttPiRarWgribU1QKFEsAZcB7bhio9ROCbRAAgAlCIyDEYfp8h3jTLi7dkmdylqibUvQUKJYA9fB6bEr/LW0uLDNgIFepjRAAC8f4YAIRB+BNCdzgr3NXHjslXaTWhQgngjIoOlv5u/3TdNycTa+0xEdkA8NxJ4j6yndmfJikaFiiUAPaepXOABDjwVNOhJIKGIoD3fss6uUMYBr8/y+x7t/L8OxthgVYTKpQATqP1B+P4Ya3vpV1MFALInbXHgsDczwjfmxXuRcdEbqPLhgolgNMJgaxFF/0G31VI1KwhMABC59w2gGkQmF8yhf3z7cw+UkTiesuxEoFCCeDUwq+RAxhPK93flanUgC8Ku0XB7Uj8z1levHtWFPdq9h7QsEChB" width="120" style="display:block;margin:0 auto;" />
      </td></tr>
      <tr><td style="padding:32px 40px;text-align:center;color:#F9FAFB;">
        <h1 style="margin:0 0 12px;font-size:22px;">Dziękujemy za dołączenie do Presora</h1>
        <p style="margin:0 0 24px;font-size:15px;color:#CBD5E1;">Twoje konto gościa zostało zapisane. Wkrótce otrzymasz pełny raport na podany adres e-mail.</p>
        <p style="margin:0;font-size:13px;color:#94A3B8;">
          Nie chcesz otrzymywać wiadomości? <a href="{{{UNSUBSCRIBE_URL}}}" style="color:#60A5FA;text-decoration:underline;">Wypisz się w jednym kliknięciu</a>.
        </p>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;

export const handler = async (event) => {
  const origin = event.headers.origin || '';
  const headers = corsHeaders(origin);

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  if (event.body && event.body.length > 4 * 1024) {
    return { statusCode: 413, headers, body: JSON.stringify({ error: 'Payload too large' }) };
  }

  if (shouldRateLimit(getIp(event))) {
    return { statusCode: 429, headers, body: JSON.stringify({ error: 'Too many requests. Please try again later.' }) };
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid JSON' }) };
  }

  const { email, brand_name } = body;

  if (!email || typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid email' }) };
  }

  if (!brand_name || typeof brand_name !== 'string' || !brand_name.trim()) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Brand name is required' }) };
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedBrand = brand_name.trim();

  const ip = getIp(event);

  const { error: dbError } = await supabase
    .from('guest_users')
    .upsert(
      { email: normalizedEmail, brand_name: normalizedBrand, ip },
      { onConflict: 'email' }
    );

  if (dbError) {
    console.error('Guest user DB error:', dbError);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Database error' }) };
  }

  // Optional: mirror to a Google Sheet (best-effort, never blocks the user).
  try {
    await appendRow('Guest Users', [new Date().toISOString(), normalizedEmail, normalizedBrand, ip]);
  } catch (err) {
    console.error('Guest user Google Sheets log failed:', err.message);
  }

  // Welcome email — best-effort, signup already succeeded either way.
  if (process.env.RESEND_API_KEY) {
    try {
      const unsubscribeUrl = `${process.env.URL || 'https://www.presora.app'}/.netlify/functions/unsubscribe-newsletter?email=${encodeURIComponent(normalizedEmail)}&sig=${signUnsubscribe(normalizedEmail)}`;
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || 'Presora <noreply@presora.app>',
          to: normalizedEmail,
          subject: 'Twoje konto gościa w Presora',
          html: buildWelcomeEmail(unsubscribeUrl),
        }),
      });
      if (!resendRes.ok) {
        console.error('Resend welcome email error:', await resendRes.text());
      }
    } catch (err) {
      console.error('Resend welcome email failed:', err.message);
    }
  }

  return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };
};