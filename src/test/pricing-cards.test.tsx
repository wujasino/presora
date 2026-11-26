import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PricingCards } from '@/components/ui/pricing-cards';
import { PLANS } from '@/lib/plans';
import en from '@/lib/locales/en';
import pl from '@/lib/locales/pl';

vi.mock('@/lib/locale', () => ({
  useTranslation: () => ({ t: (key: string) => en[key] ?? key }),
}));

const renderCards = (showComparisonTable: boolean) => render(
  <PricingCards
    plans={PLANS}
    billingCycle="monthly"
    onCycleChange={vi.fn()}
    onPlanSelect={vi.fn()}
    showComparisonTable={showComparisonTable}
  />,
);

describe('pricing cards', () => {
  it('has a translation for each feature in both supported languages', () => {
    for (const plan of PLANS) {
      for (let index = 0; index < plan.features.length; index++) {
        const key = `pricing_plan_${plan.id}_feature_${index + 1}`;
        expect(en[key], key).toBeTruthy();
        expect(pl[key], key).toBeTruthy();
      }
    }
  });

  it('hides comparison controls on the home page and shows the remaining features', () => {
    renderCards(false);
    expect(screen.queryByRole('button', { name: /compare all features/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /\+\d+ more/i })).not.toBeInTheDocument();
    expect(screen.getByText('Dedicated account manager')).toBeInTheDocument();
  });

  it('keeps the comparison table available on the pricing page with correct photo access', () => {
    renderCards(true);
    fireEvent.click(screen.getByRole('button', { name: /compare all features/i }));
    const row = screen.getByRole('row', { name: /profile photo/i });
    const cells = within(row).getAllByRole('cell');
    expect(cells[1].querySelector('svg.lucide-x')).toBeInTheDocument();
    expect(cells[2].querySelector('svg.lucide-check')).toBeInTheDocument();
  });
});
