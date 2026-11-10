import { Link, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import content from '@/content/seo-pages.json';

type SeoPage = {
  title: string;
  description: string;
  schemaType?: string;
  eyebrow: string;
  h1: string;
  intro: string;
  author?: string;
  datePublished?: string;
  sections: Array<{
    title: string;
    paragraphs: string[];
    bullets?: string[];
    links?: Array<{ label: string; href: string }>;
    code?: string;
  }>;
  faq?: Array<{ question: string; answer: string }>;
  steps?: Array<{ name: string; text: string }>;
  sources?: Array<{ label: string; href: string }>;
  articles?: Array<{ href: string; title: string; description: string }>;
  offers?: Array<{ name: string; price: string; priceCurrency: string; description: string }>;
};

const pages = content as Record<string, SeoPage>;

const KnowledgeBase = () => {
  const { pathname } = useLocation();
  const page = pages[pathname];

  if (!page) return null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-28 pb-20 px-4 max-w-3xl mx-auto">
        <p className="text-xs font-semibold tracking-wider uppercase text-primary mb-3">{page.eyebrow}</p>
        <article>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-6 text-balance">{page.h1}</h1>
          <p className="text-base text-muted-foreground leading-relaxed mb-8">{page.intro}</p>
          {page.datePublished && (
            <p className="text-xs text-muted-foreground mb-8">
              {page.author ? `By ${page.author} · ` : ''}Published{' '}
              <time dateTime={page.datePublished}>{page.datePublished}</time>
            </p>
          )}

          {page.offers && (
            <div className="overflow-x-auto mb-10">
              <table className="w-full text-left text-sm border-collapse">
                <caption className="text-left text-xs text-muted-foreground mb-3">
                  Published monthly prices in USD. Annual billing may differ.
                </caption>
                <thead>
                  <tr className="border-b border-border">
                    <th scope="col" className="py-3 pr-4 font-semibold text-foreground">Plan</th>
                    <th scope="col" className="py-3 pr-4 font-semibold text-foreground">Monthly price</th>
                    <th scope="col" className="py-3 font-semibold text-foreground">Includes</th>
                  </tr>
                </thead>
                <tbody>
                  {page.offers.map((offer) => (
                    <tr key={offer.name} className="border-b border-border/70 align-top">
                      <th scope="row" className="py-3 pr-4 font-medium text-foreground">{offer.name}</th>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {offer.price === '0' ? 'Free' : `$${offer.price}/month`}
                      </td>
                      <td className="py-3 text-muted-foreground">{offer.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {page.articles && (
            <ul className="space-y-4 mb-10">
              {page.articles.map((article) => (
                <li key={article.href} className="rounded-xl border border-border bg-card/60 p-5">
                  <h2 className="text-lg font-semibold text-foreground">
                    <Link to={article.href} className="hover:text-primary">{article.title}</Link>
                  </h2>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{article.description}</p>
                </li>
              ))}
            </ul>
          )}

          {page.sections.map((section) => (
            <section key={section.title} className="mb-10">
              <h2 className="text-xl font-semibold text-foreground mb-3">{section.title}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="text-base text-muted-foreground leading-relaxed mb-4">{paragraph}</p>
              ))}
              {section.bullets && (
                <ul className="list-disc pl-6 space-y-2 text-base text-muted-foreground leading-relaxed mb-4">
                  {section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                </ul>
              )}
              {section.code && (
                <pre className="overflow-x-auto rounded-xl border border-border bg-muted/40 p-4 text-xs leading-relaxed mb-4">
                  <code>{section.code}</code>
                </pre>
              )}
              {section.links && (
                <ul className="list-disc pl-6 space-y-2 text-sm mb-4">
                  {section.links.map((link) => (
                    <li key={link.href}>
                      {link.href.startsWith('http') ? (
                        <a href={link.href} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                          {link.label}
                        </a>
                      ) : (
                        <Link to={link.href} className="text-primary hover:underline">{link.label}</Link>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          {page.steps && (
            <section className="mb-10">
              <h2 className="text-xl font-semibold text-foreground mb-4">A repeatable check in four steps</h2>
              <ol className="list-decimal pl-6 space-y-4 text-base text-muted-foreground leading-relaxed">
                {page.steps.map((step) => (
                  <li key={step.name}>
                    <h3 className="font-semibold text-foreground">{step.name}</h3>
                    <p>{step.text}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {page.faq && (
            <section className="mb-10">
              <h2 className="text-xl font-semibold text-foreground mb-4">Frequently asked questions</h2>
              <div className="space-y-3">
                {page.faq.map((item) => (
                  <details key={item.question} className="rounded-xl border border-border bg-card/60 p-4">
                    <summary className="cursor-pointer font-semibold text-foreground">{item.question}</summary>
                    <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{item.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {page.sources && (
            <section className="mb-10">
              <h2 className="text-xl font-semibold text-foreground mb-3">Sources and further reading</h2>
              <ul className="list-disc pl-6 space-y-2 text-sm">
                {page.sources.map((source) => (
                  <li key={source.href}>
                    <a href={source.href} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      {source.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>

        <Link to="/brand-visibility" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
          Run a brand scan <ArrowRight className="w-4 h-4" />
        </Link>
      </main>
      <Footer />
    </div>
  );
};

export default KnowledgeBase;
