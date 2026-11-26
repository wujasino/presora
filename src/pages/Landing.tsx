import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, Eye, HelpCircle, ShieldCheck, PenLine, Tag, Repeat, UserRound, UsersRound, AlertTriangle, EyeOff, FileText } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { SectionNav } from '@/components/SectionNav';
import { SAMPLE_AUDIT } from '@/lib/sampleAudit';
import { MODEL_CATALOG } from '@/lib/models';
import { ModelMarquee } from '@/components/ModelMarquee';
import { CookiePanel } from '@/components/ui/cookie-banner-1';
import { SalesChatWidget } from '@/components/ui/sales-chat-widget';
import { ScrollProgressBar } from '@/components/ui/scroll-progress-bar';
import { PricingCards } from '@/components/ui/pricing-cards';
import { PLANS } from '@/lib/plans';
import { useTranslation } from '@/lib/locale';
import { observeSections } from '@/lib/trackSection';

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
      {/* ── Hero ──────────────────────────────────────────────────── */}
        <section id="landing-hero" className="relative isolate overflow-hidden         bg-background px-4 pb-16 pt-28 text-foreground sm:pb-24 sm:pt-36">
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,hsl(var(--glass-border)/0.35)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--glass-border)/0.35)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_40%,transparent_100%)]" />
                  <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[-12rem] h-[34rem] w-[60rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(124,103,238,0.2),transparent_68%)]" />
          <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center gap-14">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="mx-auto flex max-w-3xl flex-col items-center text-center"
            >
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[hsl(var(--glass-border))] bg-card/80 px-3 py-1.5 text-xs font-semibold tracking-wide text-muted-foreground shadow-sm backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                {t('landing_geo_badge')}
              </div>

              <h1 className="mb-6 text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl" style={{ fontFamily: "'Inter', sans-serif" }}>
                {t('landing_geo_title_prefix')}{' '}
                <span className="text-primary">{t('landing_geo_title_highlight')}</span>
                {t('landing_geo_title_suffix')}
              </h1>

              <p className="mb-8 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
                {t('landing_geo_description')}
              </p>

              <div className="flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  to="/register"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/90"
                >
                  {t('landing_nav_signup')}
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[hsl(var(--glass-border))] bg-card/80 px-6 py-3 text-sm font-semibold text-foreground transition hover:bg-card"
                >
                  {t('landing_faq_contact')}
                </Link>
              </div>

              <div className="mt-8 flex w-full max-w-2xl flex-col items-center gap-3">
                <span className="text-xs font-medium text-muted-foreground sm:text-sm">{t('landing_hero_models_label')}</span>
                <ModelMarquee />
              </div>
            </motion.div>

            <motion.aside
              id="sample-report"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12 }}
              aria-label={t('landing_hero_preview_title')}
              className="relative mx-auto w-full max-w-3xl rounded-[1.75rem] border border-[hsl(var(--glass-border))] bg-white p-5 shadow-[0_32px_100px_-32px_rgba(124,103,238,0.25)] sm:p-7"
            >
              <div className="mb-7 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Eye className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em]                     text-muted-foreground">{t('landing_hero_preview_label')}</p>
                                        <p className="mt-1 text-sm font-semibold text-foreground">{t('landing_hero_preview_title')}</p>
                  </div>
                </div>
                <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-800 sm:inline-flex">
                  {t('landing_sample_result_label')}
                </span>
              </div>

              <div className="mb-6 rounded-2xl border border-[hsl(var(--glass-border))] bg-white p-5 text-foreground sm:p-6">
                <p className="mb-3 text-xs font-medium text-muted-foreground">{t('landing_hero_preview_models')}</p>
                <div className="flex flex-wrap gap-2">
                  {MODEL_CATALOG.map(({ label: model }) => (
                    <span key={model} className="inline-flex items-center gap-2 rounded-lg border border-[hsl(var(--glass-border))] bg-background/60 px-3 py-2 text-xs font-medium text-foreground">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                      {model}
                    </span>
                  ))}
                </div>

                <div className="mt-5 grid gap-6 border-t border-[hsl(var(--glass-border))] pt-5 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                  <div className="flex items-center gap-4">
                    <div className="relative h-24 w-24 shrink-0">
                      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
                        <circle cx="50" cy="50" r="43" fill="none" strokeWidth="7" className="stroke-muted" />
                        <circle
                          cx="50"
                          cy="50"
                          r="43"
                          fill="none"
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeDasharray={2 * Math.PI * 43}
                          strokeDashoffset={2 * Math.PI * 43 * (1 - SAMPLE_AUDIT.score / 100)}
                          className="stroke-primary"
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-3xl font-semibold tabular-nums">{SAMPLE_AUDIT.score}</span>
                        <span className="mt-2 text-xs text-muted-foreground">%</span>
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-primary">{t('landing_result_score')}</p>
                      <p className="mt-1 text-sm font-semibold text-emerald-600">{t('landing_result_strong')}</p>
                      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t('landing_result_verdict')}</p>
                    </div>
                  </div>

                  <div className="border-t border-[hsl(var(--glass-border))] pt-5 sm:border-l sm:border-t-0 sm:pt-0 sm:pl-6">
                    <p className="text-xs font-medium text-muted-foreground">{t('landing_result_dimensions')}</p>
                    <div className="mt-3 space-y-3">
                      {SAMPLE_AUDIT.dimensions.map(({ key, value }) => (
                        <div key={key} className="flex items-center gap-2.5">
                          <span className="w-20 shrink-0 truncate text-[11px] text-muted-foreground">{t(`landing_result_${key}`)}</span>
                          <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
                            <span
                              className="block h-full rounded-full bg-gradient-to-r from-primary to-primary/60"
                              style={{ width: `${value}%` }}
                            />
                          </div>
                          <span className="w-7 text-right font-data text-[11px] tabular-nums text-muted-foreground">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {[
                  { id: 'visibility', Icon: Eye, text: t('landing_hero_preview_insight1') },
                  { id: 'competitors', Icon: UsersRound, text: t('landing_hero_preview_insight2') },
                  { id: 'report', Icon: FileText, text: t('landing_hero_preview_insight3') },
                ].map(({ id, Icon, text }) => (
                  <div key={id} className="flex items-center gap-3 rounded-xl border border-[hsl(var(--glass-border))] bg-background/60 px-3 py-2.5 transition-colors hover:border-primary/20 hover:bg-primary/5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="flex-1 text-sm font-medium text-foreground">{text}</span>
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                ))}
              </div>
            </motion.aside>
          </div>
        </section>

        {/* ── GEO pain points Presora fixes ─────────────────────────── */}
        <section id="geo-pain" className="scroll-mt-28 border-t border-[hsl(var(--glass-border))] bg-background px-4 py-14 sm:py-16">
          <div className="max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-10"
            >
              <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs badge rounded-lg mb-4 font-data uppercase tracking-wider">
                {t('landing_pain_badge')}
              </span>
              <h2 className="text-3xl sm:text-4xl font-display text-foreground mb-3">
                {t('landing_pain_title')}
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                {t('landing_pain_desc')}
              </p>
            </motion.div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[
                { icon: EyeOff, title: t('landing_pain1_title'), desc: t('landing_pain1_desc') },
                { icon: UsersRound, title: t('landing_pain2_title'), desc: t('landing_pain2_desc') },
                { icon: AlertTriangle, title: t('landing_pain3_title'), desc: t('landing_pain3_desc') },
                { icon: FileText, title: t('landing_pain4_title'), desc: t('landing_pain4_desc') },
              ].map(({ icon: Icon, title, desc }, index) => (
                <motion.div
                  key={title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.08 }}
                  className="h-full rounded-2xl border border-[hsl(var(--glass-border))] bg-card p-6 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md sm:p-7"
                >
                  <div className="mb-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary border border-primary/20">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold text-foreground">{title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-[hsl(var(--glass-border))] bg-card/30 px-4 py-14 sm:py-16">
          <div className="max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-8"
            >
              <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs badge rounded-lg mb-4 font-data uppercase tracking-wider">
                <UsersRound className="w-3 h-3" /> {t('landing_how_badge')}
              </span>
              <h2 className="text-3xl sm:text-4xl font-display text-foreground mb-3">
                {t('landing_how_title')}
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                {
                  step: t('landing_how_step1_title'),
                  title: t('landing_how_step1_lead'),
                  desc: t('landing_how_step1_desc'),
                },
                {
                  step: t('landing_how_step2_title'),
                  title: t('landing_how_step2_lead'),
                  desc: t('landing_how_step2_desc'),
                },
                {
                  step: t('landing_how_step3_title'),
                  title: t('landing_how_step3_lead'),
                  desc: t('landing_how_step3_desc'),
                },
              ].map(({ step, title, desc }, index) => (
                <motion.div
                  key={step}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.08 }}
                  className="group relative h-full overflow-hidden rounded-2xl border border-[hsl(var(--glass-border))] bg-card p-7 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 sm:p-8"
                >
                  <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                  <div className="mb-8 flex items-center justify-between font-data text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    <span className="text-primary">{step}</span>
                    <span>0{index + 1} / 03</span>
                  </div>
                  <span aria-hidden className="mb-6 block font-display text-6xl font-light leading-none text-foreground/10">0{index + 1}</span>
                  <h3 className="mb-2 text-lg font-semibold text-foreground">{title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>


      {/* ── Reputation Guard: from a report to continuous protection ─ */}
      <section id="reputation-guard" className="bg-card/30 py-16 px-4 border-t border-[hsl(var(--glass-border))] scroll-mt-28 sm:py-20">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-10"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs badge rounded-lg mb-4 font-data uppercase tracking-wider">
              <ShieldCheck className="w-3 h-3" /> {t('landing_guard_badge')}
            </span>
            <h2 className="text-3xl sm:text-4xl font-display text-foreground mb-3">
              {t('landing_guard_title')}<br />{' '}
              <span className="text-primary">{t('landing_guard_title_highlight')}</span>
            </h2>
            <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
              {t('landing_guard_description')}
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                Icon: Repeat,
                label: t('landing_guard_card1_label'),
                title: t('landing_guard_card1_title'),
                desc: t('landing_guard_card1_description'),
              },
              {
                Icon: ShieldCheck,
                label: t('landing_guard_card2_label'),
                title: t('landing_guard_card2_title'),
                desc: t('landing_guard_card2_description'),
              },
              {
                Icon: PenLine,
                label: t('landing_guard_card3_label'),
                title: t('landing_guard_card3_title'),
                desc: t('landing_guard_card3_description'),
              },
            ].map(({ Icon, label, title, desc }, i) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="group relative overflow-hidden glass-card p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40"
              >
                <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                <div className="mb-8 flex items-center justify-between">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-data text-[10px] uppercase tracking-[0.2em] text-muted-foreground">0{i + 1} / 03</span>
                </div>
                <p className="mb-2 font-data text-[10px] uppercase tracking-wider text-primary">{label}</p>
                <h3 className="mb-2 text-base font-semibold text-foreground">{title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{desc}</p>
              </motion.div>
            ))}
          </div>

        </div>
      </section>

      {/* ── Pricing ──────────────────────────────────────────────────
          The landing page had no pricing at all — a visitor had to guess
          whether the product even had plans. Cards come from @/lib/plans so
          these prices can't drift from /pricing or from Stripe checkout.
          Every CTA goes to /register: nobody is signed in here, and the
          checkout on /pricing requires a session anyway. */}
      <section id="pricing" className="py-16 px-4 border-t border-[hsl(var(--glass-border))] scroll-mt-28 sm:py-20">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-4"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs badge rounded-lg mb-4 font-data uppercase tracking-wider">
              <Tag className="w-3 h-3" /> {t('landing_pricing_badge')}
            </span>
            <h2 className="text-3xl sm:text-4xl font-display text-foreground">
              {t('landing_pricing_title')}
            </h2>
            <p className="text-muted-foreground text-sm mt-3 max-w-lg mx-auto">
              {t('landing_pricing_description')}
            </p>
          </motion.div>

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

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
          >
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
          </motion.div>

          <p className="text-center text-xs text-muted-foreground mt-6">
            {t('landing_pricing_cancel')}{' '}
            <Link to="/pricing" className="text-primary underline underline-offset-2">
              {t('landing_pricing_compare')}
            </Link>
          </p>
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────────────────── */}
      <section id="faq" className="scroll-mt-28 bg-card/30 py-16 px-4 border-t border-[hsl(var(--glass-border))] sm:py-20">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-8"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs badge rounded-lg mb-4 font-data uppercase tracking-wider">
              <HelpCircle className="w-3 h-3" /> FAQ
            </span>
            <h2 className="text-3xl sm:text-4xl font-display text-foreground">
              {t('landing_faq_title')}
            </h2>
            <p className="text-muted-foreground text-sm mt-3 max-w-lg mx-auto">
              {t('landing_faq_description')}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl border border-[hsl(var(--glass-border))] bg-card overflow-hidden"
          >
            <Accordion type="single" collapsible className="w-full">
              {homeFaq.map((item, idx) => (
                <AccordionItem
                  key={idx}
                  value={`q${idx + 1}`}
                  className="border-0 border-b border-[hsl(var(--glass-border))] last:border-b-0 px-6 transition-colors data-[state=open]:bg-primary/5 sm:px-8"
                >
                  <AccordionTrigger className="gap-4 text-left text-sm sm:text-base font-medium text-foreground hover:no-underline py-5 [&>svg]:text-primary">
                    <span className="flex items-baseline gap-4">
                      <span aria-hidden className="font-data text-[10px] tracking-[0.2em] text-primary">{String(idx + 1).padStart(2, '0')}</span>
                      <span>{item.q}</span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-6 pl-9 pr-6">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </motion.div>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {t('landing_faq_contact_prefix')}{' '}<Link to="/contact" className="text-primary hover:underline">{t('landing_faq_contact')}</Link>.
          </p>
        </div>
      </section>
        <section className="border-t border-[hsl(var(--glass-border))] px-4 py-16 sm:py-20">
          <div className="relative mx-auto max-w-4xl overflow-hidden rounded-3xl border border-[hsl(var(--glass-border))] bg-card px-6 py-12 text-center shadow-sm sm:px-12">
            <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[-10rem] h-[22rem] w-[40rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(124,103,238,0.18),transparent_68%)]" />
            <h2 className="relative mb-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {t('landing_geo_title_prefix')}{' '}
              <span className="text-primary">{t('landing_geo_title_highlight')}</span>
              {t('landing_geo_title_suffix')}
            </h2>
            <Link
              to="/register"
              className="relative inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/90"
            >
              {t('landing_geo_cta_primary')}
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </main>

      <Footer />

      <CookiePanel privacyHref="/polityka-prywatnosci" termsHref="/regulamin" />
      <SalesChatWidget />
      </div>
    </div>
  );
};

export default Landing;
