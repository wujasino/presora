import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { consumeGoogleState, getGoogleRedirectUri } from '@/lib/googleAuth';
import { handler } from '../../netlify/functions/google-token-exchange.js';
import { appendRow } from '../../netlify/functions/_lib/googleSheets.js';

const state = 'a'.repeat(43);
const verifier = 'b'.repeat(86);

describe('Google sign-in state', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.stubEnv('VITE_SITE_URL', `${window.location.origin}/`);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const storeState = (overrides: Record<string, unknown> = {}) => {
    sessionStorage.setItem(`google-oauth:${state}`, JSON.stringify({
      codeVerifier: verifier,
      redirectUri: getGoogleRedirectUri(),
      returnTo: '/onboarding?plan=solo',
      createdAt: Date.now(),
      ...overrides,
    }));
  };

  it('accepts a matching request once and preserves the onboarding destination', () => {
    storeState();
    expect(consumeGoogleState(state)).toEqual({
      codeVerifier: verifier,
      redirectUri: `${window.location.origin}/auth/google/callback`,
      returnTo: '/onboarding?plan=solo',
    });
    expect(() => consumeGoogleState(state)).toThrow();
  });

  it('rejects unknown, expired and mismatched requests', () => {
    expect(() => consumeGoogleState('untrusted')).toThrow();
    expect(() => consumeGoogleState(state)).toThrow();
    storeState({ createdAt: Date.now() - 11 * 60 * 1000 });
    expect(() => consumeGoogleState(state)).toThrow();
    storeState({ redirectUri: 'https://other.example/auth/google/callback' });
    expect(() => consumeGoogleState(state)).toThrow();
  });

  it('does not redirect to an untrusted destination', () => {
    storeState({ returnTo: 'https://other.example/' });
    expect(consumeGoogleState(state).returnTo).toBeNull();
  });
});

describe('Google token exchange', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('rejects missing verifiers and untrusted redirect URIs', async () => {
    const body = { code: 'code', redirect_uri: 'https://presora.app/auth/google/callback' };
    expect((await handler({ httpMethod: 'POST', body: JSON.stringify(body) })).statusCode).toBe(400);
    expect((await handler({
      httpMethod: 'POST',
      body: JSON.stringify({ ...body, redirect_uri: 'https://other.example/callback', code_verifier: verifier }),
    })).statusCode).toBe(400);
  });

  describe('Google Sheets service account', () => {
    afterEach(() => {
      vi.unstubAllEnvs();
      vi.unstubAllGlobals();
    });

    it('reports incomplete credentials when a spreadsheet is configured', async () => {
      vi.stubEnv('GOOGLE_SHEETS_ID', 'sheet-id');
      vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_EMAIL', '');
      vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY', '');
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      await expect(appendRow('Contact', ['test'])).rejects.toThrow('service account credentials are missing');
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  it('passes a valid verifier to Google when exchanging the code', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'client-id');
    vi.stubEnv('GOOGLE_CLIENT_SECRET', 'client-secret');
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id_token: 'id-token' }) });
    vi.stubGlobal('fetch', fetchMock);
    const response = await handler({
      httpMethod: 'POST',
      body: JSON.stringify({ code: 'code', redirect_uri: 'https://presora.app/auth/google/callback', code_verifier: verifier }),
    });
    expect(response.statusCode).toBe(200);
    expect(new URLSearchParams(fetchMock.mock.calls[0][1].body).get('code_verifier')).toBe(verifier);
  });
});
