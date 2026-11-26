export type PlanFeature =
  | 'profilePhoto'
  | 'brandKnowledge'
  | 'competitorComparison'
  | 'apiAccess'
  | 'webhooks'
  | 'clientBranding'
  | 'scheduledMonitoring';

export function normalizePlan(plan: string | null | undefined): string;
export function hasPlanFeature(plan: string | null | undefined, feature: PlanFeature): boolean;
