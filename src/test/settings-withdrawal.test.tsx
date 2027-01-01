import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) }),
  auth: { getSession: async () => ({ data: { session: { access_token: 'test-token' } } }) },
} }));
vi.mock('@/hooks/useTTS', () => ({
  loadVoicePrefs: () => ({ enabled: false }), saveVoicePrefs: vi.fn(), AVAILABLE_VOICES: [], fetchAvailableVoices: vi.fn(),
}));
import { LocaleProvider } from '@/lib/locale';
import Settings from '@/pages/Settings';

const submitWithdrawal = async () => {
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><LocaleProvider><Settings /></LocaleProvider></MemoryRouter></QueryClientProvider>);
  fireEvent.click(await screen.findByRole('button', { name: 'Submit declaration' }));
  fireEvent.change(screen.getByLabelText(/Name of service/), { target: { value: 'Solo' } });
  fireEvent.change(screen.getByLabelText(/Contract date/), { target: { value: '2026-12-30' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send withdrawal declaration' }));
};
const respond = (ok: boolean, body: object) =>
  m.fetch.mockImplementation(async (url: string) => url.includes('/withdrawal')
    ? { ok, json: async () => body }
    : { ok: true, json: async () => ({}) });

describe('withdrawal declaration in Settings', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState({}, '', '/settings?tab=billing');
    m.fetch.mockReset();
    vi.stubGlobal('fetch', m.fetch);
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it('sends the declaration with the session and confirms the emailed copy', async () => {
    respond(true, { success: true, confirmationSent: true });
    await submitWithdrawal();
    expect(await screen.findByText(/We emailed you a copy/)).toBeInTheDocument();
    expect(m.fetch).toHaveBeenCalledWith('/.netlify/functions/withdrawal', expect.objectContaining({
      headers: expect.objectContaining({ Authorization: 'Bearer test-token' }),
      body: JSON.stringify({ service: 'Solo', contractDate: '2026-12-30' }),
    }));
  });

  it('does not claim a copy was emailed when it was not', async () => {
    respond(true, { success: true, confirmationSent: false });
    await submitWithdrawal();
    expect(await screen.findByText(/could not email you a copy/)).toBeInTheDocument();
    expect(screen.queryByText(/We emailed you a copy/)).toBeNull();
  });

  it('shows the reason when the server rejects the declaration', async () => {
    respond(false, { error: 'Could not save your declaration. Please try again.' });
    await submitWithdrawal();
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save your declaration');
    expect(screen.queryByText('Declaration sent')).toBeNull();
  });
});
