import * as React from 'react';
import { cn } from "@/lib/utils";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Check, X, ChevronDown, Gauge, Building2, Loader2 } from "lucide-react";
import { useTranslation } from "@/lib/locale";

type BillingCycle = 'monthly' | 'yearly';

export interface PricingFeature {
  name: string;
  isIncluded: boolean;
}

export interface PricingTierCard {
  id: string;
  name: string;
  description: string;
  priceMonthly: string;
  priceYearly: string;
  periodMonthly: string;
  periodYearly: string;
  /** Real, enforced cap on distinct tracked brands (enforce_analysis_limit() DB trigger) — not a display-only number. */
  maxBrands: number;
  isPopular: boolean;
  /** Plan the user is already subscribed to — renders the CTA as inert instead of clickable. */
  isCurrent?: boolean;
  /** A Presora credit code can be entered in Stripe Checkout for this plan. */
  acceptsCreditCode?: boolean;
  buttonLabel: string;
  features: PricingFeature[];
}

interface PricingCardsProps extends React.HTMLAttributes<HTMLDivElement> {
  plans: PricingTierCard[];
  billingCycle: BillingCycle;
  onCycleChange: (cycle: BillingCycle) => void;
  onPlanSelect: (planId: string, cycle: BillingCycle, creditCode?: string) => void;
  loadingPlan?: string | null;
  /** Show the built-in monthly/yearly toggle above the cards. Off when the host
   *  page renders its own billing toggle (e.g. the pricing control bar). */
  showBillingToggle?: boolean;
  showComparisonTable?: boolean;
}

/* Features listed on a card before the rest is deferred to the comparison
   table. Five keeps every column a similar, scannable height. */
const MAX_VISIBLE_FEATURES = 5;

/** Splits "$374" into its currency prefix and number so a per-month figure can be derived. */
const monthlyEquivalent = (yearlyPrice: string) => {
  const match = yearlyPrice.match(/^(\D*)([\d.,]+)(.*)$/);
  if (!match) return null;
  const amount = Number(match[2].replace(/,/g, ''));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return `${match[1]}${Math.round(amount / 12)}${match[3]}`;
};

export const PricingCards: React.FC<PricingCardsProps> = ({
  plans,
  billingCycle,
  onCycleChange,
  onPlanSelect,
  loadingPlan,
  showBillingToggle = true,
  showComparisonTable = true,
  className,
  ...props
}) => {
  const { t } = useTranslation();
  const [showComparison, setShowComparison] = React.useState(false);
  const localizedPlans = plans.map((plan) => ({
    ...plan,
    name: t(`pricing_plan_${plan.id}_name`),
    description: t(`pricing_plan_${plan.id}_description`),
    buttonLabel: t(`pricing_plan_${plan.id}_button`),
    features: plan.features.map((feature, index) => ({
      ...feature,
      name: t(`pricing_plan_${plan.id}_feature_${index + 1}`),
    })),
  }));
  const allFeatures = Array.from(new Set(localizedPlans.flatMap(p => p.features.map(f => f.name))));
  const hasPopular = plans.some((plan) => plan.isPopular);

  return (
    <div className={cn("w-full", className)} {...props}>
      {showBillingToggle && (
        <div className="flex justify-center pb-10">
          <ToggleGroup
            type="single"
            value={billingCycle}
            onValueChange={(value) => {
              if (value === 'monthly' || value === 'yearly') onCycleChange(value);
            }}
            aria-label={t('billing_cycle_label')}
            className="gap-0 rounded-full border border-[hsl(var(--glass-border))] bg-muted/60 p-1"
          >
            <ToggleGroupItem
              value="monthly"
              aria-label={t('billing_cycle_monthly')}
              className="rounded-full px-6 py-2 text-sm font-medium text-muted-foreground transition-colors data-[state=on]:bg-foreground data-[state=on]:text-background"
            >
              {t('billing_cycle_monthly')}
            </ToggleGroupItem>
            <ToggleGroupItem
              value="yearly"
              aria-label={t('billing_cycle_yearly')}
              className="gap-2 rounded-full px-6 py-2 text-sm font-medium text-muted-foreground transition-colors data-[state=on]:bg-foreground data-[state=on]:text-background"
            >
              {t('billing_cycle_yearly')}
              <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-xs font-semibold leading-none text-emerald-800">
                {t('pricing_save_chip')}
              </span>
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      )}

      <div className={cn(
        plans.length >= 5 ? "flex flex-wrap justify-center gap-4" : "grid items-stretch gap-4",
        plans.length === 2 && "md:grid-cols-2",
        plans.length === 3 && "md:grid-cols-3",
        plans.length === 4 && "sm:grid-cols-2 lg:grid-cols-4"
      )}>
        {localizedPlans.map((plan, index) => {
          const isYearly = billingCycle === 'yearly';
          const currentPrice = isYearly ? plan.priceYearly : plan.priceMonthly;
          const currentPeriod = isYearly ? plan.periodYearly : plan.periodMonthly;
          const perMonth = isYearly && currentPeriod ? monthlyEquivalent(plan.priceYearly) : null;
          const isLoading = loadingPlan === plan.id;
          const prevName = index > 0 ? localizedPlans[index - 1].name : null;
          // Only what this tier *adds* — the card already promises
          // "Everything in <previous plan>", so inherited bullets are skipped.
          const inheritedNames = new Set(
            localizedPlans.slice(0, index).flatMap((p) => p.features.filter((f) => f.isIncluded).map((f) => f.name))
          );
          // features[0] is, by convention in src/lib/plans.ts, always the
          // plan's real usage quota — shown as a key fact, not a bullet.
          const quota = plan.features[0]?.name;
          const newInTier = plan.features
            .filter((f) => f.isIncluded && !inheritedNames.has(f.name))
            .filter((f) => f.name !== quota);
          const included = showComparisonTable ? newInTier.slice(0, MAX_VISIBLE_FEATURES) : newInTier;
          const hiddenCount = newInTier.length - included.length;
          const subline = !currentPeriod
            ? t('pricing_no_card')
            : perMonth
              ? t('pricing_billed_yearly').replace('{price}', perMonth)
              : t('pricing_billed_monthly');

          return (
            <div
              key={plan.id}
              className={cn(
                "relative flex",
                // With 5+ plans the cards wrap into rows of three; only the row holding the
                // "Most popular" ribbon needs the extra top space.
                (plans.length >= 5 ? plan.isPopular || index >= 3 : hasPopular) && "pt-9",
                plans.length >= 5 && "w-full sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.667rem)]"
              )}
            >
              {plan.isPopular && (
                <div className="absolute inset-x-0 top-0 flex h-12 items-start justify-center rounded-t-[1.75rem] bg-foreground pt-2 text-xs font-semibold tracking-wide text-background">
                  {t('pricing_most_popular')}
                </div>
              )}
              <div
                className={cn(
                  "relative flex w-full flex-col rounded-[1.75rem] border bg-card p-6 transition-shadow duration-300 hover:shadow-lg",
                  plan.isPopular ? "border-foreground shadow-lg" : "border-[hsl(var(--glass-border))] shadow-xs"
                )}
              >
                <h3 className="text-lg font-semibold text-foreground">{plan.name}</h3>

                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="font-display text-5xl font-semibold leading-none tracking-tight text-foreground">
                    {currentPrice === 'Free' ? t('pricing_price_free') : currentPrice}
                  </span>
                  {currentPeriod && (
                    <span className="text-sm font-medium text-muted-foreground">{t(isYearly ? 'tier_period_year' : 'tier_period_month')}</span>
                  )}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{subline}</p>

                <button
                  type="button"
                  onClick={() => onPlanSelect(plan.id, billingCycle)}
                  disabled={isLoading || plan.isCurrent}
                  className={cn(
                    "mt-5 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full text-sm font-semibold transition",
                    "disabled:cursor-not-allowed disabled:opacity-60",
                    plan.isCurrent
                      ? "bg-muted text-muted-foreground"
                      : plan.isPopular
                        ? "bg-foreground text-background hover:bg-foreground/90"
                        : "border border-foreground/20 bg-transparent text-foreground hover:border-foreground/50 hover:bg-foreground/5"
                  )}
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-label="Loading" />
                  ) : (
                    <>
                      {plan.isCurrent && <Check className="h-4 w-4" aria-hidden="true" />}
                      {plan.buttonLabel}
                    </>
                  )}
                </button>

                <p className={cn("mt-5 text-sm leading-relaxed text-muted-foreground", "md:min-h-[4.5rem]")}>{plan.description}</p>

                <ul className="mt-5 space-y-2.5 border-t border-[hsl(var(--glass-border))] pt-5 text-sm font-medium text-foreground">
                  {quota && (
                    <li className="flex items-start gap-2.5">
                      <Gauge className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      {quota}
                    </li>
                  )}
                  {plan.maxBrands > 0 && (
                    <li className="flex items-start gap-2.5">
                      <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      {plan.maxBrands === 1
                        ? t('pricing_track_one_brand')
                        : t('pricing_track_brands').replace('{count}', String(plan.maxBrands))}
                    </li>
                  )}
                </ul>

                <div className="mt-5 flex-1 border-t border-[hsl(var(--glass-border))] pt-5">
                  {prevName && (
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {t('pricing_everything_in').replace('{plan}', prevName)}
                    </p>
                  )}
                  <ul className="space-y-2.5">
                    {included.map((feature) => (
                      <li key={feature.name} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                        <span className="text-sm leading-snug text-foreground/90">{feature.name}</span>
                      </li>
                    ))}
                  </ul>
                  {hiddenCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowComparison(true)}
                      className="mt-3 text-left text-sm font-medium text-foreground underline-offset-4 hover:underline"
                    >
                      {t('pricing_more_features').replace('{count}', String(hiddenCount))}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Comparison table — desktop only, collapsed by default to keep the page short */}
      {showComparisonTable && allFeatures.length > 0 && (
        <div className="mt-10 hidden md:block">
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setShowComparison(v => !v)}
              aria-expanded={showComparison}
              className="inline-flex items-center gap-2 rounded-full border border-[hsl(var(--glass-border))] bg-card px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            >
              {showComparison ? t('pricing_hide_comparison') : t('pricing_compare_features')}
              <ChevronDown className={cn("h-4 w-4 transition-transform", showComparison && "rotate-180")} />
            </button>
          </div>

          {showComparison && (
            <div className="mt-6 overflow-x-auto rounded-2xl border border-[hsl(var(--glass-border))] bg-card shadow-xs">
              <table className="min-w-full divide-y divide-border/80">
                <thead>
                  <tr>
                    <th scope="col" className="min-w-[180px] px-5 py-4 text-left text-sm font-semibold text-foreground/80">
                      {t('pricing_feature')}
                    </th>
                    {localizedPlans.map((plan) => (
                      <th
                        key={`th-${plan.id}`}
                        scope="col"
                        className={cn(
                          "whitespace-nowrap px-5 py-4 text-center text-sm font-semibold text-foreground",
                          plan.isPopular && "bg-muted/60"
                        )}
                      >
                        {plan.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {allFeatures.map((featureName) => (
                    <tr key={featureName} className="transition-colors hover:bg-muted/30">
                      <td className="px-5 py-3 text-left text-sm font-medium text-foreground/90">
                        {featureName}
                      </td>
                      {localizedPlans.map((plan) => {
                        const feature = plan.features.find(f => f.name === featureName);
                        const isIncluded = feature?.isIncluded ?? false;
                        const Icon = isIncluded ? Check : X;
                        return (
                          <td
                            key={`${plan.id}-${featureName}`}
                            className={cn("px-5 py-3 text-center", plan.isPopular && "bg-muted/40")}
                          >
                            <Icon
                              className={cn("mx-auto h-4 w-4", isIncluded ? "text-emerald-600" : "text-muted-foreground/40")}
                              aria-hidden="true"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
