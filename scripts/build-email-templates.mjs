/**
 * Writes the Supabase Auth email templates to src/email-templates.
 *
 *   node scripts/build-email-templates.mjs
 *
 * Supabase does not read this folder: see src/email-templates/README.md.
 * `{{ .Name }}` is filled in by Supabase when the email is sent.
 *
 * Supabase has one template per email, so each file holds both languages and
 * picks one by `app_language`, which the app saves on the account. Accounts
 * without it get Polish.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { button, code, link, mark, notYou, paragraph, renderEmail, small } from '../netlify/functions/_lib/emailLayout.js';

const URL_VAR = '{{ .ConfirmationURL }}';
const LOGIN = 'https://www.presora.app/login';
const CONTACT = link('mailto:contact.presora@gmail.com', 'contact.presora@gmail.com');
// Keeps narrow screens from breaking the word at its hyphen.
const EMAIL = '<span style="white-space:nowrap;">e-mail</span>';

const pl = {
  fallbackLink: small(`Przycisk nie działa? Skopiuj ten adres do przeglądarki:<br />${link(URL_VAR, URL_VAR)}`),
  secureAccount: `Ktoś mógł uzyskać dostęp do Twojego konta. Od razu ${link(LOGIN, 'zresetuj hasło')} i napisz do nas: ${CONTACT}.`,
  notYou: (text) => notYou('To nie Ty?', text),
  actNow: 'Jeśli to nie Ty, zareaguj od razu.',
};
const en = {
  fallbackLink: small(`Button not working? Copy this address into your browser:<br />${link(URL_VAR, URL_VAR)}`),
  secureAccount: `Someone may have access to your account. ${link(LOGIN, 'Reset your password')} right away and write to us: ${CONTACT}.`,
  notYou: (text) => notYou('Not you?', text),
  actNow: 'If this was not you, act right away.',
};

/** `section` is the name in Supabase: Authentication > Emails. */
const emails = [
  {
    file: 'confirm-signup.html',
    section: 'Confirm sign up',
    pl: {
      subject: '{{ .Token }} to Twój kod aktywacyjny Presora',
      title: 'Potwierdź konto | Presora',
      preheader: 'Został jeden krok do założenia konta.',
      heading: `Potwierdź swój adres ${EMAIL}`,
      body: [
        paragraph('Wpisz ten kod na stronie rejestracji, aby aktywować konto w Presorze.'),
        code('{{ .Token }}', 'Kod aktywacyjny'),
        paragraph('Strona rejestracji jest już zamknięta? Użyj przycisku.'),
        button(URL_VAR, 'Aktywuj konto'),
        pl.fallbackLink,
        pl.notYou('Zignoruj tę wiadomość. Bez potwierdzenia konto nie zostanie aktywowane.'),
      ],
    },
    en: {
      subject: '{{ .Token }} is your Presora activation code',
      title: 'Confirm your account | Presora',
      preheader: 'One step left to create your account.',
      heading: 'Confirm your email address',
      body: [
        paragraph('Enter this code on the sign-up page to activate your Presora account.'),
        code('{{ .Token }}', 'Activation code'),
        paragraph('Already closed the sign-up page? Use the button.'),
        button(URL_VAR, 'Activate account'),
        en.fallbackLink,
        en.notYou('Ignore this email. The account will not be activated unless it is confirmed.'),
      ],
    },
  },
  {
    file: 'magic-link-otp.html',
    section: 'Magic link or OTP',
    pl: {
      subject: 'Zaloguj się do Presory',
      title: 'Logowanie | Presora',
      preheader: 'Link i kod do logowania bez hasła.',
      heading: 'Zaloguj się do Presory',
      body: [
        paragraph('Kliknij przycisk, aby zalogować się bez hasła.'),
        button(URL_VAR, 'Zaloguj się'),
        code('{{ .Token }}', 'Albo wpisz kod jednorazowy'),
        pl.notYou('Zignoruj tę wiadomość. Link i kod wygasną same, a konto pozostanie bezpieczne.'),
      ],
    },
    en: {
      subject: 'Sign in to Presora',
      title: 'Sign in | Presora',
      preheader: 'Your link and code to sign in without a password.',
      heading: 'Sign in to Presora',
      body: [
        paragraph('Click the button to sign in without a password.'),
        button(URL_VAR, 'Sign in'),
        code('{{ .Token }}', 'Or enter this one-time code'),
        en.notYou('Ignore this email. The link and code will expire on their own, and your account stays safe.'),
      ],
    },
  },
  {
    file: 'reset-password.html',
    section: 'Reset password',
    pl: {
      subject: 'Ustaw nowe hasło do Presory',
      title: 'Ustaw nowe hasło | Presora',
      preheader: 'Link do ustawienia nowego hasła.',
      heading: 'Ustaw nowe hasło',
      body: [
        paragraph('Otrzymaliśmy prośbę o zmianę hasła do Twojego konta. Link jest ważny przez 1 godzinę.'),
        button(URL_VAR, 'Ustaw nowe hasło'),
        pl.fallbackLink,
        pl.notYou('Zignoruj tę wiadomość. Hasło pozostanie bez zmian.'),
      ],
    },
    en: {
      subject: 'Set a new Presora password',
      title: 'Set a new password | Presora',
      preheader: 'Your link to set a new password.',
      heading: 'Set a new password',
      body: [
        paragraph('We received a request to change the password for your account. The link is valid for 1 hour.'),
        button(URL_VAR, 'Set new password'),
        en.fallbackLink,
        en.notYou('Ignore this email. Your password will stay the same.'),
      ],
    },
  },
  {
    file: 'change-email.html',
    section: 'Change email address',
    pl: {
      subject: 'Potwierdź nowy adres e-mail w Presorze',
      title: 'Potwierdź nowy adres e-mail | Presora',
      preheader: 'Potwierdź zmianę adresu przypisanego do konta.',
      heading: `Potwierdź nowy adres ${EMAIL}`,
      body: [
        paragraph(`Twoje konto w Presorze ma korzystać z adresu ${mark('{{ .NewEmail }}')}`),
        button(URL_VAR, 'Potwierdź zmianę'),
        pl.fallbackLink,
        pl.notYou(`Nie klikaj przycisku. ${pl.secureAccount}`),
      ],
    },
    en: {
      subject: 'Confirm your new email address for Presora',
      title: 'Confirm your new email address | Presora',
      preheader: 'Confirm the change of address for your account.',
      heading: 'Confirm your new email address',
      body: [
        paragraph(`Your Presora account is set to change to ${mark('{{ .NewEmail }}')}`),
        button(URL_VAR, 'Confirm change'),
        en.fallbackLink,
        en.notYou(`Do not click the button. ${en.secureAccount}`),
      ],
    },
  },
  {
    file: 'password-changed.html',
    section: 'Password changed',
    pl: {
      subject: 'Hasło do Presory zostało zmienione',
      title: 'Hasło zmienione | Presora',
      preheader: pl.actNow,
      heading: 'Hasło zostało zmienione',
      body: [
        paragraph('Od teraz logujesz się do Presory nowym hasłem.'),
        button(LOGIN, 'Zaloguj się'),
        pl.notYou(pl.secureAccount),
      ],
    },
    en: {
      subject: 'Your Presora password was changed',
      title: 'Password changed | Presora',
      preheader: en.actNow,
      heading: 'Your password was changed',
      body: [
        paragraph('From now on, use your new password to sign in to Presora.'),
        button(LOGIN, 'Sign in'),
        en.notYou(en.secureAccount),
      ],
    },
  },
  {
    file: 'email-address-changed.html',
    section: 'Email address changed',
    pl: {
      subject: 'Adres e-mail w Presorze został zmieniony',
      title: 'Adres e-mail zmieniony | Presora',
      preheader: pl.actNow,
      heading: `Adres ${EMAIL} został zmieniony`,
      body: [
        paragraph(`Twoje konto w Presorze korzysta teraz z adresu ${mark('{{ .Email }}')}`),
        paragraph('Poprzedni adres: {{ .OldEmail }}'),
        pl.notYou(`Ktoś mógł przejąć Twoje konto. Od razu napisz do nas: ${CONTACT}.`),
      ],
    },
    en: {
      subject: 'Your Presora email address was changed',
      title: 'Email address changed | Presora',
      preheader: en.actNow,
      heading: 'Your email address was changed',
      body: [
        paragraph(`Your Presora account now uses ${mark('{{ .Email }}')}`),
        paragraph('Previous address: {{ .OldEmail }}'),
        en.notYou(`Someone may have taken over your account. Write to us right away: ${CONTACT}.`),
      ],
    },
  },
  {
    file: 'mfa-added.html',
    section: 'MFA method added',
    pl: {
      subject: 'Dodano logowanie dwuetapowe w Presorze',
      title: 'Logowanie dwuetapowe włączone | Presora',
      preheader: pl.actNow,
      heading: 'Dodano logowanie dwuetapowe',
      body: [
        paragraph('Przy logowaniu na konto {{ .Email }} poprosimy teraz także o kod z aplikacji uwierzytelniającej.'),
        pl.notYou(pl.secureAccount),
      ],
    },
    en: {
      subject: 'Two-step sign-in was added to Presora',
      title: 'Two-step sign-in added | Presora',
      preheader: en.actNow,
      heading: 'Two-step sign-in was added',
      body: [
        paragraph('When you sign in to {{ .Email }}, we will now also ask for a code from your authenticator app.'),
        en.notYou(en.secureAccount),
      ],
    },
  },
  {
    file: 'mfa-removed.html',
    section: 'MFA method removed',
    pl: {
      subject: 'Usunięto metodę logowania dwuetapowego w Presorze',
      title: 'Metoda logowania dwuetapowego usunięta | Presora',
      preheader: pl.actNow,
      heading: 'Usunięto metodę logowania dwuetapowego',
      body: [
        paragraph('Z konta {{ .Email }} usunięto metodę logowania kodem z aplikacji uwierzytelniającej.'),
        pl.notYou(pl.secureAccount),
      ],
    },
    en: {
      subject: 'A two-step sign-in method was removed from Presora',
      title: 'Two-step sign-in method removed | Presora',
      preheader: en.actNow,
      heading: 'A two-step sign-in method was removed',
      body: [
        paragraph('Signing in with an authenticator app code was removed from the account {{ .Email }}.'),
        en.notYou(en.secureAccount),
      ],
    },
  },
];

const byLanguage = (english, polish) => `{{ if eq .Data.app_language "en" }}${english}{{ else }}${polish}{{ end }}`;
const render = (email, lang) => renderEmail({ ...email, lang, body: email.body.join('\n') });

export const templates = emails.map((email) => ({
  file: email.file,
  section: email.section,
  subject: byLanguage(email.en.subject, email.pl.subject),
  html: byLanguage(render(email.en, 'en'), render(email.pl, 'pl')),
}));

const readme = `# Szablony e-maili Supabase

Pliki tworzy \`node scripts/build-email-templates.mjs\`. Nie edytuj ich ręcznie: treść jest w tym skrypcie, a wygląd w \`netlify/functions/_lib/emailLayout.js\`.

Supabase nie czyta tego folderu. Po zmianie uruchom \`node scripts/push-email-templates.mjs\` albo wklej temat i całą zawartość pliku w panelu: **Authentication → Emails**.

Każdy plik i temat zawiera obie wersje językowe. Supabase wybiera angielską, gdy konto ma \`app_language\` równe \`en\`, a w pozostałych przypadkach polską. Aplikacja zapisuje ten język przy rejestracji i po zalogowaniu.

${templates.map((t) => `## ${t.section}

Plik: \`${t.file}\`

\`\`\`
${t.subject}
\`\`\`
`).join('\n')}
Cztery ostatnie to powiadomienia o bezpieczeństwie. Każde trzeba osobno włączyć w panelu. Ich nazwy w panelu mogą się trochę różnić.

Kod resetowania hasła, powitanie w newsletterze i powiadomienie z formularza kontaktowego wysyłają funkcje Netlify z \`netlify/functions/_lib/emails.js\`. Ich nie trzeba nigdzie wklejać.
`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/email-templates');
  await mkdir(out, { recursive: true });
  for (const template of templates) await writeFile(path.join(out, template.file), template.html);
  await writeFile(path.join(out, 'README.md'), readme);
  console.log(`Wrote ${templates.length} templates to src/email-templates`);
}
