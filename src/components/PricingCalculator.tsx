import { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { USD } from '@/lib/plans';

type BillingCycle = 'monthly' | 'yearly';

interface Tier {
  id: string;
  name: string;
  analyses: number;
  brands: number;
  monthly: number;
  yearly: number;
}

const usd = (v: string) => Number(v.replace(/[^0-9.]/g, '')) || 0;

// Limits mirror PLANS in plans.ts (analyses per month, maxBrands).
const TIERS: Tier[] = [
  { id: 'starter', name: 'Starter', analyses: 5, brands: 1, monthly: usd(USD.starter_monthly), yearly: usd(USD.starter_yearly) },
  { id: 'solo', name: 'Solo', analyses: 15, brands: 2, monthly: usd(USD.solo_monthly), yearly: usd(USD.solo_yearly) },
  { id: 'growth', name: 'Business', analyses: 50, brands: 5, monthly: usd(USD.growth_monthly), yearly: usd(USD.growth_yearly) },
  { id: 'enterprise', name: 'Agency', analyses: Infinity, brands: 25, monthly: usd(USD.enterprise_monthly), yearly: usd(USD.enterprise_yearly) },
];

interface Props {
  billingCycle: BillingCycle;
  onSelect: (planId: string) => void;
}

export function PricingCalculator({ billingCycle, onSelect }: Props) {
  const [analyses, setAnalyses] = useState(10);
  const [brands, setBrands] = useState(1);

  const tier = useMemo(
    () => TIERS.find(t => t.analyses >= analyses && t.brands >= brands) ?? null,
    [analyses, brands],
  );

  const perMonth = tier ? (billingCycle === 'yearly' ? tier.yearly / 12 : tier.monthly) : 0;

  return (
    <section className="mt-12 max-w-4xl mx-auto rounded-[1.75rem] border border-border bg-white p-6 sm:p-8">
      <div className="flex items-center gap-2 mb-1">
        <Calculator className="w-5 h-5 text-primary" />
        <h2 className="text-xl font-display text-foreground">Estimate your cost</h2>
      </div>
      <p className="text-sm text-muted-foreground mb-6">
        Tell us how much you expect to use Presora and we'll pick the cheapest plan that covers it.
      </p>

      <div className="grid gap-8 md:grid-cols-[1fr_auto_1fr] md:items-center">
        <div className="space-y-6">
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <label className="text-sm font-medium text-foreground">Analyses per month</label>
              <span className="text-sm font-semibold tabular-nums">{analyses}</span>
            </div>
            <Slider min={1} max={100} step={1} value={[analyses]} onValueChange={([v]) => setAnalyses(v)} aria-label="Analyses per month" />
          </div>
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <label className="text-sm font-medium text-foreground">Brands to track</label>
              <span className="text-sm font-semibold tabular-nums">{brands}</span>
            </div>
            <Slider min={1} max={25} step={1} value={[brands]} onValueChange={([v]) => setBrands(v)} aria-label="Brands to track" />
          </div>
        </div>

        <div className="hidden md:block w-px self-stretch bg-border" />

        <div className="rounded-2xl bg-muted/40 p-5 text-center">
          {tier ? (
            <>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Recommended plan</p>
              <p className="text-2xl font-display text-foreground mt-1">{tier.name}</p>
              <p className="mt-2 text-4xl font-display tabular-nums">
                ${perMonth.toFixed(billingCycle === 'yearly' ? 2 : 0)}
                <span className="text-sm text-muted-foreground font-sans">/mo</span>
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {billingCycle === 'yearly' ? `$${tier.yearly} billed yearly` : 'Billed monthly'}
              </p>
              <Button className="w-full mt-4 rounded-full" onClick={() => onSelect(tier.id)}>
                Choose {tier.name}
              </Button>
            </>
          ) : (
            <>
              <p className="text-sm text-foreground font-medium">That's beyond our standard plans.</p>
              <p className="text-xs text-muted-foreground mt-1">Over 25 brands? Contact us for a custom quote.</p>
              <Button asChild variant="outline" className="w-full mt-4 rounded-full">
                <a href="/contact">Contact us</a>
              </Button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
