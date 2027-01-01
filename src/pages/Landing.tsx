import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Check, UserRound, UsersRound } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { SectionNav } from '@/components/SectionNav';
import { SAMPLE_AUDIT } from '@/lib/sampleAudit';
import { MODEL_CATALOG } from '@/lib/models';
import { AnnotatedAnswer } from '@/components/landing/AnnotatedAnswer';
import { SignalTimeline } from '@/components/landing/SignalTimeline';
import { UnfinishedAnswer } from '@/components/landing/UnfinishedAnswer';
import { CookiePanel } from '@/components/ui/cookie-banner-1';
import { SalesChatWidget } from '@/components/ui/sales-chat-widget';
import { ScrollProgressBar } from '@/components/ui/scroll-progress-bar';
import { PricingCards } from '@/components/ui/pricing-cards';
import { PLANS } from '@/lib/plans';
import { useTranslation } from '@/lib/locale';
import { observeSections } from '@/lib/trackSection';

const primaryCta =
  'inline-flex min-h-12 items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90';

const Landing = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [pricingAudience, setPricingAudience] = useState<'individual' | 'team'>('individual');
  useEffect(
    () => observeSections(['landing-hero', 'geo-pain', 'sample-report', 'reputation-guard', 'pricing', 'faq']),
    [],
  );
  const navSections = [
    { id: 'sample-report', label: t('landing_nav_report') },
    { id: 'reputation-guard', label: t('landing_nav_guard') },
    { id: 'pricing', label: t('landing_nav_pricing') },
    { id: 'faq', label: t('landing_nav_faq') },
  ];
  const homeFaq = Array.from({ length: 6 }, (_, index) => ({
    q: t(`landing_faq${index + 1}_question`),
    a: t(`landing_faq${index + 1}_answer`),
  }));

  return (
    <div className="landing-page min-h-screen bg-background font-landing relative">
      {/* Keep the page orientation available while visitors explore the
          longer product story. */}
      <ScrollProgressBar />
      <div className="relative z-10">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-100 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-primary focus:text-primary-foreground focus:text-sm focus:font-medium"
      >
        {t('skip_to_content')}
      </a>
      <Navbar landingCta />
      <SectionNav sections={navSections} />

      <main id="main-content">
      {/* ── Hero: the promise, next to an annotated AI answer ─────── */}
        <section id="landing-hero" className="relative bg-background px-4 pb-16 pt-28 text-foreground sm:pb-24 sm:pt-36">
          <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
            <div>
              <h1 className="mb-6 text-balance text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-[3.25rem]">
                {t('landing_geo_title_prefix')}{' '}
                <span className="answer-mark answer-mark-brand">{t('landing_geo_title_highlight')}</span>
                {t('landing_geo_title_suffix')}
              </h1>
              <p className="mb-8 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
                {t('landing_geo_description')}
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link to="/register" className={primaryCta}>
                  {t('landing_nav_trial')}
                </Link>
                <a
                  href="#sample-report"
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-card px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
                >
                  {t('landing_geo_cta_primary')}
                </a>
              </div>
            </div>
            <AnnotatedAnswer />
          </div>
        </section>

        {/* ── Sample report ─────────────────────────────────────────── */}
        <section id="sample-report" className="scroll-mt-28 border-t border-border/30 bg-card/30 px-4 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-3 font-display text-3xl text-foreground sm:text-4xl">{t('landing_sample_title')}</h2>
            <p className="mb-10 max-w-2xl text-muted-foreground">{t('landing_sample_description')}</p>

            <div className="rounded-2xl border border-border bg-card p-6 sm:p-10">
              <div className="grid gap-10 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-14">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t('landing_result_score')}</p>
                  <p className="mt-2 flex items-baseline gap-2 tabular-nums">
                    <span className="text-7xl font-semibold tracking-tight text-foreground">{SAMPLE_AUDIT.score}</span>
                    <span className="text-lg text-muted-foreground">/ 100</span>
                  </p>
                  <p className="mt-4 font-semibold text-foreground">{t('landing_result_strong')}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t('landing_result_verdict')}</p>
                </div>
                <div>
                  <p className="mb-5 text-sm font-medium text-muted-foreground">{t('landing_result_dimensions')}</p>
                  <dl className="space-y-4">
                    {SAMPLE_AUDIT.dimensions.map(({ key, value }) => (
                      <div key={key} className="grid grid-cols-[6.5rem_minmax(0,1fr)_2rem] items-center gap-3 text-sm">
                        <dt className="text-foreground">{t(`landing_result_${key}`)}</dt>
                        <dd className="order-last text-right font-semibold tabular-nums text-foreground">{value}</dd>
                        <dd aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
                          <span className="block h-full rounded-full bg-primary" style={{ width: `${value}%` }} />
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
              <p className="mt-10 border-t border-border pt-6 text-sm text-muted-foreground">
                {t('landing_hero_models_label')}{' '}
                <span className="font-medium text-foreground">{MODEL_CATALOG.map(({ label }) => label).join(', ')}</span>
              </p>
            </div>

            <ul className="mt-8 grid gap-4 md:grid-cols-3 md:gap-8">
              {[1, 2, 3].map((n) => (
                <li key={n} className="flex items-start gap-2.5 text-sm font-medium text-foreground">
                  <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t(`landing_hero_preview_insight${n}`)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── GEO pain points Presora fixes ─────────────────────────── */}
        <section id="geo-pain" className="scroll-mt-28 border-t border-border/30 bg-background px-4 py-16 sm:py-24">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
            <div>
              <h2 className="mb-4 text-balance font-display text-3xl text-foreground sm:text-4xl">{t('landing_pain_title')}</h2>
              <p className="max-w-md leading-relaxed text-muted-foreground">{t('landing_pain_desc')}</p>
            </div>
            <ul className="divide-y divide-border">
              {[1, 2, 3, 4].map((n) => (
                <li key={n} className="py-6 first:pt-0 last:pb-0">
                  <h3 className="mb-1.5 text-lg font-semibold text-foreground">{t(`landing_pain${n}_title`)}</h3>
                  <p className="leading-relaxed text-muted-foreground">{t(`landing_pain${n}_desc`)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── How it works: a real sequence, so the numbers stay ────── */}
        <section className="border-t border-border/30 bg-card/30 px-4 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-10 font-display text-3xl text-foreground sm:text-4xl">{t('landing_how_title')}</h2>
            <ol className="grid gap-8 md:grid-cols-3 md:gap-10">
              {[1, 2, 3].map((n) => (
                <li key={n} className="border-t-2 border-primary pt-5">
                  <h3 className="mb-2 flex gap-2.5 text-lg font-semibold text-foreground">
                    <span aria-hidden="true" className="tabular-nums text-muted-foreground">{n}.</span>
                    {t(`landing_how_step${n}_lead`)}
                  </h3>
                  <p className="leading-relaxed text-muted-foreground">{t(`landing_how_step${n}_desc`)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

      {/* ── Reputation Guard: from a report to continuous protection ─ */}
      <section id="reputation-guard" className="scroll-mt-28 border-t border-border/30 bg-background px-4 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-3 max-w-2xl text-balance font-display text-3xl text-foreground sm:text-4xl">
            {t('landing_guard_title')} {t('landing_guard_title_highlight')}
          </h2>
          <p className="mb-10 max-w-2xl leading-relaxed text-muted-foreground">{t('landing_guard_description')}</p>
          <SignalTimeline />
        </div>
      </section>

      {/* ── Pricing ──────────────────────────────────────────────────
          The landing page had no pricing at all — a visitor had to guess
          whether the product even had plans. Cards come from @/lib/plans so
          these prices can't drift from /pricing or from Stripe checkout.
          Every CTA goes to /register: nobody is signed in here, and the
          checkout on /pricing requires a session anyway. */}
      <section id="pricing" className="py-16 px-4 border-t border-border/30 scroll-mt-28 sm:py-20">
        <div className="max-w-6xl mx-auto">
          <div
            className="text-center mb-8"
          >
            <h2 className="text-3xl sm:text-4xl font-display text-foreground">
              {t('landing_pricing_title')}
            </h2>
            <p className="text-muted-foreground text-sm mt-3 max-w-lg mx-auto">
              {t('landing_pricing_description')}
            </p>
          </div>

          <div className="mb-8 flex justify-center">
            <div className="inline-flex items-center rounded-xl border border-[hsl(var(--glass-border))] bg-muted/50 p-1">
              <button
                type="button"
                onClick={() => setPricingAudience('individual')}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${pricingAudience === 'individual' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                aria-pressed={pricingAudience === 'individual'}
              >
                <UserRound className="h-4 w-4" /> {t('landing_pricing_individual')}
              </button>
              <button
                type="button"
                onClick={() => setPricingAudience('team')}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${pricingAudience === 'team' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                aria-pressed={pricingAudience === 'team'}
              >
                <UsersRound className="h-4 w-4" /> {t('landing_pricing_team')}
              </button>
            </div>
          </div>

          <div>
            <PricingCards
              plans={pricingAudience === 'individual'
                ? PLANS.filter((plan) => ['free', 'starter', 'solo'].includes(plan.id))
                : PLANS.filter((plan) => ['starter', 'growth', 'enterprise'].includes(plan.id))}
              billingCycle={billingCycle}
              onCycleChange={setBillingCycle}
              onPlanSelect={(planId, _cycle, creditCode) => {
                const params = new URLSearchParams({ plan: planId });
                if (creditCode) params.set('credit_code', creditCode);
                navigate(`/register?${params.toString()}`);
              }}
              showBillingToggle
              showComparisonTable={false}
              className="[&_.rounded-2xl]:border-border [&_.rounded-2xl]:bg-card [&_.rounded-2xl]:shadow-none [&_.rounded-2xl:hover]:shadow-none [&_.pricing-card-muted]:bg-card/70"
            />
          </div>

          <p className="text-center text-xs text-muted-foreground mt-6">
            {t('landing_pricing_cancel')}{' '}
            <Link to="/pricing" className="text-primary underline underline-offset-2">
              {t('landing_pricing_compare')}
            </Link>
          </p>
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────────────────── */}
      <section id="faq" className="scroll-mt-28 border-t border-border/30 bg-card/30 px-4 py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="mb-3 text-balance font-display text-3xl text-foreground sm:text-4xl">
              {t('landing_faq_title')}
            </h2>
            <p className="leading-relaxed text-muted-foreground">{t('landing_faq_description')}</p>
            <p className="mt-6 text-muted-foreground">
              {t('landing_faq_contact_prefix')}{' '}
              <Link
                to="/contact"
                className="font-medium text-foreground underline decoration-muted-foreground/50 underline-offset-4 transition-colors hover:decoration-foreground"
              >
                {t('landing_faq_contact')}
              </Link>
            </p>
          </div>

          <Accordion type="single" collapsible defaultValue="q1" className="w-full border-t border-border">
            {homeFaq.map((item, idx) => (
              <AccordionItem key={idx} value={`q${idx + 1}`} className="border-border">
                <AccordionTrigger className="gap-6 rounded-sm py-5 text-left text-lg font-semibold text-foreground decoration-muted-foreground/50 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="max-w-[65ch] pb-6 text-base leading-relaxed text-muted-foreground">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* ── Final action: the hero's answer, with the brand left blank ─ */}
      <section className="border-t border-border/30 bg-background px-4 py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 rounded-2xl border border-border bg-card p-6 sm:p-12 lg:grid-cols-2 lg:gap-16 lg:p-16">
          <div>
            <h2 className="mb-4 text-balance text-3xl font-bold leading-[1.1] tracking-tight text-foreground sm:text-5xl">
              {t('landing_final_title')}
            </h2>
            <p className="mb-8 text-muted-foreground sm:text-lg">{t('landing_final_description')}</p>
            <Link to="/register" className={`${primaryCta} w-full sm:w-auto`}>
              {t('landing_nav_trial')}
            </Link>
          </div>
          <UnfinishedAnswer />
        </div>
      </section>
      </main>

      <Footer subtleDividers />

      <CookiePanel privacyHref="/polityka-prywatnosci" termsHref="/regulamin" />
      <SalesChatWidget />
      </div>
    </div>
  );
};

export default Landing;
