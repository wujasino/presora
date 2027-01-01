import { useTranslation } from '@/lib/locale';

// Each marker starts at the left edge of its column. The curve is flat around
// those points, so the markers stay on the line at every width.
const STEPS = [
  { left: '0%', top: 26, mark: 'answer-mark-brand', quote: 'landing_signal_quote_right' },
  { left: '33.333%', top: 78, mark: 'answer-mark-error', quote: 'landing_answer_error' },
  { left: '66.667%', top: 30, mark: 'answer-mark-brand', quote: 'landing_signal_quote_right' },
];

/** Illustrative score over time, with the AI statement behind each turn. */
export const SignalTimeline = () => {
  const { t } = useTranslation();
  return (
    <div className="rounded-2xl border border-border bg-card p-6 sm:p-10">
      <figure>
        <figcaption className="text-sm text-muted-foreground">{t('landing_sample_result_label')}</figcaption>
        <div role="img" aria-label={t('landing_signal_chart')} className="relative mt-2 h-40 sm:h-52">
          <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true" className="h-full w-full">
            <path
              d="M0 26 H32 C75 26 90 20 120 26 C155 33 165 78 200 78 H232 C275 78 290 50 330 38 C358 30 380 30 400 30 H432 C490 30 540 24 600 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="text-primary"
            />
          </svg>
          {STEPS.map(({ left, top }, i) => (
            <span key={left} aria-hidden="true">
              <span
                style={{ left, top: `${top}%` }}
                className="absolute bottom-0 ml-4 border-l border-dashed border-muted-foreground/50"
              />
              <span
                style={{ left, top: `${top}%` }}
                className={`absolute flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border-4 border-card text-sm font-semibold tabular-nums ${i === 1 ? 'bg-red-700 text-white' : 'bg-primary text-primary-foreground'}`}
              >
                {i + 1}
              </span>
            </span>
          ))}
        </div>
      </figure>
      <ol className="grid gap-8 border-t border-border pt-6 md:grid-cols-3 md:gap-0">
        {STEPS.map(({ left, mark, quote }, i) => (
          <li key={left} className="md:pr-8">
            <p className="mb-5 text-lg leading-8 text-foreground md:min-h-16">
              <q>
                {t('landing_answer_brand')}{' '}
                <mark className={`answer-mark ${mark}`}>{t(quote)}</mark>
              </q>
            </p>
            <h3 className="mb-1.5 font-semibold text-foreground">
              <span className="md:hidden">{i + 1}. </span>
              {t(`landing_guard_card${i + 1}_title`)}
            </h3>
            <p className="text-pretty leading-relaxed text-muted-foreground">{t(`landing_guard_card${i + 1}_description`)}</p>
          </li>
        ))}
      </ol>
    </div>
  );
};
