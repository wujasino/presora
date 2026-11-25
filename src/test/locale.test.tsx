import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { LocaleProvider, useTranslation } from '@/lib/locale';

// Exercises the code-split locale loader: English ships statically, every other
// language is fetched via dynamic import() on selection, with English fallback
// for keys the active dictionary is missing. Uses react-dom directly so no extra
// testing-library dependency is required.

let setLocaleRef: (l: 'en' | 'pl') => void;

const Probe = () => {
  const { t, setLocale, locale } = useTranslation();
  setLocaleRef = setLocale as typeof setLocaleRef;
  return (
    <div>
      <span id="locale">{locale}</span>
      <span id="home">{t('home')}</span>
      <span id="analyze">{t('analyze')}</span>
    </div>
  );
};

const flush = () => new Promise(r => setTimeout(r, 0));

async function mount() {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(<LocaleProvider><Probe /></LocaleProvider>);
  });
  const text = (id: string) => container.querySelector('#' + id)?.textContent;
  return {
    container,
    text,
    async setLocale(l: 'en' | 'pl') {
      await act(async () => { setLocaleRef(l); });
    },
    // Poll across microtask/macrotask ticks until the lazily imported dict lands.
    async waitForText(id: string, expected: string) {
      for (let i = 0; i < 50 && text(id) !== expected; i++) {
        await act(async () => { await flush(); });
      }
      return text(id);
    },
    unmount() { act(() => root.unmount()); container.remove(); },
  };
}

describe('LocaleProvider lazy locale loading', () => {
  beforeEach(() => { localStorage.clear(); });

  it('renders English synchronously on first paint', async () => {
    const app = await mount();
    expect(app.text('locale')).toBe('en');
    expect(app.text('home')).toBe('Home');
    app.unmount();
  });

  it('dynamically loads a non-default locale on selection', async () => {
    const app = await mount();
    await app.setLocale('pl');
    expect(await app.waitForText('locale', 'pl')).toBe('pl');
    expect(await app.waitForText('home', 'Strona')).toBe('Strona');
    app.unmount();
  });

  it('falls back to English when a previously supported locale is stored', async () => {
    localStorage.setItem('bb_locale', 'de');
    const app = await mount();
    expect(app.text('locale')).toBe('en');
    expect(app.text('home')).toBe('Home');
    app.unmount();
  });

  it('persists the selected locale to localStorage', async () => {
    const app = await mount();
    await app.setLocale('pl');
    expect(localStorage.getItem('bb_locale')).toBe('pl');
    await app.waitForText('locale', 'pl');
    expect(document.documentElement.lang).toBe('pl');
    app.unmount();
  });

  it('keeps the visible content in place without smooth-scrolling the page', async () => {
    const app = await mount();
    const anchor = app.container.querySelector('#home');
    expect(anchor).not.toBeNull();

    const originalScrollBehavior = document.documentElement.style.scrollBehavior;
    const originalElementFromPoint = Object.getOwnPropertyDescriptor(document, 'elementFromPoint');
    document.documentElement.style.scrollBehavior = 'smooth';
    Object.defineProperty(document, 'elementFromPoint', {
      configurable: true,
      value: () => anchor,
    });

    const rect = (top: number): DOMRect => ({
      x: 0,
      y: top,
      width: 10,
      height: 10,
      top,
      right: 10,
      bottom: top + 10,
      left: 0,
      toJSON: () => ({}),
    });
    const getBoundingClientRect = vi.spyOn(anchor!, 'getBoundingClientRect')
      .mockReturnValueOnce(rect(100))
      .mockReturnValueOnce(rect(140));
    const scrollBehaviors: string[] = [];
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {
      scrollBehaviors.push(document.documentElement.style.scrollBehavior);
    });

    try {
      await app.setLocale('pl');
      expect(await app.waitForText('locale', 'pl')).toBe('pl');
      expect(scrollBy).toHaveBeenCalledOnce();
      expect(scrollBehaviors).toEqual(['auto']);
      expect(document.documentElement.style.scrollBehavior).toBe('smooth');
    } finally {
      app.unmount();
      vi.restoreAllMocks();
      document.documentElement.style.scrollBehavior = originalScrollBehavior;
      if (originalElementFromPoint) {
        Object.defineProperty(document, 'elementFromPoint', originalElementFromPoint);
      } else {
        Reflect.deleteProperty(document, 'elementFromPoint');
      }
    }
    expect(getBoundingClientRect).toHaveBeenCalledTimes(2);
  });
});
