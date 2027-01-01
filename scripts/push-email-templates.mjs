/**
 * Uploads the Auth email templates to Supabase and turns on the four security
 * notifications. Saves the current ones to a file first.
 *
 *   node scripts/push-email-templates.mjs
 *
 * Asks for an access token (https://supabase.com/dashboard/account/tokens).
 * The token is not shown or stored.
 */
import { writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { templates } from './build-email-templates.mjs';

const PROJECT = 'wxwdymchrmhxeiccznzg';
const API = process.env.SUPABASE_API_URL || 'https://api.supabase.com';
const KEYS = {
  'confirm-signup.html': 'confirmation',
  'magic-link-otp.html': 'magic_link',
  'reset-password.html': 'recovery',
  'change-email.html': 'email_change',
  'password-changed.html': 'password_changed_notification',
  'email-address-changed.html': 'email_changed_notification',
  'mfa-added.html': 'mfa_factor_enrolled_notification',
  'mfa-removed.html': 'mfa_factor_unenrolled_notification',
};

const askToken = () => new Promise((resolve, reject) => {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) return reject(new Error('Uruchom skrypt w zwykłym oknie terminala.'));
  stdout.write('Wklej token Supabase i naciśnij Enter (nie będzie widoczny): ');
  let value = '';
  stdin.setRawMode(true).setEncoding('utf8').resume();
  stdin.on('data', function onData(chunk) {
    for (const char of chunk) {
      if (char === '\u0003') { stdin.setRawMode(false); process.exit(130); }
      if (char === '\r' || char === '\n') {
        stdin.setRawMode(false).pause().off('data', onData);
        stdout.write('\n');
        return resolve(value);
      }
      value = char === '\b' || char === '\u007f' ? value.slice(0, -1) : value + char;
    }
  });
});

try {
  // Some terminals wrap pasted text in escape codes.
  const token = (process.env.SUPABASE_ACCESS_TOKEN || await askToken()).replace(/\u001b\[20[01]~/g, '').trim();
  const call = async (method, body) => {
    const res = await fetch(`${API}/v1/projects/${PROJECT}/config/auth`, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Supabase odrzucił żądanie ${method}: HTTP ${res.status} ${await res.text()}`);
    return res.json();
  };

  const changes = {};
  for (const template of templates) {
    const key = KEYS[template.file];
    if (!key) throw new Error(`Brak przypisania dla ${template.file}`);
    changes[`mailer_subjects_${key}`] = template.subject;
    changes[`mailer_templates_${key}_content`] = template.html;
    if (key.endsWith('_notification')) changes[`mailer_notifications_${key.replace(/_notification$/, '')}_enabled`] = true;
  }

  const before = await call('GET');
  const unknown = Object.keys(changes).filter((key) => !(key in before));
  if (unknown.length) throw new Error(`Supabase nie zna pól: ${unknown.join(', ')}. Nic nie zmieniono.`);

  // Only the fields we change: the full response also holds secrets.
  const backup = path.join(os.homedir(), `supabase-maile-kopia-${Date.now()}.json`);
  await writeFile(backup, JSON.stringify(Object.fromEntries(Object.keys(changes).map((key) => [key, before[key]])), null, 2));
  console.log(`Kopia poprzednich szablonów: ${backup}`);

  await call('PATCH', changes);
  const after = await call('GET');
  const wrong = Object.keys(changes).filter((key) => after[key] !== changes[key]);
  if (wrong.length) throw new Error(`Te pola nie zapisały się poprawnie: ${wrong.join(', ')}`);
  console.log(`Gotowe. Wgrano i sprawdzono szablony: ${templates.length}.`);
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
