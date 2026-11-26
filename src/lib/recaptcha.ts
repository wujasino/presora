// reCAPTCHA v3 — invisible, no user interaction. Loads Google's script once
// (lazily, only when a form that needs it actually mounts) and exposes a
// single getRecaptchaToken(action) that resolves a fresh token per call, as
// Google requires — tokens are single-use and expire after ~2 minutes.
//
// Guards specific abuse-prone public forms (contact and forgot-password) —
// the same class of targeted abuse the rate limits already
// in these functions address, not a defense against raw traffic floods
// (that's an infrastructure-layer concern, not something a browser widget
// can stop).
const SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY as string | undefined;
const TIMEOUT_MS = 10_000;

let loadPromise: Promise<void> | null = null;

const loadScript = (): Promise<void> => {
  if (loadPromise) return loadPromise;
  loadPromise = new Promise<void>((resolve, reject) => {
    if (!SITE_KEY) {
      reject(new Error('VITE_RECAPTCHA_SITE_KEY is not configured'));
      return;
    }
    if (document.querySelector('script[data-recaptcha-v3]')) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = `https://www.google.com/recaptcha/api.js?render=${SITE_KEY}`;
    script.async = true;
    script.dataset.recaptchaV3 = 'true';
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error('Failed to load reCAPTCHA'));
    };
    document.head.appendChild(script);
  }).catch(error => {
    loadPromise = null;
    throw error;
  });
  return loadPromise;
};

/**
 * Resolves a fresh reCAPTCHA v3 token for the given action name (must match
 * what the verifying function passes to Google's siteverify call, or the
 * action-mismatch check there rejects a legitimate token).
 *
 * The backend decides what an absent token means when no site key is configured.
 * A configured but broken provider is reported rather than leaving the form pending.
 */
export const getRecaptchaToken = async (action: string): Promise<string | null> => {
  if (!SITE_KEY) return null;
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout>;
  try {
    return await new Promise<string>((resolve, reject) => {
      timer = setTimeout(() => {
        timedOut = true;
        reject(new Error('reCAPTCHA timed out'));
      }, TIMEOUT_MS);
      loadScript().then(() => {
        if (timedOut) return;
        window.grecaptcha.ready(() => {
          if (timedOut) return;
          try {
            window.grecaptcha.execute(SITE_KEY, { action }).then(resolve, reject);
          } catch (error) {
            reject(error);
          }
        });
      }).catch(reject);
    });
  } catch (error) {
    console.error('reCAPTCHA failed:', error);
    throw new Error('Security verification failed. Please try again or contact support.');
  } finally {
    clearTimeout(timer);
  }
};

declare global {
  interface Window {
    grecaptcha: {
      ready: (cb: () => void) => void;
      execute: (siteKey: string, options: { action: string }) => Promise<string>;
    };
  }
}
