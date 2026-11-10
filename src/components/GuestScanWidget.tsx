import { useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, Lock, ShieldCheck, Smile, Target, AtSign, Clock, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandScanInput } from '@/components/BrandScanInput';
import { useBrewing } from '@/hooks/useBrewing';
import { useTranslation } from '@/lib/locale';
import { bandOf, BAND_STYLE } from '@/lib/dimensionBands';
import { cn } from '@/lib/utils';

// Same key/label/icon mapping as HomeHub.tsx's DIMENSIONS and
// ScanResultPreview.tsx's sample — kept identical here so the real result
// reads as the same product as the sample report shown lower on the page.
const DIMENSIONS = [
  { key: 'authority', labelKey: 'landing_result_authority', Icon: ShieldCheck },
  { key: 'sentiment', labelKey: 'landing_result_sentiment', Icon: Smile },
  { key: 'accuracy', labelKey: 'landing_result_accuracy', Icon: Target },
  { key: 'mentions', labelKey: 'landing_result_mentions', Icon: AtSign },
  { key: 'recency', labelKey: 'landing_result_recency', Icon: Clock },
] as const;

// Which single dimension stays visible in the teaser (matches the
// requested "1 of 5 indicators" — the other four plus the aggregate trust
// score stay blurred; unlocking the rest means creating an account, not
// giving an email). Authority is a stable, generally-flattering-looking
// metric to lead with.
const TEASER_VISIBLE_KEY = 'authority';

/**
 * Inline "instant free scan" widget for the Landing hero — runs a real scan
 * without navigating away, then teases the full 5-dimension result and
 * routes straight to account creation (not an email-gate form) to unlock
 * it. Real result, gated display — not a fabricated teaser number; the
 * brand name is carried through to /register so Onboarding doesn't ask the
 * visitor to retype it.
 *
 * This intentionally does NOT touch /brand-visibility's own guest flow
 * (Dashboard.tsx), which still shows a full result up to the per-IP guest
 * limit — that page is reachable directly from several other places
 * (About, Agencies, Onboarding, the app's own nav) and unifying it with
 * this gate is a separate, larger change.
 */
export const GuestScanWidget = ({ className }: { className?: string }) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { status, progress, result, error, guestLimitReached, scansDisabled, providerUnavailable, startBrewing, reset } = useBrewing();
  const [email, setEmail] = useState('');
  const [emailSent, setEmailSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (status === 'idle' || status === 'error') {
    return (
      <div className={className}>
        <BrandScanInput
          placeholder={t('guest_scan_input_placeholder')}
          suggestions={['Tesla', 'Apple', 'Nike']}
          submitLabel={t('guest_scan_input_submit')}
          onSubmit={startBrewing}
        />
        {guestLimitReached && (
          <p className="mt-3 text-sm text-center text-muted-foreground">
            {t('guest_scan_limit')} <Link to="/register" className="text-primary hover:underline font-medium">{t('guest_scan_create_account')}</Link>
          </p>
        )}
        {scansDisabled && (
          <p className="mt-3 text-sm text-center text-muted-foreground">{t('guest_scan_paused')}</p>
        )}
        {providerUnavailable && (
          <p className="mt-3 text-sm text-center text-muted-foreground">{t('guest_scan_unavailable')}</p>
        )}
        {error && !guestLimitReached && !scansDisabled && !providerUnavailable && (
          <p className="mt-3 text-sm text-center text-muted-foreground">{t('guest_scan_failed')} <button onClick={reset} className="text-primary hover:underline font-medium">{t('guest_scan_retry')}</button></p>
        )}
      </div>
    );
  }

  if (status === 'brewing' || status === 'loading') {
    // Real progress from useBrewing's simulated ramp, just relabeled at each
    // threshold so the wait reads as concrete steps instead of one static
    // sentence — not a separate fake timer, still driven by the same
    // progress value the actual fetch resolves against.
    const stepLabel =
      progress < 40 ? t('guest_scan_step_connect')
      : progress < 80 ? t('guest_scan_step_analyze')
      : t('guest_scan_step_finish');
    return (
      <div className={cn('rounded-2xl border border-[hsl(var(--glass-border))] bg-card/70 backdrop-blur-xl p-6 text-center', className)}>
        <Loader2 className="w-6 h-6 mx-auto text-primary animate-spin mb-3" />
        <p className="text-sm text-foreground font-medium">{stepLabel}</p>
        <div className="mt-3 h-1.5 max-w-xs mx-auto rounded-full bg-muted overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-primary"
            animate={{ width: `${progress}%` }}
            transition={{ ease: 'easeOut' }}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{t('guest_scan_duration')}</p>
      </div>
    );
  }

  if (status === 'completed' && result) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn('relative rounded-2xl border border-[hsl(var(--glass-border))] bg-card/70 backdrop-blur-xl shadow-xl shadow-primary/5 overflow-hidden text-left', className)}
      >
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 pt-5 pb-4 border-b border-[hsl(var(--glass-border))]">
          <span className="text-sm text-muted-foreground truncate">
            <span className="text-foreground font-medium">{result.brandName}</span> / {t('guest_scan_result_title')}
          </span>
        </div>

        <div className="p-5 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
            {/* Trust score — blurred; unlocked by creating an account, not by an email form */}
            <div className="flex flex-col items-center sm:items-start justify-center sm:col-span-2 sm:flex-row sm:items-baseline sm:gap-6 pb-3 border-b border-[hsl(var(--glass-border))]">
              <div className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground shrink-0">{t('guest_scan_trust_score')}</div>
              <div className="flex items-baseline gap-1 font-display blur-md select-none">
                <span className="text-4xl font-light text-primary tabular-nums">{result.trustScore}</span>
                <span className="text-lg text-primary/60">%</span>
              </div>
            </div>

            {DIMENSIONS.map(({ key, labelKey, Icon }) => {
              const value = result.dimensions[key];
              const isVisible = key === TEASER_VISIBLE_KEY;
              const band = bandOf(value);
              return (
                <div key={key} className="flex items-center gap-3">
                  <div className="flex items-center gap-2 w-24 shrink-0">
                    <Icon className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="text-xs font-medium text-foreground">{t(labelKey)}</span>
                  </div>
                  <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className={cn('h-full rounded-full', BAND_STYLE[band].meter, !isVisible && 'blur-xs')}
                      style={{ width: `${value}%` }}
                    />
                  </div>
                  {isVisible ? (
                    <span className={cn('w-9 text-right text-xs font-data font-semibold tabular-nums', BAND_STYLE[band].text)}>{value}%</span>
                  ) : (
                    <Lock className="w-3 h-3 text-muted-foreground shrink-0" />
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-5 pt-5 border-t border-[hsl(var(--glass-border))] flex flex-col sm:flex-row items-center justify-between gap-3">
            {emailSent ? (
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-2">
                <p className="text-xs text-sm text-foreground font-medium">
                  {t('guest_scan_email_sent').replace('{email}', email)}
                </p>
                <button
                  onClick={() => navigate(`/register?brand=${encodeURIComponent(result.brandName)}`)}
                  className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-medium"
                >
                  {t('guest_scan_or_register')} <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 w-full sm:w-auto">
                <p className="text-xs text-muted-foreground sm:text-center">
                  {t('guest_scan_audit_ready').replace('{brand}', result.brandName)}
                </p>
                <div className="flex items-center gap-2 w-full sm:w-auto max-w-xs sm:max-w-none">
                  <input
                    type="email"
                    placeholder={t('guest_scan_email_placeholder')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="flex-1 rounded-xl border border-[hsl(var(--glass-border))] bg-card/80 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors"
                  />
                  <button
                    onClick={async () => {
                      if (!email.trim()) return;
                      setSubmitting(true);
                      setSubmitError(null);
                      try {
                        const res = await fetch('/.netlify/functions/capture-guest-email', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            email: email.trim(),
                            brand_name: result.brandName,
                          }),
                        });
                        const data = await res.json();
                        if (!res.ok) throw new Error(data?.error || 'Could not save email.');
                        setEmailSent(true);
                      } catch (err) {
                        console.error('Guest scan email capture failed:', err);
                        setSubmitError(t('guest_scan_email_error'));
                      } finally {
                        setSubmitting(false);
                      }
                    }}
                    disabled={!email.trim() || submitting}
                    className="inline-flex items-center gap-1.5 bg-primary text-primary-foreground px-4 py-2.5 rounded-xl text-sm font-semibold shadow-md shadow-primary/30 hover:shadow-lg disabled:opacity-60 disabled:pointer-events-none transition-all whitespace-nowrap shrink-0"
                  >
                    {submitting ? t('guest_scan_sending') : t('guest_scan_unlock_btn')} <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {submitError && (
                  <p className="text-xs text-destructive text-center w-full">
                    {submitError}
                  </p>
                )}
                <button
                  onClick={() => navigate(`/register?brand=${encodeURIComponent(result.brandName)}`)}
                  className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-medium sm:ml-auto"
                >
                  {t('guest_scan_create_account')} <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    );
  }

  return null;
};

export default GuestScanWidget;
