import type { ComponentType } from 'react';
import { Sparkles } from 'lucide-react';
import { siClaude, siGooglegemini, siMeta, siMistralai, siPerplexity } from 'simple-icons';
import { MODEL_CATALOG } from '@/lib/models';

interface BrandIcon {
  path: string;
  hex: string;
}

const brandIcon = ({ path, hex }: BrandIcon): ComponentType<{ className?: string }> =>
  function Icon({ className }) {
    return (
      <svg viewBox="0 0 24 24" role="img" aria-hidden="true" className={className} fill={`#${hex}`}>
        <path d={path} />
      </svg>
    );
  };

// simple-icons ships no OpenAI mark, so GPT-4o falls back to a neutral glyph.
const GptIcon: ComponentType<{ className?: string }> = ({ className }) => (
  <Sparkles aria-hidden="true" className={className} />
);

const ICONS: Record<string, ComponentType<{ className?: string }>> = {
  'GPT-4o': GptIcon,
  Claude: brandIcon(siClaude),
  Gemini: brandIcon(siGooglegemini),
  Perplexity: brandIcon(siPerplexity),
  Mistral: brandIcon(siMistralai),
  'Llama 3': brandIcon(siMeta),
};

const Chip = ({ label }: { label: string }) => {
  const Icon = ICONS[label] ?? GptIcon;
  return (
    <span className="inline-flex shrink-0 items-center gap-2.5 rounded-full border border-[hsl(var(--glass-border))] bg-white px-4 py-2 text-sm font-medium text-foreground shadow-sm">
      <Icon className="h-5 w-5" />
      {label}
    </span>
  );
};

export const ModelMarquee = () => (
  <div
    className="model-marquee relative w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]"
    role="group"
    aria-label={MODEL_CATALOG.map((m) => m.label).join(', ')}
  >
    <div className="model-marquee-track flex w-max gap-3 py-1 pr-3">
      {[0, 1].map((copy) =>
        MODEL_CATALOG.map(({ id, label }) => (
          <div key={`${copy}-${id}`} aria-hidden={copy === 1 ? true : undefined}>
            <Chip label={label} />
          </div>
        )),
      )}
    </div>
  </div>
);
