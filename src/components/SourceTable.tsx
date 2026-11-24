import { motion } from 'framer-motion';
import { Quote } from 'lucide-react';
import { useTranslation } from '@/lib/locale';
import { SourceResult } from '@/types/analysis';

interface SourceTableProps {
  sources: SourceResult[];
}

const sentimentClass = (sentiment: string) =>
  sentiment === 'Positive' ? 'bg-emerald-500/10 text-emerald-400' :
  sentiment === 'Negative' ? 'bg-red-500/10 text-red-400' :
  'bg-muted text-muted-foreground';

/**
 * The evidence behind every score above — what each model actually said
 * about the brand. This is the landing page's single strongest claim
 * ("raw model answers behind every metric", the one row competitors don't
 * have a checkmark for), so it can't read as a generic locked data table
 * buried at the bottom of the page.
 *
 * A plain <table> hid the association column entirely on mobile
 * (`hidden sm:table-cell`) — exactly the column that carries the quote,
 * gone on the one surface most people open a shared link on. Stacked cards
 * below `sm` keep every field visible instead of hiding one.
 */
export const SourceTable = ({ sources }: SourceTableProps) => {
  const { t } = useTranslation();
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className="glass-card overflow-hidden"
    >
      <div className="p-4 pb-0 sm:p-6 sm:pb-0 flex items-start gap-2">
        <Quote className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-semibold text-foreground">Model responses and observations</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Each model receives the same three customer-intent questions. Scores are model self-assessments, not independent fact checks.
          </p>
        </div>
      </div>

      <div className="divide-y divide-[hsl(45,100%,50%,0.05)] mt-4">
        {sources.map((row) => (
          <div key={row.modelId || row.model} className="p-4 sm:px-6">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="font-data text-primary text-sm">{row.model}</span>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`px-2 py-0.5 rounded text-xs ${sentimentClass(row.sentiment)}`}>
                  {t(`sentiment_${String(row.sentiment || '').toLowerCase()}`) || row.sentiment}
                </span>
                <span className="text-xs font-data text-muted-foreground">{row.score}%</span>
              </div>
            </div>
            {(row.modelVersion || row.generatedAt) && (
              <p className="text-[11px] text-muted-foreground/70">
                {row.modelVersion && <>Model: {row.modelVersion}</>}
                {row.modelVersion && row.generatedAt && ' · '}
                {row.generatedAt && <>Generated: {new Date(row.generatedAt).toLocaleString()}</>}
              </p>
            )}
            {row.association && (
              <p className="mt-2 text-sm text-foreground/80 leading-relaxed">
                <span className="font-medium">Model summary: </span>{row.association}
              </p>
            )}
            {row.answers && row.answers.length > 0 && (
              <details className="mt-3 rounded-lg border border-border/60 bg-background/30 p-3">
                <summary className="cursor-pointer text-xs font-medium text-foreground">
                  View the {row.answers.length} full model responses
                </summary>
                <div className="mt-3 space-y-4">
                  {row.answers.map((answer) => (
                    <section key={answer.id}>
                      <h4 className="text-xs font-semibold text-foreground">{answer.question}</h4>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{answer.answer}</p>
                    </section>
                  ))}
                  {row.citations && row.citations.length > 0 && (
                    <section>
                      <h4 className="text-xs font-semibold text-foreground">Provider citations</h4>
                      <ul className="mt-1 space-y-1">
                        {row.citations.map((citation) => (
                          <li key={citation.url}>
                            <a className="text-xs text-primary underline-offset-2 hover:underline" href={citation.url} target="_blank" rel="noopener noreferrer">
                              {citation.title}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                  {row.questionSetVersion && (
                    <p className="text-[11px] text-muted-foreground/70">Question set version {row.questionSetVersion}</p>
                  )}
                </div>
              </details>
            )}
          </div>
        ))}
      </div>
    </motion.div>
  );
};
