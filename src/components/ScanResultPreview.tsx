import { motion } from 'framer-motion';
import { Sparkles, TrendingUp, ShieldCheck, Smile, Target, AtSign, Clock, ArrowUpRight, Check, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/lib/locale';
import { SAMPLE_AUDIT } from '@/lib/sampleAudit';

const DIMENSION_ICONS = {
  authority: ShieldCheck,
  recency: Clock,
  sentiment: Smile,
  accuracy: Target,
  mentions: AtSign,
};

const SAMPLE = {
  ...SAMPLE_AUDIT,
  dimensions: SAMPLE_AUDIT.dimensions.map((dimension) => ({
    ...dimension,
    Icon: DIMENSION_ICONS[dimension.key],
  })),
};

const bandMeter = (s: number) => (s >= 70 ? 'bg-emerald-500' : s >= 50 ? 'bg-amber-500' : 'bg-red-500');
const bandText = (s: number) => (s >= 70 ? 'text-emerald-600 dark:text-emerald-400' : s >= 50 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400');

export const ScanResultPreview = () => {
  const { t } = useTranslation();

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.5 }}
      className="relative rounded-2xl border border-[hsl(var(--glass-border))] bg-card shadow-2xl shadow-black/10 overflow-hidden"
    >
      {/* Browser chrome */}
      <div className="relative flex items-center gap-3 px-4 sm:px-5 py-3 border-b border-[hsl(var(--glass-border))] bg-muted/40">
        <div className="flex items-center gap-1.5" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
        </div>
        <div className="mx-auto flex w-full max-w-sm items-center justify-center gap-2 rounded-lg border border-[hsl(var(--glass-border))] bg-background px-3 py-1 font-data text-[11px] text-muted-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          presora.app/audit/{SAMPLE.brand.toLowerCase()}
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
          <Sparkles className="w-3 h-3" /> {t('landing_sample_result_label')}
        </span>
      </div>

      <div className="px-5 sm:px-8 pt-6">
        <p className="text-sm text-muted-foreground">
          <span className="text-lg font-display text-foreground">{SAMPLE.brand}</span> {t('auditSuffix')}
        </p>
      </div>

      <div className="relative p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Score */}
        <div className="lg:col-span-4 flex flex-col items-center lg:items-start justify-center">
          <div className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-4">{t('landing_result_score')}</div>
          <div className="relative h-40 w-40">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden>
              <circle cx="60" cy="60" r="52" fill="none" strokeWidth="9" className="stroke-muted" />
              <motion.circle
                cx="60" cy="60" r="52" fill="none" strokeWidth="9" strokeLinecap="round"
                className="stroke-primary"
                strokeDasharray={2 * Math.PI * 52}
                initial={{ strokeDashoffset: 2 * Math.PI * 52 }}
                whileInView={{ strokeDashoffset: 2 * Math.PI * 52 * (1 - SAMPLE.score / 100) }}
                viewport={{ once: true }}
                transition={{ duration: 1, ease: 'easeOut' }}
              />
            </svg>
            <div className="absolute inset-0 flex items-baseline justify-center gap-0.5 pt-[52px] font-display">
              <span className="text-5xl font-medium text-foreground tabular-nums">{SAMPLE.score}</span>
              <span className="text-lg text-muted-foreground">%</span>
            </div>
          </div>
          <div className="mt-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] uppercase tracking-wider font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <TrendingUp className="w-3 h-3" /> {t('landing_result_strong')}
          </div>
          <p className="mt-4 text-sm text-muted-foreground leading-relaxed max-w-xs text-center lg:text-left">{t('landing_result_verdict')}</p>
        </div>

        {/* Dimensions */}
        <div className="lg:col-span-8 lg:border-l lg:border-[hsl(var(--glass-border))] lg:pl-8">
          <div className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-4">{t('landing_result_dimensions')}</div>
          <div className="space-y-4">
            {SAMPLE.dimensions.map(({ key, value, Icon }, i) => (
              <div key={key} className="flex items-center gap-4">
                <div className="flex items-center gap-2 w-32 shrink-0">
                  <Icon className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-foreground">{t(`landing_result_${key}`)}</span>
                </div>
                <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                  <motion.div
                    className={cn('h-full rounded-full', bandMeter(value))}
                    initial={{ width: 0 }}
                    whileInView={{ width: `${value}%` }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.2 + i * 0.08, duration: 0.7, ease: 'easeOut' }}
                  />
                </div>
                <span className={cn('w-10 text-right text-sm font-data font-semibold tabular-nums', bandText(value))}>{value}%</span>
              </div>
            ))}
          </div>

          {/* Model verdicts */}
          <div className="mt-6 flex flex-wrap gap-2">
            {SAMPLE.models.map((m) => (
              <span
                key={m.name}
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border',
                  m.positive
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                    : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20'
                )}
              >
                {m.positive ? <Check className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                <span className="text-foreground/80">{m.name}</span> {t(m.positive ? 'landing_result_recommends' : 'landing_result_neutral')}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Top action */}
      <div className="relative mx-5 sm:mx-8 mb-8 rounded-xl border border-primary/25 bg-primary/10 p-4 flex items-start gap-3">
        <div className="shrink-0 w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
          <ArrowUpRight className="w-4 h-4" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">{t('landing_result_action_title')}</p>
          <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">{t('landing_result_action')}</p>
        </div>
      </div>
    </motion.div>
  );
};

export default ScanResultPreview;
