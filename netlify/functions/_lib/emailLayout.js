/**
 * Shared look for Presora emails: the landing page's paper background, ink
 * text and highlighter marks. Used by the functions that send mail and by
 * scripts/build-email-templates.mjs, which writes the Supabase templates.
 *
 * Email clients need tables, inline styles and hosted images: Gmail does not
 * show data: URIs. Helpers insert their arguments as raw HTML so templates can
 * carry Supabase variables. Pass anything a person typed through escapeHtml().
 */
const C = {
  paper: '#F6F5F4',
  card: '#FFFFFF',
  ink: '#151A28',
  muted: '#5F6570',
  line: '#D8DAE0',
  button: '#2A303C',
};
const MARKS = {
  brand: { tint: '#D6CEFD', line: '#5A41C8' },
  alert: { tint: '#FDDDDD', line: '#BF2222' },
};
const FONT = "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const CONTACT = 'contact.presora@gmail.com';

export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

export const mark = (html, tone = 'brand') =>
  `<span style="background-color:${MARKS[tone].tint};border-bottom:2px solid ${MARKS[tone].line};padding:0 3px;">${html}</span>`;

export const paragraph = (html) =>
  `<p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:${C.ink};">${html}</p>`;

export const small = (html) =>
  `<p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:${C.muted};">${html}</p>`;

export const link = (href, html) =>
  `<a href="${href}" style="color:${C.ink};text-decoration:underline;word-break:break-word;">${html}</a>`;

export const button = (href, label) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">
  <tr><td bgcolor="${C.button}" style="background-color:${C.button};border-radius:12px;">
    <a href="${href}" style="display:inline-block;padding:14px 24px;font-size:16px;line-height:20px;font-weight:600;color:#FFFFFF;text-decoration:none;">${label}</a>
  </td></tr>
</table>`;

export const code = (value, label) => `<p style="margin:0 0 8px;font-size:14px;line-height:1.5;color:${C.muted};">${label}</p>
<p style="margin:0 0 28px;font-size:36px;line-height:48px;font-weight:700;letter-spacing:6px;color:${C.ink};font-variant-numeric:tabular-nums;">${mark(value)}</p>`;

/** Label and value rows. Empty values are left out. */
export const details = (rows) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 28px;border-bottom:1px solid ${C.line};">
${rows.filter(([, value]) => value).map(([label, value]) => `  <tr>
    <td width="88" valign="top" style="padding:12px 16px 12px 0;border-top:1px solid ${C.line};font-size:14px;line-height:24px;color:${C.muted};">${label}</td>
    <td valign="top" style="padding:12px 0;border-top:1px solid ${C.line};font-size:16px;line-height:24px;color:${C.ink};word-break:break-word;">${value}</td>
  </tr>`).join('\n')}
</table>`;

/** What to do when the recipient did not ask for this. */
export const notYou = (lead, text) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
  <tr><td style="padding:20px 0 0;border-top:1px solid ${C.line};font-size:14px;line-height:1.6;color:${C.muted};">
    <strong style="font-weight:600;color:${C.ink};">${mark(lead, 'alert')}</strong><br />${text}
  </td></tr>
</table>`;

const contactLink = link(`mailto:${CONTACT}`, CONTACT);
const defaultFooter = {
  pl: `Wiadomość wysłana automatycznie. Pytania? Napisz na ${contactLink}.`,
  en: `This is an automated message. Questions? Write to ${contactLink}.`,
};

export const renderEmail = ({ lang = 'pl', title, preheader, heading, body, footer = defaultFooter[lang] }) => `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="color-scheme" content="light only" />
<meta name="supported-color-schemes" content="light" />
<title>${title}</title>
<style>
@media (max-width: 480px) {
  .card { padding: 28px 20px !important; }
  .title { font-size: 24px !important; }
}
</style>
</head>
<body style="margin:0;padding:0;background-color:${C.paper};font-family:${FONT};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.paper}" style="background-color:${C.paper};font-family:${FONT};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;text-align:left;">
<tr><td style="padding:0 0 20px;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
    <td valign="middle" style="padding-right:8px;"><img src="https://presora.app/presora-mark-new.png" width="32" height="32" alt="" style="display:block;border:0;" /></td>
    <td valign="middle" style="font-size:18px;line-height:32px;font-weight:700;color:${C.ink};">Presora</td>
  </tr></table>
</td></tr>
<tr><td class="card" bgcolor="${C.card}" style="padding:40px;background-color:${C.card};border:1px solid ${C.line};border-radius:16px;">
<h1 class="title" style="margin:0 0 16px;font-size:28px;line-height:1.3;font-weight:700;letter-spacing:-0.01em;color:${C.ink};">${heading}</h1>
${body}
</td></tr>
<tr><td style="padding:20px 0 0;font-size:13px;line-height:1.6;color:${C.muted};">${footer}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;
