/** Emails sent by our own functions. Supabase sends the ones in src/email-templates. */
import { button, code, details, escapeHtml, link, mark, notYou, paragraph, renderEmail, small } from './emailLayout.js';

export const resetCodeEmail = (otp) => renderEmail({
  title: 'Kod resetowania hasła | Presora',
  preheader: 'Kod jest ważny przez 10 minut.',
  heading: 'Ustaw nowe hasło',
  body: [
    paragraph('Wpisz ten kod na stronie Presory, aby ustawić nowe hasło.'),
    code(otp, 'Kod jednorazowy, ważny 10 minut'),
    notYou('To nie Ty?', 'Zignoruj tę wiadomość. Bez kodu nikt nie zmieni Twojego hasła.'),
  ].join('\n'),
});

export const newsletterWelcomeEmail = (unsubscribeUrl) => renderEmail({
  title: 'Zapisano do newslettera | Presora',
  preheader: 'Będziemy pisać o tym, co AI mówi o markach.',
  heading: `Jesteś na liście ${mark('newslettera')}`,
  body: [
    paragraph('Będziemy pisać o zmianach w ChatGPT, Claude i Gemini oraz o tym, jak poprawić widoczność marki w ich odpowiedziach.'),
    button('https://www.presora.app/dashboard', 'Przejdź do Presory'),
  ].join('\n'),
  footer: `Dostajesz tę wiadomość, bo ten adres zapisano do newslettera Presory. ${link(unsubscribeUrl, 'Wypisz się z newslettera')}`,
});

// The form has no separate company column and puts it on the first line.
const splitCompany = (message) => {
  const match = message.match(/^Company\/Agency: (.+)\n\n([\s\S]*)$/);
  return match ? { company: match[1], text: match[2] } : { company: '', text: message };
};

/** The notification we get when someone uses the contact form. */
export const contactNotificationEmail = ({ name, email, subject, message, created_at }) => {
  const { company, text } = splitCompany(message);
  const oneLine = (value) => value.replace(/\s+/g, ' ').trim();
  const date = new Intl.DateTimeFormat('pl-PL', {
    dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Warsaw',
  }).format(new Date(created_at));
  const address = encodeURIComponent(email).replace('%40', '@');
  const reply = `mailto:${address}?subject=${encodeURIComponent(`Re: ${oneLine(subject)}`)}`;

  return {
    subject: `Kontakt: ${oneLine(subject)} (${oneLine(name)})`,
    html: renderEmail({
      title: 'Nowa wiadomość z formularza | Presora',
      preheader: escapeHtml(oneLine(text).slice(0, 120)),
      heading: `${mark(escapeHtml(name))} pisze do Presory`,
      body: [
        details([
          ['Powód', escapeHtml(subject)],
          ['Od', escapeHtml(name)],
          ['E-mail', link(`mailto:${address}`, escapeHtml(email))],
          ['Firma', escapeHtml(company)],
          ['Wysłano', date],
        ]),
        paragraph(escapeHtml(text).replace(/\r?\n/g, '<br />')),
        button(reply, 'Odpowiedz'),
        small('Możesz też użyć zwykłego „Odpowiedz” w poczcie. Odpowiedź trafi do nadawcy formularza.'),
      ].join('\n'),
      footer: 'Wiadomość z formularza kontaktowego na presora.app.',
    }),
    text: [
      `Powód: ${subject}`,
      `Od: ${name}`,
      `E-mail: ${email}`,
      ...(company ? [`Firma: ${company}`] : []),
      `Wysłano: ${date}`,
      '',
      text,
    ].join('\n'),
  };
};
