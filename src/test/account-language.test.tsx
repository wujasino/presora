import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  updateUser: vi.fn(),
  session: null as null | { user: { user_metadata: Record<string, unknown> } },
}));
vi.mock('@/lib/supabase', () => ({
  supabase: { auth: {
    updateUser: mocks.updateUser,
    onAuthStateChange: (callback: (event: string, session: unknown) => void) => {
      callback('INITIAL_SESSION', mocks.session);
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    },
  } },
}));
import { LocaleProvider } from '@/lib/locale';
import { useSyncAccountLanguage } from '@/hooks/useSyncAccountLanguage';

const Probe = () => { useSyncAccountLanguage(); return null; };

const visit = async (metadata: Record<string, unknown> | null, chosen?: string) => {
  mocks.session = metadata && { user: { user_metadata: metadata } };
  if (chosen) localStorage.setItem('bb_locale', chosen);
  const root = createRoot(document.createElement('div'));
  await act(async () => {
    root.render(<LocaleProvider><Probe /></LocaleProvider>);
  });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
  act(() => root.unmount());
};

describe('account language', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    mocks.updateUser.mockResolvedValue({ error: null });
  });

  it('saves the chosen language on an account that has none', async () => {
    await visit({}, 'pl');
    expect(mocks.updateUser).toHaveBeenCalledWith({ data: { app_language: 'pl' } });
    expect(mocks.updateUser).not.toHaveBeenCalledWith({ data: { app_language: 'en' } });
  });

  it('saves English when nothing was ever chosen', async () => {
    await visit({});
    expect(mocks.updateUser).toHaveBeenCalledWith({ data: { app_language: 'en' } });
  });

  it('keeps the saved language on a new device', async () => {
    await visit({ app_language: 'pl' });
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });

  it('follows a new choice, and does nothing when signed out or unchanged', async () => {
    await visit({ app_language: 'pl' }, 'en');
    expect(mocks.updateUser).toHaveBeenCalledWith({ data: { app_language: 'en' } });
    mocks.updateUser.mockClear();
    await visit({ app_language: 'en' }, 'en');
    await visit(null, 'pl');
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });
});
