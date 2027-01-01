import { useTranslation } from '@/lib/locale';

/** The hero's question again, with the recommended brand left blank. Decorative. */
export const UnfinishedAnswer = () => {
  const { t } = useTranslation();
  return (
    <div aria-hidden="true">
      <p className="mb-6 ml-auto w-fit max-w-[90%] rounded-2xl bg-muted px-4 py-3 text-sm text-foreground">
        {t('landing_answer_question')}
      </p>
      <p className="text-xl leading-10 text-foreground sm:text-2xl sm:leading-[3rem]">
        {t('landing_answer_part1')}{' '}
        <span className="answer-mark answer-mark-brand answer-blank" />
      </p>
    </div>
  );
};
