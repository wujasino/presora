/**
 * Writes the Supabase Auth email templates to src/email-templates.
 *
 *   node scripts/build-email-templates.mjs
 *
 * Supabase does not read this folder: paste each file into the dashboard as
 * described in src/email-templates/README.md. `{{ .Name }}` is filled in by
 * Supabase when the email is sent.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { button, code, link, mark, notYou, paragraph, renderEmail, small } from '../netlify/functions/_lib/emailLayout.js';

// Keeps narrow screens from breaking the word at its hyphen.
const EMAIL = '<span style="white-space:nowrap;">e-mail</span>';
const URL_VAR = '{{ .ConfirmationURL }}';
const CONTACT = link('mailto:contact.presora@gmail.com', 'contact.presora@gmail.com');
const fallbackLink = small(`Przycisk nie działa? Skopiuj ten adres do przeglądarki:<br />${link(URL_VAR, URL_VAR)}`);
const secureAccount = `Ktoś mógł uzyskać dostęp do Twojego konta. Od razu ${link('https://www.presora.app/login', 'zresetuj hasło')} i napisz do nas: ${CONTACT}.`;

/** `section` is the name in Supabase: Authentication > Emails. */
export const templates = [
  {
    file: 'confirm-signup.html',
    section: 'Confirm sign up',
    subject: '{{ .Token }} to Twój kod aktywacyjny Presora',
    title: 'Potwierdź konto | Presora',
    preheader: 'Został jeden krok do założenia konta.',
    heading: `Potwierdź swój adres ${EMAIL}`,
    body: [
      paragraph('Wpisz ten kod na stronie rejestracji, aby aktywować konto w Presorze.'),
      code('{{ .Token }}', 'Kod aktywacyjny'),
      paragraph('Strona rejestracji jest już zamknięta? Użyj przycisku.'),
      button(URL_VAR, 'Aktywuj konto'),
      fallbackLink,
      notYou('To nie Ty?', 'Zignoruj tę wiadomość. Bez potwierdzenia konto nie zostanie aktywowane.'),
    ],
  },
  {
    file: 'magic-link-otp.html',
    section: 'Magic link or OTP',
    subject: 'Zaloguj się do Presory',
    title: 'Logowanie | Presora',
    preheader: 'Link i kod do logowania bez hasła.',
    heading: 'Zaloguj się do Presory',
    body: [
      paragraph('Kliknij przycisk, aby zalogować się bez hasła.'),
      button(URL_VAR, 'Zaloguj się'),
      code('{{ .Token }}', 'Albo wpisz kod jednorazowy'),
      notYou('To nie Ty?', 'Zignoruj tę wiadomość. Link i kod wygasną same, a konto pozostanie bezpieczne.'),
    ],
  },
  {
    file: 'reset-password.html',
    section: 'Reset password',
    subject: 'Ustaw nowe hasło do Presory',
    title: 'Ustaw nowe hasło | Presora',
    preheader: 'Link do ustawienia nowego hasła.',
    heading: 'Ustaw nowe hasło',
    body: [
      paragraph('Otrzymaliśmy prośbę o zmianę hasła do Twojego konta. Link jest ważny przez 1 godzinę.'),
      button(URL_VAR, 'Ustaw nowe hasło'),
      fallbackLink,
      notYou('To nie Ty?', 'Zignoruj tę wiadomość. Hasło pozostanie bez zmian.'),
    ],
  },
  {
    file: 'change-email.html',
    section: 'Change email address',
    subject: 'Potwierdź nowy adres e-mail w Presorze',
    title: 'Potwierdź nowy adres e-mail | Presora',
    preheader: 'Potwierdź zmianę adresu przypisanego do konta.',
    heading: `Potwierdź nowy adres ${EMAIL}`,
    body: [
      paragraph(`Twoje konto w Presorze ma korzystać z adresu ${mark('{{ .NewEmail }}')}`),
      button(URL_VAR, 'Potwierdź zmianę'),
      fallbackLink,
      notYou('To nie Ty?', `Nie klikaj przycisku. ${secureAccount}`),
    ],
  },
  {
    file: 'password-changed.html',
    section: 'Password changed',
    subject: 'Hasło do Presory zostało zmienione',
    title: 'Hasło zmienione | Presora',
    preheader: 'Jeśli to nie Ty, zareaguj od razu.',
    heading: 'Hasło zostało zmienione',
    body: [
      paragraph('Od teraz logujesz się do Presory nowym hasłem.'),
      button('https://www.presora.app/login', 'Zaloguj się'),
      notYou('To nie Ty?', secureAccount),
    ],
  },
  {
    file: 'email-address-changed.html',
    section: 'Email address changed',
    subject: 'Adres e-mail w Presorze został zmieniony',
    title: 'Adres e-mail zmieniony | Presora',
    preheader: 'Jeśli to nie Ty, zareaguj od razu.',
    heading: `Adres ${EMAIL} został zmieniony`,
    body: [
      paragraph(`Twoje konto w Presorze korzysta teraz z adresu ${mark('{{ .Email }}')}`),
      paragraph('Poprzedni adres: {{ .OldEmail }}'),
      notYou('To nie Ty?', `Ktoś mógł przejąć Twoje konto. Od razu napisz do nas: ${CONTACT}.`),
    ],
  },
  {
    file: 'mfa-added.html',
    section: 'MFA method added',
    subject: 'Dodano logowanie dwuetapowe w Presorze',
    title: 'Logowanie dwuetapowe włączone | Presora',
    preheader: 'Jeśli to nie Ty, zareaguj od razu.',
    heading: 'Dodano logowanie dwuetapowe',
    body: [
      paragraph('Przy logowaniu na konto {{ .Email }} poprosimy teraz także o kod z aplikacji uwierzytelniającej.'),
      notYou('To nie Ty?', secureAccount),
    ],
  },
  {
    file: 'mfa-removed.html',
    section: 'MFA method removed',
    subject: 'Usunięto metodę logowania dwuetapowego w Presorze',
    title: 'Metoda logowania dwuetapowego usunięta | Presora',
    preheader: 'Jeśli to nie Ty, zareaguj od razu.',
    heading: 'Usunięto metodę logowania dwuetapowego',
    body: [
      paragraph('Z konta {{ .Email }} usunięto metodę logowania kodem z aplikacji uwierzytelniającej.'),
      notYou('To nie Ty?', secureAccount),
    ],
  },
].map(({ body, ...template }) => ({ ...template, body: body.join('\n') }));

const readme = `# Szablony e-maili Supabase

Pliki tworzy \`node scripts/build-email-templates.mjs\`. Nie edytuj ich ręcznie: treść jest w tym skrypcie, a wygląd w \`netlify/functions/_lib/emailLayout.js\`.

Supabase nie czyta tego folderu. Po zmianie wklej temat i zawartość pliku w panelu: **Authentication → Emails**.

| Szablon w Supabase | Plik | Temat |
|---|---|---|
${templates.map((t) => `| ${t.section} | \`${t.file}\` | ${t.subject} |`).join('\n')}

Cztery ostatnie to powiadomienia o bezpieczeństwie. Każde trzeba osobno włączyć w panelu.

Kod resetowania hasła, powitanie w newsletterze i powiadomienie z formularza kontaktowego wysyłają funkcje Netlify z \`netlify/functions/_lib/emails.js\`. Ich nie trzeba nigdzie wklejać.
`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/email-templates');
  await mkdir(out, { recursive: true });
  for (const template of templates) await writeFile(path.join(out, template.file), renderEmail(template));
  await writeFile(path.join(out, 'README.md'), readme);
  console.log(`Wrote ${templates.length} templates to src/email-templates`);
}
