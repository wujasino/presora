// Shared demo data keeps the landing workspace and report preview consistent.
export const SAMPLE_AUDIT = {
  brand: 'Tesla',
  score: 78,
  dimensions: [
    { key: 'authority', value: 84 },
    { key: 'recency', value: 88 },
    { key: 'sentiment', value: 72 },
    { key: 'accuracy', value: 66 },
    { key: 'mentions', value: 61 },
  ],
  models: [
    { name: 'GPT-4o', positive: true },
    { name: 'Claude', positive: true },
    { name: 'Gemini', positive: false },
  ],
} as const;
