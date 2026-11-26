const PLAN_FEATURES = {
  profilePhoto: ['starter', 'solo', 'growth', 'business', 'enterprise', 'agency'],
  brandKnowledge: ['solo', 'growth', 'business', 'enterprise', 'agency'],
  competitorComparison: ['growth', 'business', 'enterprise', 'agency'],
  apiAccess: ['growth', 'business', 'enterprise', 'agency'],
  webhooks: [],
  clientBranding: ['enterprise', 'agency'],
  scheduledMonitoring: ['enterprise', 'agency'],
};

const PLAN_ALIASES = {
  business: 'growth',
};

export const normalizePlan = (plan) => {
  const normalized = String(plan ?? 'free').trim().toLowerCase();
  return PLAN_ALIASES[normalized] ?? normalized;
};

/**
 * Entitlements are shared by the browser and Netlify Functions. Unknown or
 * missing plans intentionally receive no paid features.
 */
export const hasPlanFeature = (plan, feature) => {
  const allowedPlans = PLAN_FEATURES[feature];
  return Array.isArray(allowedPlans) && allowedPlans.includes(normalizePlan(plan));
};
