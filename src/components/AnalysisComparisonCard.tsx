import { AlertTriangle, CalendarClock } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AnalysisResult } from '@/types/analysis';

type PreviousScan = {
  trust_score: number;
  created_at: string;
  sources?: { model: string; score?: number; questionSetVersion?: string }[] | null;
};

const dateLabel = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

export const AnalysisComparisonCard = ({
  current,
  previous,
}: {
  current: AnalysisResult;
  previous: PreviousScan | null;
}) => {
  if (!previous) return null;
  const previousByModel = new Map((previous.sources ?? []).map((source) => [source.model, source]));
  const models = current.sources ?? [];
  const currentVersion = current.sources?.find((source) => source.questionSetVersion)?.questionSetVersion;
  const previousVersion = previous.sources?.find((source) => source.questionSetVersion)?.questionSetVersion;
  const sameQuestionSet = !currentVersion || !previousVersion || currentVersion === previousVersion;
  const missing = (previous.sources ?? [])
    .filter((source) => !models.some((currentSource) => currentSource.model === source.model))
    .map((source) => source.model);

  return (
    <section className="mb-5 rounded-xl border border-border bg-card/50 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Baseline comparison</h2>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Current scan vs {dateLabel(previous.created_at)} · {sameQuestionSet ? 'same question set' : 'question set changed'}.
          </p>
        </div>
        <CalendarClock className="w-4 h-4 text-muted-foreground shrink-0" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {models.map((source) => {
          const before = previousByModel.get(source.model)?.score;
          const delta = sameQuestionSet && typeof before === 'number' ? source.score - before : null;
          return (
            <div key={source.model} className="rounded-lg border border-border/60 bg-background/40 px-3 py-2">
              <p className="truncate text-[11px] text-muted-foreground">{source.model}</p>
              <p className="mt-1 text-sm font-data font-semibold text-foreground">
                {source.score}
                {delta !== null && (
                  <span className={cn('ml-1 text-[10px]', delta > 0 ? 'text-emerald-500' : delta < 0 ? 'text-red-500' : 'text-muted-foreground')}>
                    ({delta > 0 ? '+' : ''}{delta})
                  </span>
                )}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {delta === null ? 'not in baseline' : `before ${before}`}
              </p>
            </div>
          );
        })}
      </div>
      {missing.length > 0 && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/5 p-2.5 text-[11px] text-amber-700 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>No result returned for: {missing.join(', ')}.</span>
        </div>
      )}
      {!sameQuestionSet && (
        <p className="mt-3 text-[10px] text-amber-700 dark:text-amber-300">
          Per-model score deltas are hidden because the question-set versions differ.
        </p>
      )}
      <p className="mt-3 text-[10px] text-muted-foreground">
        A score change is an observed difference, not proof that an action caused it. Model-generated scores are not ground truth.
      </p>
    </section>
  );
};
