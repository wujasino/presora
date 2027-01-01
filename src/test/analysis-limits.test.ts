import { describe, expect, it } from 'vitest';
import { getAnalysisLimit } from '../../netlify/functions/_lib/analysisLimits.js';

describe('monthly analysis allowance', () => {
  const now = new Date('2026-10-21T10:00:00.000Z');

  it('blocks a free account at the configured monthly limit', () => {
    expect(getAnalysisLimit({
      plan: 'free',
      analyses_this_month: 3,
      analyses_reset_at: '2026-10-01T00:00:00.000Z',
    }, now)).toEqual({ limit: 3, used: 3, allowed: false });
  });

  it('allows the next scan when the prior month counter is stale', () => {
    expect(getAnalysisLimit({
      plan: 'solo',
      analyses_this_month: 15,
      analyses_reset_at: '2026-09-30T23:59:59.000Z',
    }, now)).toEqual({ limit: 15, used: 0, allowed: true });
  });

  it('uses the plan-specific limit for paid plans', () => {
    expect(getAnalysisLimit({
      plan: 'growth',
      analyses_this_month: 49,
      analyses_reset_at: '2026-10-01T00:00:00.000Z',
    }, now)).toEqual({ limit: 50, used: 49, allowed: true });
  });

  it('gives the business alias the same limit as growth', () => {
    expect(getAnalysisLimit({
      plan: 'business',
      analyses_this_month: 49,
      analyses_reset_at: '2026-10-01T00:00:00.000Z',
    }, now)).toEqual({ limit: 50, used: 49, allowed: true });
  });

  it('fails closed to the free allowance for an unknown plan', () => {
    expect(getAnalysisLimit({
      plan: 'unexpected',
      analyses_this_month: 3,
      analyses_reset_at: '2026-10-01T00:00:00.000Z',
    }, now)).toEqual({ limit: 3, used: 3, allowed: false });
  });
});
