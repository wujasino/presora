import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { PLAN_LABELS, usePlan, useSessionUser } from '@/hooks/useAccountInfo';

const MODELS = [
  { name: 'GPT-4o', score: 75, tone: 'text-orange-700', bar: 'from-orange-500 to-amber-500' },
  { name: 'Claude 3.5', score: 60, tone: 'text-amber-700', bar: 'from-amber-500 to-yellow-500' },
  { name: 'Google Gemini', score: 92, tone: 'text-emerald-700', bar: 'bg-emerald-500' },
  { name: 'Perplexity AI', score: 34, tone: 'text-red-700', bar: 'bg-red-500' },
];

/**
 * Sidebar card replacing the old usage meter with an AI visibility health panel.
 */
export const CreditsUsageWidget = () => {
  const { data: sessionUser, isLoading: userLoading } = useSessionUser();
  const { data: plan = 'Free' } = usePlan();

  if (userLoading || !sessionUser?.email) return null;

  return (
    <div className="w-full max-w-[280px] rounded-xl border border-border bg-card/60 p-5 text-foreground">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-foreground">Kondycja w modelach AI</h3>
          <p className="text-xs text-muted-foreground">Udział i poprawność rekomendacji</p>
        </div>
        <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-mono text-muted-foreground">6/6 modeli</span>
      </div>

      <div className="space-y-4">
        {MODELS.map((model) => (
          <div key={model.name} className="group">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-muted-foreground transition-colors group-hover:text-foreground">{model.name}</span>
              <span className={`font-mono font-bold ${model.tone}`}>{model.score}/100</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full rounded-full ${model.bar}`}
                style={{ width: `${model.score}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 border-t border-border pt-4">
        <Link
          to="/settings?tab=billing"
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-secondary px-4 py-2 text-xs font-medium text-secondary-foreground transition-colors hover:bg-accent"
        >
          <svg className="h-3.5 w-3.5 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.253 8H18" />
          </svg>
          Wymuś pełny re-scan ekosystemu
        </Link>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3 text-[11px] text-muted-foreground">
        <span>
          Plan · <span className="font-medium text-foreground">{PLAN_LABELS[plan] ?? plan}</span>
        </span>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
      </div>
    </div>
  );
};

export default CreditsUsageWidget;
