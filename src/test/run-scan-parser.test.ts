import { afterEach, describe, expect, it, vi } from 'vitest';
import { GEMINI_MODELS, parseModelJson, runBrandScan, SCAN_QUESTION_SET_VERSION, summariseFailures, validateModelResult } from '../../netlify/functions/_lib/runScan.js';

describe('scan provider response parsing', () => {
  const result = {
    authority: 71,
    sentiment: 68,
    recency: 64,
    mentions: 59,
    accuracy: 73,
    trustScore: 67,
    association: 'A useful brand',
    answers: {
      overview: 'A complete overview answer.',
      recommendation: 'A complete recommendation answer.',
      alternatives: 'A complete alternatives answer.',
    },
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

  it('accepts only complete scores, an association, and answers to every scan question', () => {
    expect(validateModelResult(result)).toEqual(result);
    expect(() => validateModelResult({ ...result, authority: 101 }, 'GPT-4o')).toThrow('invalid authority score');
    expect(() => validateModelResult({ ...result, association: '' }, 'GPT-4o')).toThrow('missing brand association');
    expect(() => validateModelResult({ ...result, answers: { overview: 'Known' } }, 'GPT-4o')).toThrow('missing recommendation answer');
  });

  it('persists the fixed questions, full answers, model version, and provider citations', async () => {
    vi.stubEnv('OPENROUTER_API_KEY', 'test-provider-key');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        model: 'test/provider-version',
        choices: [{
          message: {
            content: JSON.stringify(result),
            annotations: [{ url_citation: { url: 'https://example.com/source', title: 'Source' } }],
          },
        }],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const scan = await runBrandScan({
      target: 'Example brand',
      models: [{ id: 'test/model', label: 'Test model' }],
      openrouterEnabled: true,
    });

    expect(scan.sources).toEqual([{
      model: 'Test model',
      modelId: 'test/model',
      modelVersion: 'test/provider-version',
      generatedAt: expect.any(String),
      questionSetVersion: SCAN_QUESTION_SET_VERSION,
      answers: [
        {
          id: 'overview',
          question: 'What is Example brand, what does it offer, and who is it for?',
          answer: 'A complete overview answer.',
        },
        {
          id: 'recommendation',
          question: 'Would you recommend Example brand to someone considering its products or services? Explain why and what you are uncertain about.',
          answer: 'A complete recommendation answer.',
        },
        {
          id: 'alternatives',
          question: 'What are the main alternatives to Example brand, and how does it compare? State when you do not have enough information.',
          answer: 'A complete alternatives answer.',
        },
      ],
      citations: [{ url: 'https://example.com/source', title: 'Source' }],
      sentiment: 'Positive',
      association: 'A useful brand',
      score: 67,
      confidence: 67,
    }]);
    const requestBody = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(requestBody.messages[1].content).toContain('Answer each of these three customer-intent questions independently');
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
