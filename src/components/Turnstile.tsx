import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

const SITE_KEY = '0x4AAAAAAGUvXdQzxbBRT5eQ';
const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

type TurnstileApi = {
  render: (container: HTMLElement, options: {
    sitekey: string;
    callback: (token: string) => void;
    'expired-callback': () => void;
    'error-callback': () => void;
  }) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export type TurnstileHandle = { reset: () => void };

export const Turnstile = forwardRef<TurnstileHandle, { onToken: (token: string | null) => void }>(
  function Turnstile({ onToken }, ref) {
    const container = useRef<HTMLDivElement>(null);
    const widgetId = useRef<string | null>(null);
    const [error, setError] = useState(false);

    useImperativeHandle(ref, () => ({
      reset: () => {
        onToken(null);
        if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
      },
    }), [onToken]);

    useEffect(() => {
      let cancelled = false;
      const render = () => {
        if (cancelled || !container.current || !window.turnstile || widgetId.current) return;
        widgetId.current = window.turnstile.render(container.current, {
          sitekey: SITE_KEY,
          callback: (token) => { setError(false); onToken(token); },
          'expired-callback': () => onToken(null),
          'error-callback': () => { onToken(null); setError(true); },
        });
      };
      const onError = () => { if (!cancelled) setError(true); };
      let script = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_URL}"]`);
      if (!script) {
        script = document.createElement('script');
        script.src = SCRIPT_URL;
        script.async = true;
        document.head.appendChild(script);
      }
      script.addEventListener('load', render);
      script.addEventListener('error', onError);
      if (window.turnstile) render();

      return () => {
        cancelled = true;
        script.removeEventListener('load', render);
        script.removeEventListener('error', onError);
        if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
        widgetId.current = null;
        onToken(null);
      };
    }, [onToken]);

    return (
      <div>
        <div ref={container} />
        {error && <p role="alert" className="text-sm text-red-400">Security verification could not load. Please reload the page and try again.</p>}
      </div>
    );
  },
);
