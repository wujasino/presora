import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, Shield, HelpCircle, ShieldCheck, PenLine, Tag, Repeat, UserRound, UsersRound, AlertTriangle, EyeOff, FileText } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { SectionNav } from '@/components/SectionNav';
import { ScanResultPreview } from '@/components/ScanResultPreview';
import { CookiePanel } from '@/components/ui/cookie-banner-1';
import { SalesChatWidget } from '@/components/ui/sales-chat-widget';
import { ScrollProgressBar } from '@/components/ui/scroll-progress-bar';
import { PricingCards } from '@/components/ui/pricing-cards';
import { PLANS } from '@/lib/plans';
import { useTranslation } from '@/lib/locale';

/* ── Trust points ─────────────────────────────────────────────────── */
/* Verifiable facts about how the product actually works — not customer
   quotes. Presora doesn't have public case studies yet, and inventing
   testimonials to fill the space would be dishonest, so this trades a
   "social proof" slot for a "how this actually works" one instead. */
const TRUST_POINTS = [
  {
    Icon: Shield,
    titleKey: 'landing_trust1_title',
    descKey: 'landing_trust1_description',
    iconBg: 'bg-indigo-400/10 border-indigo-400/20 text-indigo-400',
  },
  {
    Icon: Eye,
    titleKey: 'landing_trust2_title',
    descKey: 'landing_trust2_description',
    iconBg: 'bg-primary/10 border-primary/20 text-primary',
  },
  {
    Icon: ShieldCheck,
    titleKey: 'landing_trust3_title',
    descKey: 'landing_trust3_description',
    iconBg: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500',
  },
];

const Landing = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [pricingAudience, setPricingAudience] = useState<'individual' | 'team'>('individual');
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
        <section id="landing-hero" className="relative isolate overflow-hidden bg-[#f7f5f0] px-4 pb-16 pt-28 text-slate-900 sm:pb-20 sm:pt-32">
          <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(124,103,238,0.12),transparent_68%)]" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -left-40 h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,rgba(196,157,95,0.12),transparent_68%)]" />
          <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="max-w-2xl"
            >
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white/80 px-3 py-1.5 text-xs font-semibold tracking-wide text-stone-700 shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                {t('landing_geo_badge')}
              </div>

              <h1 className="mb-6 text-4xl font-bold leading-[1.08] tracking-tight text-slate-950 sm:text-5xl lg:text-[3.6rem]" style={{ fontFamily: "'Inter', sans-serif" }}>
                {t('landing_geo_title_prefix')}{' '}
                <span className="text-primary">{t('landing_geo_title_highlight')}</span>
                {t('landing_geo_title_suffix')}
              </h1>

              <p className="mb-8 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
                {t('landing_geo_description')}
              </p>

              <div className="flex flex-col gap-3 sm:flex-row">
                <a
                  href="#sample-report"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/90"
                >
                  {t('landing_geo_cta_primary')}
                  <span aria-hidden="true">→</span>
                </a>
                <a
                  href="#pricing"
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-6 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-white"
                >
                  {t('landing_geo_cta_secondary')}
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-500 sm:text-sm">
                <span>{t('landing_hero_models_label')}</span>
                {['ChatGPT', 'Claude', 'Gemini', 'Perplexity'].map((model) => (
                  <span key={model} className="text-slate-700">{model}</span>
                ))}
              </div>
            </motion.div>

            <motion.aside
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12 }}
              aria-label={t('landing_hero_preview_title')}
              className="relative mx-auto w-full max-w-xl rounded-[1.75rem] border border-white/80 bg-white/90 p-5 shadow-[0_24px_80px_-32px_rgba(30,41,59,0.3)] backdrop-blur sm:p-7"
            >
              <div className="mb-7 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Eye className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">{t('landing_hero_preview_label')}</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">{t('landing_hero_preview_title')}</p>
                  </div>
                </div>
                <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-800 sm:inline-flex">
                  {t('landing_sample_result_label')}
                </span>
              </div>

              <div className="mb-6 rounded-2xl bg-slate-950 p-5 text-white">
                <p className="mb-4 text-xs font-medium text-slate-400">{t('landing_hero_preview_models')}</p>
                <div className="flex flex-wrap gap-2">
                  {['ChatGPT', 'Claude', 'Gemini', 'Perplexity'].map((model) => (
                    <span key={model} className="rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs font-medium text-slate-100">
                      {model}
                    </span>
                  ))}
                </div>
                <div className="mt-5 flex items-center gap-2" aria-hidden="true">
                  <span className="h-1.5 flex-1 rounded-full bg-primary" />
                  <span className="h-1.5 flex-1 rounded-full bg-violet-300" />
                  <span className="h-1.5 flex-1 rounded-full bg-indigo-200" />
                  <span className="h-1.5 flex-1 rounded-full bg-slate-600" />
                </div>
              </div>

              <div className="space-y-4">
                {[
                  { Icon: Eye, text: t('landing_hero_preview_insight1') },
                  { Icon: UsersRound, text: t('landing_hero_preview_insight2') },
                  { Icon: FileText, text: t('landing_hero_preview_insight3') },
                ].map(({ Icon, text }) => (
                  <div key={text} className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-700">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-medium text-slate-700">{text}</span>
                    <span className="ml-auto h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                  </div>
                ))}
              </div>
            </motion.aside>
          </div>
        </section>

        <section className="border-t border-slate-200 bg-[#f5f4f2] px-4 py-12 sm:px-6 sm:py-16">
          <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-3">
            {[
              {
                index: '01',
                title: t('landing_benefit1_title'),
                desc: t('landing_benefit1_desc'),
                accent: 'text-stone-700 border-stone-300 bg-stone-100',
              },
              {
                index: '02',
                title: t('landing_benefit2_title'),
                desc: t('landing_benefit2_desc'),
                accent: 'text-stone-600 border-stone-200 bg-stone-50',
              },
              {
                index: '03',
                title: t('landing_benefit3_title'),
                desc: t('landing_benefit3_desc'),
                accent: 'text-stone-800 border-stone-400 bg-stone-200',
              },
            ].map(({ index, title, desc, accent }) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="h-full rounded-2xl border border-slate-200 bg-white/85 p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-slate-300 hover:shadow-md sm:p-6"
              >
                <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl border font-bold ${accent}`}>
                  {index}
                </div>
                <h3 className="mb-2 text-xl font-semibold text-slate-900">{title}</h3>
                <p className="text-sm leading-relaxed text-slate-600">{desc}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ── GEO pain points Presora fixes ─────────────────────────── */}
        <section id="geo-pain" className="scroll-mt-28 border-t border-slate-200 bg-white px-4 py-14 sm:py-16">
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
                  className="h-full rounded-2xl border border-slate-200 bg-[#faf9f7] p-6 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md sm:p-7"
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

        <section className="border-t border-slate-200 bg-[#f7f5f0] px-4 py-14 sm:py-16">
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
                  className="h-full rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md sm:p-7"
                >
                  <div className="mb-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm border border-primary/20">
                    {index + 1}
                  </div>
                  <p className="mb-2 font-data text-[10px] uppercase tracking-wider text-primary">{step}</p>
                  <h3 className="mb-2 text-lg font-semibold text-foreground">{title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Sample report: what you get after a scan ──────────────── */}
        <section id="sample-report" className="py-16 px-4 scroll-mt-28">
          <div className="max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-8"
            >
              <span className="inline-block px-3 py-1 text-xs badge rounded-lg mb-4 font-data uppercase tracking-wider">
                {t('landing_sample_badge')}
              </span>
              <h2 className="text-3xl sm:text-4xl font-display text-foreground mb-3">
                {t('landing_sample_title')}
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                {t('landing_sample_description')}
              </p>
            </motion.div>

            <ScanResultPreview />
          </div>
        </section>


      {/* ── Reputation Guard: from a report to continuous protection ─ */}
      <section id="reputation-guard" className="py-16 px-4 border-t border-[hsl(var(--glass-border))] scroll-mt-28">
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
                className="glass-card p-7"
              >
                <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mb-2 font-data text-[10px] uppercase tracking-wider text-primary">{label}</p>
                <h3 className="mb-2 text-base font-semibold text-foreground">{title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{desc}</p>
              </motion.div>
            ))}
          </div>

        </div>
      </section>

      {/* ── Testimonials ──────────────────────────────────────────── */}
      <section className="py-12 px-4 border-t border-[hsl(var(--glass-border))]">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-8"
          >
            <h2 className="text-2xl sm:text-3xl font-display text-foreground">
              {t('landing_trust_heading')}
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {TRUST_POINTS.map((point, i) => (
              <motion.div
                key={point.titleKey}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="rounded-2xl border border-[hsl(var(--glass-border))] p-5 flex gap-4 bg-card/60"
              >
                <div className={`inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-xl border ${point.iconBg}`}>
                  <point.Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">{t(point.titleKey)}</h3>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{t(point.descKey)}</p>
                </div>
              </motion.div>
            ))}
          </div>

          <p className="text-center text-xs text-muted-foreground mt-6">
            <Link to="/status" className="hover:text-foreground transition-colors underline underline-offset-2">{t('landing_status_link')}</Link>
            {' · '}
            <Link to="/polityka-prywatnosci" className="hover:text-foreground transition-colors underline underline-offset-2">{t('landing_privacy_link')}</Link>
          </p>
        </div>
      </section>

      {/* ── Pricing ──────────────────────────────────────────────────
          The landing page had no pricing at all — a visitor had to guess
          whether the product even had plans. Cards come from @/lib/plans so
          these prices can't drift from /pricing or from Stripe checkout.
          Every CTA goes to /register: nobody is signed in here, and the
          checkout on /pricing requires a session anyway. */}
      <section id="pricing" className="bg-card/20 py-16 px-4 border-t border-[hsl(var(--glass-border))] scroll-mt-28">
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

          <div className="mb-10 flex justify-center">
            <div className="inline-flex items-center rounded-2xl border-2 border-border bg-card p-1.5 shadow-xs">
              <button
                type="button"
                onClick={() => setPricingAudience('individual')}
                className={`inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold transition-colors ${pricingAudience === 'individual' ? 'border-primary bg-primary text-primary-foreground shadow-xs' : 'border-transparent bg-transparent text-foreground hover:border-border hover:bg-muted'}`}
                aria-pressed={pricingAudience === 'individual'}
              >
                <UserRound className="h-4 w-4" /> {t('landing_pricing_individual')}
              </button>
              <button
                type="button"
                onClick={() => setPricingAudience('team')}
                className={`inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold transition-colors ${pricingAudience === 'team' ? 'border-primary bg-primary text-primary-foreground shadow-xs' : 'border-transparent bg-transparent text-foreground hover:border-border hover:bg-muted'}`}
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
      <section id="faq" className="scroll-mt-28 py-16 px-4">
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
            className="rounded-2xl border border-[hsl(var(--glass-border))] bg-card/40 backdrop-blur-xl divide-y divide-[hsl(var(--glass-border))] overflow-hidden"
          >
            <Accordion type="single" collapsible className="w-full">
              {homeFaq.map((item, idx) => (
                <AccordionItem
                  key={idx}
                  value={`q${idx + 1}`}
                  className="border-0 border-b border-[hsl(var(--glass-border))] last:border-b-0 px-6"
                >
                  <AccordionTrigger className="text-left text-sm sm:text-base font-medium text-foreground hover:no-underline py-5 [&>svg]:text-primary">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-5 pr-6">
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
      </main>

      <Footer />

      <CookiePanel privacyHref="/polityka-prywatnosci" termsHref="/regulamin" />
      <SalesChatWidget />
      </div>
    </div>
  );
};

export default Landing;
