# Szablony e-maili Supabase

Pliki tworzy `node scripts/build-email-templates.mjs`. Nie edytuj ich ręcznie: treść jest w tym skrypcie, a wygląd w `netlify/functions/_lib/emailLayout.js`.

Supabase nie czyta tego folderu. Po zmianie wklej temat i zawartość pliku w panelu: **Authentication → Emails**.

| Szablon w Supabase | Plik | Temat |
|---|---|---|
| Confirm sign up | `confirm-signup.html` | {{ .Token }} to Twój kod aktywacyjny Presora |
| Magic link or OTP | `magic-link-otp.html` | Zaloguj się do Presory |
| Reset password | `reset-password.html` | Ustaw nowe hasło do Presory |
| Change email address | `change-email.html` | Potwierdź nowy adres e-mail w Presorze |
| Password changed | `password-changed.html` | Hasło do Presory zostało zmienione |
| Email address changed | `email-address-changed.html` | Adres e-mail w Presorze został zmieniony |
| MFA method added | `mfa-added.html` | Dodano logowanie dwuetapowe w Presorze |
| MFA method removed | `mfa-removed.html` | Usunięto metodę logowania dwuetapowego w Presorze |

Cztery ostatnie to powiadomienia o bezpieczeństwie. Każde trzeba osobno włączyć w panelu.

Kod resetowania hasła, powitanie w newsletterze i powiadomienie z formularza kontaktowego wysyłają funkcje Netlify z `netlify/functions/_lib/emails.js`. Ich nie trzeba nigdzie wklejać.
