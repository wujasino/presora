import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { contactNotificationEmail, newsletterWelcomeEmail, resetCodeEmail } from '../../netlify/functions/_lib/emails.js';
import { renderEmail } from '../../netlify/functions/_lib/emailLayout.js';
import { templates } from '../../scripts/build-email-templates.mjs';

const message = {
  name: 'Anna <b>Kowalska</b>',
  email: 'anna+test@example.com',
  subject: 'Plan\r\nAgency',
  message: 'Company/Agency: Studio & Co\n\nDzień dobry,\n<script>alert(1)</script>',
  created_at: '2027-01-01T15:21:16.000Z',
};

describe('Supabase email templates', () => {
  it.each(templates.map((template) => [template.file, template] as const))('%s matches its generated source', (file, template) => {
    const saved = readFileSync(path.resolve('src/email-templates', file), 'utf8').replace(/\r\n/g, '\n');
    expect(saved, 'Run: node scripts/build-email-templates.mjs').toBe(renderEmail(template));
  });

  it.each([
    // The sign-up page asks for the 6-digit code, so the email has to show it.
    ['confirm-signup.html', ['{{ .Token }}', '{{ .ConfirmationURL }}']],
    ['magic-link-otp.html', ['{{ .Token }}', '{{ .ConfirmationURL }}']],
    ['reset-password.html', ['{{ .ConfirmationURL }}']],
    ['change-email.html', ['{{ .NewEmail }}', '{{ .ConfirmationURL }}']],
    ['email-address-changed.html', ['{{ .OldEmail }}', '{{ .Email }}']],
  ])('%s contains the variables it needs', (file, variables) => {
    const body = templates.find((template) => template.file === file)?.body;
    for (const variable of variables) expect(body).toContain(variable);
  });
});

describe('contact notification', () => {
  it('shows who wrote, why and when, and escapes what they typed', () => {
    const { html, text, subject } = contactNotificationEmail(message);
    expect(html).not.toMatch(/<script|<b>/);
    for (const part of ['Anna &lt;b&gt;Kowalska&lt;/b&gt;', 'Studio &amp; Co', '1 stycznia 2027', '16:21', 'mailto:anna%2Btest@example.com']) {
      expect(html).toContain(part);
    }
    expect(html).not.toContain('Company/Agency');
    expect(subject).toBe('Kontakt: Plan Agency (Anna <b>Kowalska</b>)');
    expect(text).toContain('Firma: Studio & Co');
  });

  it('leaves the company row out when there is none', () => {
    const { html, text } = contactNotificationEmail({ ...message, message: 'Zwykła wiadomość' });
    expect(html).not.toContain('Firma');
    expect(text).not.toContain('Firma');
  });
});

it('puts the code and the unsubscribe link in our own emails', () => {
  expect(resetCodeEmail('012345')).toContain('012345');
  expect(newsletterWelcomeEmail('https://example.com/u?a=1')).toContain('href="https://example.com/u?a=1"');
});

describe('contact function email', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('replies go to the sender, and a rejected email is logged', async () => {
    vi.resetModules();
    vi.stubEnv('SUPABASE_URL', 'https://test.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_KEY', 'test-key');
    vi.stubEnv('RESEND_API_KEY', 'test-resend-key');
    vi.stubEnv('RECAPTCHA_SECRET_KEY', '');
    vi.stubEnv('GOOGLE_SHEETS_ID', '');
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    let sent: Record<string, unknown> = {};
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input) !== 'https://api.resend.com/emails') return new Response(null, { status: 201 });
      sent = JSON.parse(String(init?.body));
      return new Response('invalid key', { status: 401 });
    }));

    const { handler } = await import('../../netlify/functions/contact.js');
    const res = await handler({
      httpMethod: 'POST', headers: {},
      body: JSON.stringify({ name: 'Anna', email: 'anna@example.com', subject: 'Plan', message: 'Dłuższa wiadomość' }),
    });
    expect(res.statusCode).toBe(200);
    expect(sent).toMatchObject({ to: ['contact.presora@gmail.com'], reply_to: 'anna@example.com', subject: 'Kontakt: Plan (Anna)' });
    expect(log).toHaveBeenCalledWith('Contact email rejected: HTTP', 401, 'invalid key');
  });
});
