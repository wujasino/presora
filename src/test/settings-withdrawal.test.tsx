import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const m = vi.hoisted(() => ({
  user: { id: 'user-1', email: 'test@example.com', name: 'Test' },
  fetch: vi.fn(),
  token: vi.fn(),
}));
vi.mock('@/hooks/useAccountInfo', () => ({
  usePlan: () => ({ data: 'Solo' }), tierOf: () => 1, PLAN_LABELS: { Solo: 'Solo' },
  useSessionUser: () => ({ data: m.user, isLoading: false }), useAvatarUrl: () => ({ data: null }),
}));
vi.mock('@/lib/supabase', () => ({ supabase: {
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) }),
  auth: {
    getSession: async () => ({ data: { session: { access_token: 'test-token' } } }),
    getUser: async () => ({ data: { user: m.user } }),
  },
} }));
vi.mock('@/hooks/useTTS', () => ({
  loadVoicePrefs: () => ({ enabled: false }), saveVoicePrefs: vi.fn(), AVAILABLE_VOICES: [], fetchAvailableVoices: vi.fn(),
}));
vi.mock('@/lib/recaptcha', () => ({ getRecaptchaToken: m.token }));
import Settings from '@/pages/Settings';

const submitWithdrawal = async () => {
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><Settings /></MemoryRouter></QueryClientProvider>);
  fireEvent.click(await screen.findByRole('button', { name: 'Submit declaration' }));
  fireEvent.change(screen.getByLabelText(/Name of service/), { target: { value: 'Solo' } });
  fireEvent.change(screen.getByLabelText(/Contract date/), { target: { value: '2026-12-30' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send withdrawal declaration' }));
};
const sentBody = () => {
  const call = m.fetch.mock.calls.find(([url]) => url === '/.netlify/functions/contact');
  return JSON.parse(call?.[1].body);
};

describe('withdrawal declaration in Settings', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState({}, '', '/settings?tab=billing');
    m.token.mockReset();
    m.fetch.mockReset().mockResolvedValue({ ok: true, json: async () => ({ success: true }) });
    vi.stubGlobal('fetch', m.fetch);
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it('sends a reCAPTCHA token with the declaration', async () => {
    m.token.mockResolvedValue('token-1');
    await submitWithdrawal();
    expect(await screen.findByText('Declaration sent')).toBeInTheDocument();
    expect(m.token).toHaveBeenCalledWith('withdrawal');
    expect(sentBody()).toMatchObject({ subject: 'Odstapienie od umowy', recaptchaToken: 'token-1' });
  });

  it('still sends the declaration when reCAPTCHA is blocked', async () => {
    m.token.mockRejectedValue(new Error('blocked'));
    await submitWithdrawal();
    expect(await screen.findByText('Declaration sent')).toBeInTheDocument();
    expect(sentBody().recaptchaToken).toBeNull();
  });
});
