# Szablony e-maili Supabase

Pliki tworzy `node scripts/build-email-templates.mjs`. Nie edytuj ich ręcznie: treść jest w tym skrypcie, a wygląd w `netlify/functions/_lib/emailLayout.js`.

Supabase nie czyta tego folderu. Po zmianie uruchom `node scripts/push-email-templates.mjs` albo wklej temat i całą zawartość pliku w panelu: **Authentication → Emails**.

Każdy plik i temat zawiera obie wersje językowe. Supabase wybiera angielską, gdy konto ma `app_language` równe `en`, a w pozostałych przypadkach polską. Aplikacja zapisuje ten język przy rejestracji i po zalogowaniu.

## Confirm sign up

Plik: `confirm-signup.html`

```
{{ if eq .Data.app_language "en" }}{{ .Token }} is your Presora activation code{{ else }}{{ .Token }} to Twój kod aktywacyjny Presora{{ end }}
```

## Magic link or OTP

Plik: `magic-link-otp.html`

```
{{ if eq .Data.app_language "en" }}Sign in to Presora{{ else }}Zaloguj się do Presory{{ end }}
```

## Reset password

Plik: `reset-password.html`

```
{{ if eq .Data.app_language "en" }}Set a new Presora password{{ else }}Ustaw nowe hasło do Presory{{ end }}
```

## Change email address

Plik: `change-email.html`

```
{{ if eq .Data.app_language "en" }}Confirm your new email address for Presora{{ else }}Potwierdź nowy adres e-mail w Presorze{{ end }}
```

## Password changed

Plik: `password-changed.html`

```
{{ if eq .Data.app_language "en" }}Your Presora password was changed{{ else }}Hasło do Presory zostało zmienione{{ end }}
```

## Email address changed

Plik: `email-address-changed.html`

```
{{ if eq .Data.app_language "en" }}Your Presora email address was changed{{ else }}Adres e-mail w Presorze został zmieniony{{ end }}
```

## MFA method added

Plik: `mfa-added.html`

```
{{ if eq .Data.app_language "en" }}Two-step sign-in was added to Presora{{ else }}Dodano logowanie dwuetapowe w Presorze{{ end }}
```

## MFA method removed

Plik: `mfa-removed.html`

```
{{ if eq .Data.app_language "en" }}A two-step sign-in method was removed from Presora{{ else }}Usunięto metodę logowania dwuetapowego w Presorze{{ end }}
```

Cztery ostatnie to powiadomienia o bezpieczeństwie. Każde trzeba osobno włączyć w panelu. Ich nazwy w panelu mogą się trochę różnić.

Kod resetowania hasła, powitanie w newsletterze i powiadomienie z formularza kontaktowego wysyłają funkcje Netlify z `netlify/functions/_lib/emails.js`. Ich nie trzeba nigdzie wklejać.
