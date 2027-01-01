import { beforeAll, describe, expect, it } from 'vitest';

type Result = { score: number; checks: { id: string; status: string; detail: string }[] };
let runChecks: (html: string, url: string) => Result;

describe('seo-audit checks', () => {
  beforeAll(async () => {
    ({ runChecks } = await import('../../netlify/functions/seo-audit.js'));
  });
  const statusOf = (r: Result, id: string) => r.checks.find(c => c.id === id)?.status;

  it('reads tags, attributes and entities from a page', () => {
    const r = runChecks(`<!doctype html><html lang="en"><head>
      <title>Example &amp; Co, a page title</title>
      <META NAME="description" CONTENT="A description that is long enough to be a useful snippet.">
      <link rel="canonical" href="https://example.com/"><meta name="viewport" content="width=device-width">
      <meta property="og:title" content="t"><meta property="og:image" content="i">
      <script type="application/ld+json">{"@type":"Organization"}</script>
      </head><body><!-- <h1>no</h1> --><h1>Hello</h1><img src="a" alt="a"></body></html>`, 'https://example.com/');

    for (const id of ['title', 'description', 'canonical', 'h1', 'lang', 'viewport', 'robots', 'og', 'structured-data', 'img-alt', 'https'])
      expect(statusOf(r, id), id).toBe('pass');
    expect(r.checks.find(c => c.id === 'title')?.detail).toContain('Example & Co');
    expect(r.checks.find(c => c.id === 'structured-data')?.detail).toContain('Organization');
  });

  it('flags missing tags and noindex', () => {
    const r = runChecks('<meta name="robots" content="NOINDEX"><h1>a</h1><h1>b</h1><img src="a">', 'http://example.com/');
    for (const id of ['title', 'description', 'viewport', 'robots', 'img-alt', 'https']) expect(statusOf(r, id), id).toBe('fail');
    expect(statusOf(r, 'h1')).toBe('warn');
  });

  it('ignores inert template content', () => {
    const r = runChecks('<body><template><h1>x</h1><img></template><h1>y</h1></body>', 'https://example.com/');
    expect(statusOf(r, 'h1')).toBe('pass');
    expect(statusOf(r, 'img-alt')).toBe('pass');
  });

  it('survives deeply nested markup', () => {
    const r = runChecks(`<body>${'<div>'.repeat(5_000)}<h1>deep</h1>`, 'https://example.com/');
    expect(statusOf(r, 'h1')).toBe('pass');
  });
});
