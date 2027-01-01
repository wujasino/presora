/**
 * POST /.netlify/functions/withdrawal
 * Headers: Authorization: Bearer <supabase access token>
 * Body: { service: string, contractDate: 'YYYY-MM-DD' }
 *
 * Consumer declaration of withdrawal from the contract (Settings → Billing).
 * Separate from contact.js because a legal declaration must not depend on
 * reCAPTCHA: the signed-in session is the abuse check here instead.
 *
 * Saves the declaration, notifies the company and emails the consumer a copy.
 * `confirmationSent` tells the page whether that copy was really accepted for
 * delivery, so it never promises an email that was not sent.
 */
import { createClient } from '@supabase/supabase-js';
import ws from 'ws';

if (!globalThis.WebSocket) globalThis.WebSocket = ws;

const COMPANY_EMAIL = 'contact.presora@gmail.com';
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;
const requestStore = new Map();

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(body),
});

const shouldRateLimit = (userId) => {
  const now = Date.now();
  const entry = requestStore.get(userId);
  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    requestStore.set(userId, { count: 1, windowStart: now });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_REQUESTS_PER_WINDOW;
};

const isCalendarDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

const sendEmail = async (message) => {
  if (!process.env.RESEND_API_KEY) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: process.env.RESEND_FROM || 'Presora <noreply@presora.app>', ...message }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error('Withdrawal email rejected: HTTP', res.status);
    return res.ok;
  } catch (err) {
    console.error('Withdrawal email failed:', err.message);
    return false;
  }
};

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  if (event.body && event.body.length > 4 * 1024) return json(413, { error: 'Payload too large' });

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
  if (!supabaseUrl || !serviceKey) return json(500, { error: 'Server misconfiguration' });

  const authHeader = event.headers?.authorization || event.headers?.Authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) return json(401, { error: 'Please sign in again.' });

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: { user } = {}, error: authError } = await supabase.auth.getUser(token);
  if (authError || !user?.email) return json(401, { error: 'Please sign in again.' });

  let service, contractDate;
  try {
    ({ service, contractDate } = JSON.parse(event.body || '{}'));
  } catch {
    return json(400, { error: 'Invalid JSON' });
  }
  service = typeof service === 'string' ? service.trim().slice(0, 200) : '';
  if (!service) return json(400, { error: 'Enter the name of the service.' });
  if (!isCalendarDate(contractDate)) return json(400, { error: 'Enter a valid contract date.' });

  if (shouldRateLimit(user.id)) return json(429, { error: 'Too many requests. Please try again later.' });

  const submittedAt = new Date();
  const submittedLabel = submittedAt.toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw', dateStyle: 'long', timeStyle: 'short' });
  const declaration = [
    'OŚWIADCZENIE O ODSTĄPIENIU OD UMOWY',
    '',
    'Adresat: Patryk Rybacki (Presora)',
    `E-mail: ${COMPANY_EMAIL}`,
    '',
    'Niniejszym informuję o moim odstąpieniu od umowy o świadczenie następującej usługi:',
    service,
    '',
    `Data zawarcia umowy: ${contractDate}`,
    `E-mail konsumenta: ${user.email}`,
    `Data i godzina złożenia oświadczenia: ${submittedLabel} (czas polski)`,
  ].join('\n');

  const { error: dbError } = await supabase.from('contact_messages').insert({
    name: user.email.slice(0, 120),
    email: user.email,
    subject: 'Odstąpienie od umowy',
    message: declaration,
    created_at: submittedAt.toISOString(),
  });
  if (dbError) {
    console.error('Withdrawal DB error:', dbError.message);
    return json(500, { error: 'Could not save your declaration. Please try again.' });
  }

  const [confirmationSent] = await Promise.all([
    sendEmail({
      to: [user.email],
      reply_to: COMPANY_EMAIL,
      subject: 'Potwierdzenie otrzymania oświadczenia o odstąpieniu od umowy',
      text: `Potwierdzamy otrzymanie Twojego oświadczenia o odstąpieniu od umowy. Zachowaj tę wiadomość.\n\n${declaration}\n\nW razie pytań odpowiedz na tę wiadomość.\n\n---\nWe have received your declaration of withdrawal from the contract. A copy is above; please keep this email.`,
    }),
    sendEmail({
      to: [COMPANY_EMAIL],
      reply_to: user.email,
      subject: '[Odstąpienie od umowy] Nowe oświadczenie',
      text: declaration,
    }),
  ]);

  return json(200, { success: true, confirmationSent });
};
