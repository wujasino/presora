// Google requires the redirect_uri sent when exchanging the code (in
// GoogleCallback.tsx) to be byte-identical to the one sent here when
// starting the flow — a mismatch fails the exchange (previously
// GoogleCallback.tsx computed its own copy from window.location.origin
// alone, while this function preferred VITE_SITE_URL first; the two only
// coincidentally agreed before presora.app started redirecting to
// www.presora.app, which is what exposed the drift as real "Invalid
// redirect_uri" errors). Both call sites must use this one function.
export function getGoogleRedirectUri(): string {
  const origin = (import.meta.env.VITE_SITE_URL as string | undefined)?.trim() || window.location.origin;
  return `${origin.replace(/\/+$/, '')}/auth/google/callback`;
}

function randomUrlSafeString(length: number): string {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return btoa(String.fromCharCode(...array))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function generateCodeChallenge(verifier: string): Promise<string> {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const STATE_PREFIX = 'google-oauth:';
const STATE_MAX_AGE_MS = 10 * 60 * 1000;

export function consumeGoogleState(state: string | null): { codeVerifier: string; redirectUri: string; returnTo: string | null } {
  if (!state || !/^[A-Za-z0-9_-]{43}$/.test(state)) {
    throw new Error('Nieprawidłowa sesja logowania Google. Spróbuj ponownie.');
  }
  const key = STATE_PREFIX + state;
  const stored = sessionStorage.getItem(key);
  sessionStorage.removeItem(key);
  if (!stored) throw new Error('Sesja logowania Google wygasła. Spróbuj ponownie.');

  let data: unknown;
  try {
    data = JSON.parse(stored);
  } catch {
    throw new Error('Nieprawidłowa sesja logowania Google. Spróbuj ponownie.');
  }
  if (!data || typeof data !== 'object') throw new Error('Nieprawidłowa sesja logowania Google. Spróbuj ponownie.');
  const entry = data as Record<string, unknown>;
  if (typeof entry.codeVerifier !== 'string' || !/^[A-Za-z0-9_-]{86}$/.test(entry.codeVerifier) ||
      typeof entry.redirectUri !== 'string' || entry.redirectUri !== getGoogleRedirectUri() ||
      typeof entry.createdAt !== 'number' || Date.now() - entry.createdAt > STATE_MAX_AGE_MS ||
      entry.createdAt > Date.now() || (entry.returnTo !== null && typeof entry.returnTo !== 'string')) {
    throw new Error('Nieprawidłowa lub wygasła sesja logowania Google. Spróbuj ponownie.');
  }
  const returnTo = typeof entry.returnTo === 'string' &&
    (entry.returnTo === '/onboarding' || entry.returnTo.startsWith('/onboarding?')) &&
    new URL(entry.returnTo, window.location.origin).origin === window.location.origin
    ? entry.returnTo : null;
  return { codeVerifier: entry.codeVerifier, redirectUri: entry.redirectUri, returnTo };
}

export async function signInWithGoogle(returnTo?: string): Promise<void> {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

  if (!clientId) {
    throw new Error('VITE_GOOGLE_CLIENT_ID is not set');
  }

  const codeVerifier = randomUrlSafeString(64);
  const state = randomUrlSafeString(32);
  const codeChallenge = await generateCodeChallenge(codeVerifier);

  const redirectUri = getGoogleRedirectUri();
  const redirectOrigin = new URL(redirectUri).origin;
  const redirectsToCurrentOrigin = redirectOrigin === window.location.origin ||
    (window.location.origin === 'https://presora.app' && redirectOrigin === 'https://www.presora.app');
  if (!redirectsToCurrentOrigin) {
    throw new Error('Google sign-in redirect does not return to this site. Check VITE_SITE_URL.');
  }
  sessionStorage.setItem(STATE_PREFIX + state, JSON.stringify({
    codeVerifier, redirectUri, returnTo: returnTo ?? null, createdAt: Date.now(),
  }));

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
    state,
  });

  window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

export default signInWithGoogle;
