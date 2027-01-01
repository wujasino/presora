import { useTranslation } from '@/lib/locale';

// Marker positions match the centres of the three columns below the chart.
const MARKERS = [
  { left: '16.667%', top: '25%' },
  { left: '50%', top: '80%' },
  { left: '83.333%', top: '30%' },
];

/** Illustrative score over time: steady, a drop, a recovery. */
export const SignalTimeline = () => {
  const { t } = useTranslation();
  return (
    <div>
      <figure>
        <div role="img" aria-label={t('landing_signal_chart')} className="relative h-44 border-b border-border sm:h-56">
          <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true" className="h-full w-full">
            <path
              d="M0 30 C40 22 65 27 100 25 C150 22 175 24 205 30 C245 38 255 80 300 80 C350 80 375 52 410 42 C445 32 470 31 500 30 C540 28 570 24 600 25"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="text-primary"
            />
          </svg>
          {MARKERS.map((position, i) => (
            <span
              key={position.left}
              aria-hidden="true"
              style={position}
              className={`absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-background text-sm font-semibold tabular-nums ${i === 1 ? 'bg-red-700 text-white' : 'bg-primary text-primary-foreground'}`}
            >
              {i + 1}
            </span>
          ))}
        </div>
        <figcaption className="mt-3 text-sm text-muted-foreground">{t('landing_sample_result_label')}</figcaption>
      </figure>
      <ol className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
        {[1, 2, 3].map((n) => (
          <li key={n} className="md:px-4 md:text-center">
            <h3 className="mb-2 text-lg font-semibold text-foreground">
              <span className="md:hidden">{n}. </span>
              {t(`landing_guard_card${n}_title`)}
            </h3>
            <p className="text-pretty leading-relaxed text-muted-foreground">{t(`landing_guard_card${n}_description`)}</p>
          </li>
        ))}
      </ol>
    </div>
  );
};
