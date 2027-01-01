import { normalizePlan } from '../../../shared/planEntitlements.js';

const PLAN_ANALYSIS_LIMITS = {
  free: 3,
  starter: 5,
  solo: 15,
  growth: 50,
  enterprise: 999999,
  agency: 999999,
};

export const getAnalysisLimit = (profile, now = new Date()) => {
  const plan = normalizePlan(profile?.plan || 'free');
  const limit = PLAN_ANALYSIS_LIMITS[plan] ?? PLAN_ANALYSIS_LIMITS.free;
  const resetAt = profile?.analyses_reset_at ? new Date(profile.analyses_reset_at) : null;
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const used = !resetAt || resetAt < monthStart
    ? 0
    : Math.max(0, Number(profile.analyses_this_month) || 0);

  return { limit, used, allowed: used < limit };
};
