#!/usr/bin/env node
/**
 * Writes route-specific HTML snapshots after the Vite build. The shared
 * content source is also used by the React knowledge-base pages, so crawlers
 * that do not execute JavaScript receive the same complete FAQ and article
 * text as visitors who do.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const SITE_URL = 'https://www.presora.app';

const seoConfig = JSON.parse(await readFile(path.join(ROOT, 'seo-config.json'), 'utf8'));
const seoPages = JSON.parse(await readFile(path.join(ROOT, 'src', 'content', 'seo-pages.json'), 'utf8'));

const escapeHtml = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const setTagAttr = (html, selector, attr, value) => {
  const m = selector.match(/^(\w+)\[([\w-]+)="([^"]+)"\]$/);
  const [, tag, matchAttr, matchValue] = m;
  const re = new RegExp(`(<${tag}[^>]*\\b${matchAttr}="${matchValue}"[^>]*\\b${attr}=")[^"]*(")`, 'i');
  if (!re.test(html)) return html;
  return html.replace(re, `$1${escapeHtml(value).replace(/\$/g, '$$$$')}$2`);
};

const renderLinks = (links = []) => links.length
  ? `<ul>${links.map(({ label, href }) => {
    const external = href.startsWith('http');
    return `<li><a href="${escapeHtml(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escapeHtml(label)}</a></li>`;
  }).join('')}</ul>`
  : '';

const renderSeoPage = (page) => {
  if (!page) return '';

  const sections = page.sections.map((section) => `
    <section>
      <h2>${escapeHtml(section.title)}</h2>
      ${section.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')}
      ${section.bullets ? `<ul>${section.bullets.map((bullet) => `<li>${escapeHtml(bullet)}</li>`).join('')}</ul>` : ''}
      ${renderLinks(section.links)}
    </section>`).join('');
  const offers = page.offers ? `
    <table>
      <caption>Published monthly prices in USD. Annual billing may differ.</caption>
      <thead><tr><th scope="col">Plan</th><th scope="col">Monthly price</th><th scope="col">Includes</th></tr></thead>
      <tbody>${page.offers.map((offer) => `
        <tr><th scope="row">${escapeHtml(offer.name)}</th>
        <td>${offer.price === '0' ? 'Free' : `$${escapeHtml(offer.price)}/month`}</td>
        <td>${escapeHtml(offer.description)}</td></tr>`).join('')}
      </tbody>
    </table>` : '';
  const articles = page.articles ? `
    <ul>${page.articles.map((article) => `
      <li><article><h2><a href="${escapeHtml(article.href)}">${escapeHtml(article.title)}</a></h2>
      <p>${escapeHtml(article.description)}</p></article></li>`).join('')}
    </ul>` : '';
  const steps = page.steps ? `
    <section><h2>A repeatable check in four steps</h2>
      <ol>${page.steps.map((step) => `
        <li><h3>${escapeHtml(step.name)}</h3><p>${escapeHtml(step.text)}</p></li>`).join('')}
      </ol>
    </section>` : '';
  const faq = page.faq ? `
    <section><h2>Frequently asked questions</h2>
      ${page.faq.map((item) => `
        <details><summary>${escapeHtml(item.question)}</summary><p>${escapeHtml(item.answer)}</p></details>`).join('')}
    </section>` : '';
  const sources = page.sources ? `
    <section><h2>Sources and further reading</h2>
      ${renderLinks(page.sources)}
    </section>` : '';

  return `<main class="seo-snapshot">
    <p class="eyebrow">${escapeHtml(page.eyebrow)}</p>
    <article>
      <h1>${escapeHtml(page.h1)}</h1>
      <p class="intro">${escapeHtml(page.intro)}</p>
      ${page.datePublished ? `<p>${page.author ? `By ${escapeHtml(page.author)} · ` : ''}Published <time datetime="${escapeHtml(page.datePublished)}">${escapeHtml(page.datePublished)}</time></p>` : ''}
      ${offers}${articles}${sections}${steps}${faq}${sources}
      <nav aria-label="Related Presora pages"><ul>
        <li><a href="/faq">FAQ</a></li><li><a href="/blog">Knowledge base</a></li>
        <li><a href="/pricing">Pricing</a></li><li><a href="/about">About Presora</a></li>
      </ul></nav>
    </article>
  </main>`;
};

const renderStructuredData = (route, config, page) => {
  if (!page) return '';
  const url = `${SITE_URL}${route === '/' ? '' : route}`;
  const graph = [{
    '@context': 'https://schema.org',
    '@type': page.schemaType || 'WebPage',
    name: page.h1,
    description: config.description,
    url,
    inLanguage: config.lang || 'en',
    isPartOf: { '@id': `${SITE_URL}/#website` },
  }];

  if (page.faq) {
    const faqSchema = {
      '@type': 'FAQPage',
      mainEntity: page.faq.map(({ question, answer }) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: { '@type': 'Answer', text: answer },
      })),
    };
    if (page.schemaType === 'FAQPage') graph[0] = { ...graph[0], ...faqSchema };
    else graph.push(faqSchema);
  }

  if (page.offers) {
    graph.push({
      '@type': 'Product',
      name: 'Presora',
      description: config.description,
      brand: { '@type': 'Brand', name: 'Presora' },
      category: 'AI brand visibility software',
      offers: page.offers.map((offer) => ({
        '@type': 'Offer',
        name: `Presora ${offer.name}`,
        price: offer.price,
        priceCurrency: offer.priceCurrency,
        url: `${SITE_URL}/pricing`,
        availability: 'https://schema.org/InStock',
      })),
    });
  }

  if (page.schemaType === 'BlogPosting') {
    graph[0].headline = page.h1;
    graph[0].datePublished = page.datePublished;
    graph[0].dateModified = page.datePublished;
    graph[0].author = { '@type': 'Organization', name: page.author || 'Presora' };
    graph[0].publisher = { '@id': `${SITE_URL}/#organization` };
    graph[0].mainEntityOfPage = url;
    graph[0].citation = (page.sources || []).map((source) => source.href);
  }

  if (page.steps) {
    graph.push({
      '@type': 'HowTo',
      name: page.h1,
      description: page.intro,
      step: page.steps.map((step, index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        name: step.name,
        text: step.text,
      })),
    });
  }

  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })
    .replace(/</g, '\\u003c');
  return `<script type="application/ld+json">${json}</script>`;
};

if (!existsSync(DIST)) {
  console.error('prerender-seo: dist/ not found — run `vite build` first.');
  process.exit(1);
}

const baseHtml = await readFile(path.join(DIST, 'index.html'), 'utf8');
let written = 0;

for (const [route, config] of Object.entries(seoConfig)) {
  if (config.noindex) continue;

  const page = seoPages[route];
  const url = `${SITE_URL}${route === '/' ? '' : route}`;
  let html = baseHtml;
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(config.title)}</title>`);
  html = setTagAttr(html, 'meta[name="description"]', 'content', config.description);
  html = setTagAttr(html, 'meta[property="og:title"]', 'content', config.title);
  html = setTagAttr(html, 'meta[property="og:description"]', 'content', config.description);
  html = setTagAttr(html, 'meta[property="og:url"]', 'content', url);
  html = setTagAttr(html, 'meta[name="twitter:title"]', 'content', config.title);
  html = setTagAttr(html, 'meta[name="twitter:description"]', 'content', config.description);
  html = setTagAttr(html, 'link[rel="canonical"]', 'href', url);
  if (config.lang) {
    html = html.replace(/(<html\b[^>]*\blang=")[^"]*(")/i, `$1${escapeHtml(config.lang)}$2`);
  }

  const snapshot = renderSeoPage(page);
  const rootContent = route === '/' && snapshot ? `<noscript>${snapshot}</noscript>` : snapshot;
  html = html.replace('<div id="root"></div>', `<div id="root">${rootContent}</div>`);
  const structuredData = renderStructuredData(route, config, page);
  if (structuredData) html = html.replace('</head>', `${structuredData}\n  </head>`);

  const outPath = route === '/'
    ? path.join(DIST, 'index.html')
    : path.join(DIST, route.replace(/^\//, ''), 'index.html');
  await mkdir(path.dirname(outPath), { recursive: true });
  await writeFile(outPath, html);
  written += 1;
}

console.log(`prerender-seo: wrote ${written} route-specific HTML snapshot(s) into dist/`);
