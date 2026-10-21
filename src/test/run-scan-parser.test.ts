import { afterEach, describe, expect, it, vi } from 'vitest';
import { GEMINI_MODELS, parseModelJson, runBrandScan, summariseFailures, validateModelResult } from '../../netlify/functions/_lib/runScan.js';

describe('scan provider response parsing', () => {
  const result = {
    authority: 71,
    sentiment: 68,
    recency: 64,
    mentions: 59,
    accuracy: 73,
    trustScore: 67,
    association: 'A useful brand',
  };

  it('accepts a raw JSON response', () => {
    expect(parseModelJson(JSON.stringify(result))).toEqual(result);
  });

  it('accepts JSON wrapped in prose and a markdown fence', () => {
    const response = `Here is the requested analysis:\n\`\`\`json\n${JSON.stringify(result)}\n\`\`\``;
    expect(parseModelJson(response)).toEqual(result);
  });

  it('still rejects a response with no valid JSON object', () => {
    expect(() => parseModelJson('Analysis unavailable')).toThrow('invalid JSON response');
  });

  it('accepts only complete 0–100 model scores and an association', () => {
    expect(validateModelResult(result)).toEqual(result);
    expect(() => validateModelResult({ ...result, authority: 101 }, 'GPT-4o')).toThrow('invalid authority score');
    expect(() => validateModelResult({ ...result, association: '' }, 'GPT-4o')).toThrow('missing brand association');
  });

  it('returns the model score while keeping the legacy confidence alias', async () => {
    vi.stubEnv('OPENROUTER_API_KEY', 'test-provider-key');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: JSON.stringify(result) } }] }),
    }));

    const scan = await runBrandScan({
      target: 'Example brand',
      models: [{ id: 'test/model', label: 'Test model' }],
      openrouterEnabled: true,
    });

    expect(scan.sources).toEqual([{
      model: 'Test model',
      sentiment: 'Positive',
      association: 'A useful brand',
      score: 67,
      confidence: 67,
    }]);
  });

  it('keeps the real provider error in diagnostics', () => {
    expect(summariseFailures([
      'Claude Opus: HTTP 401 — invalid x-api-key',
      'Claude Sonnet: HTTP 401 — invalid x-api-key',
    ])).toBe('2 models: HTTP 401 — invalid x-api-key');
  });

  it('uses currently supported Gemini fallback model ids', () => {
    expect(GEMINI_MODELS.map(({ id }) => id)).toEqual([
      'gemini-3.8-flash',
      'gemini-3.5-flash-lite',
    ]);
    expect(GEMINI_MODELS.some(({ id }) => id === 'gemini-3.5-pro')).toBe(false);
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
