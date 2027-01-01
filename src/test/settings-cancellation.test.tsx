import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const m = vi.hoisted(() => ({
  user: { id: 'user-1', email: 'test@example.com', name: 'Test' },
  fetch: vi.fn(),
}));
vi.mock('@/hooks/useAccountInfo', () => ({
  usePlan: () => ({ data: 'Solo' }), tierOf: () => 1, PLAN_LABELS: { Solo: 'Solo' },
  useSessionUser: () => ({ data: m.user, isLoading: false }), useAvatarUrl: () => ({ data: null }),
}));
vi.mock('@/lib/supabase', () => ({ supabase: {
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: {
    subscription_status: 'trialing', stripe_subscription_id: 'sub-1', cancel_at_period_end: false,
    current_period_end: '2026-11-21T10:00:00Z',
  } }) }) }) }),
  auth: { getSession: async () => ({ data: { session: { access_token: 'test-token' } } }) },
} }));
vi.mock('@/hooks/useTTS', () => ({
  loadVoicePrefs: () => ({ enabled: false }), saveVoicePrefs: vi.fn(), AVAILABLE_VOICES: [], fetchAvailableVoices: vi.fn(),
}));
import { LocaleProvider } from '@/lib/locale';
import Settings from '@/pages/Settings';

describe('subscription cancellation in Settings', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState({}, '', '/settings?tab=billing');
    m.fetch.mockReset().mockImplementation(async (url: string) => ({
      ok: true,
      json: async () => url.includes('manage-subscription')
        ? { ok: true, status: 'active', cancel_at_period_end: true, current_period_end: '2026-11-21T10:00:00Z' }
        : { subscribed: false },
    }));
    vi.stubGlobal('fetch', m.fetch);
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it('lets a trial subscriber confirm cancellation and see the saved outcome', async () => {
    render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><LocaleProvider><Settings /></LocaleProvider></MemoryRouter></QueryClientProvider>);
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel subscription' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Automatic renewal will stop');
    expect(m.fetch.mock.calls.some(([url]) => url.includes('manage-subscription'))).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Confirm cancellation' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Automatic renewal is off'));
    expect(m.fetch).toHaveBeenCalledWith('/.netlify/functions/manage-subscription', expect.objectContaining({ body: '{"action":"cancel"}' }));
    expect(screen.queryByRole('button', { name: 'Cancel subscription' })).toBeNull();
    expect(screen.getByText(/Access continues until/)).toBeInTheDocument();
  });

  it('keeps the dialog open and shows an error if Stripe rejects cancellation', async () => {
    m.fetch.mockImplementation(async (url: string) => ({ ok: !url.includes('manage-subscription'), json: async () => ({ error: 'Billing is unavailable' }) }));
    render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><LocaleProvider><Settings /></LocaleProvider></MemoryRouter></QueryClientProvider>);
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel subscription' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm cancellation' }));
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveTextContent('Billing is unavailable'));
    expect(screen.queryByRole('status')).toBeNull();
  });
});
