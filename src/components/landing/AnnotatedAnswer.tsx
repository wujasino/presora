import { useTranslation } from '@/lib/locale';

const Ref = ({ n }: { n: number }) => (
  <sup aria-hidden="true" className="ml-0.5 text-xs font-semibold tabular-nums">{n}</sup>
);

/**
 * The product in one picture: an AI answer with the passages Presora would flag.
 * Brand names are deliberately generic so the example can't be read as a real result.
 */
export const AnnotatedAnswer = () => {
  const { t } = useTranslation();
  const notes = [
    { mark: 'answer-mark-rival', text: t('landing_answer_note1') },
    { mark: 'answer-mark-brand', text: t('landing_answer_note2') },
    { mark: 'answer-mark-error', text: t('landing_answer_note3') },
  ];

  return (
    <figure className="rounded-2xl border border-border bg-card p-6 sm:p-8">
      <figcaption className="mb-5 text-sm text-muted-foreground">{t('landing_answer_label')}</figcaption>
      <p className="mb-5 ml-auto w-fit max-w-[90%] rounded-2xl bg-muted px-4 py-3 text-sm text-foreground">
        {t('landing_answer_question')}
      </p>
      <p className="text-lg leading-9 text-foreground sm:text-xl sm:leading-10">
        {t('landing_answer_part1')}{' '}
        <mark className="answer-mark answer-mark-rival">{t('landing_answer_competitor')}<Ref n={1} /></mark>
        {t('landing_answer_part2')}{' '}
        <mark className="answer-mark answer-mark-brand">{t('landing_answer_brand')}<Ref n={2} /></mark>{' '}
        {t('landing_answer_part3')}{' '}
        <mark className="answer-mark answer-mark-error">{t('landing_answer_error')}<Ref n={3} /></mark>
        {t('landing_answer_part4')}
      </p>
      <div className="mt-6 border-t border-border pt-5">
        <p className="mb-3 text-sm font-semibold text-foreground">{t('landing_answer_notes')}</p>
        <ol className="space-y-2.5">
          {notes.map(({ mark, text }, i) => (
            <li key={mark} className="flex items-start gap-3 text-sm leading-6 text-foreground">
              <span aria-hidden="true" className={`answer-note ${mark}`}>{i + 1}</span>
              {text}
            </li>
          ))}
        </ol>
      </div>
    </figure>
  );
};
