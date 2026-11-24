import { useState, useCallback, useRef } from 'react';
import { AnalysisResult, SourceResult } from '@/types/analysis';
import { supabase } from '@/lib/supabase';
import { loadModelPrefs } from '@/lib/models';
import { canonicalBrandName } from '@/lib/analyses';

type StoredDimensions = {
  authority: number;
  sentiment: number;
  recency: number;
  mentions: number;
  accuracy: number;
};

const buildViewFromStored = (
  brandName: string,
  dims: StoredDimensions,
  trustScore: number,
  createdAt?: string,
  storedSources?: unknown,
): AnalysisResult => {
  const sources: SourceResult[] = (Array.isArray(storedSources) && storedSources.length > 0)
    ? storedSources.map((raw) => {
        const it = (raw ?? {}) as Record<string, unknown>;
        return {
          model: String(it.model ?? 'Unknown'),
          modelId: typeof it.modelId === 'string' ? it.modelId : undefined,
          modelVersion: typeof it.modelVersion === 'string' ? it.modelVersion : undefined,
          generatedAt: typeof it.generatedAt === 'string' ? it.generatedAt : undefined,
          questionSetVersion: typeof it.questionSetVersion === 'string' ? it.questionSetVersion : undefined,
          answers: Array.isArray(it.answers)
            ? it.answers.flatMap((rawAnswer) => {
                const answer = (rawAnswer ?? {}) as Record<string, unknown>;
                return typeof answer.id === 'string' && typeof answer.question === 'string' && typeof answer.answer === 'string'
                  ? [{ id: answer.id, question: answer.question, answer: answer.answer }]
                  : [];
              })
            : undefined,
          citations: Array.isArray(it.citations)
            ? it.citations.flatMap((rawCitation) => {
                const citation = (rawCitation ?? {}) as Record<string, unknown>;
                return typeof citation.url === 'string' && typeof citation.title === 'string'
                  ? [{ url: citation.url, title: citation.title }]
                  : [];
              })
            : undefined,
          sentiment: normalizeSentiment(it.sentiment),
          association: String(it.association ?? ''),
          score: Math.max(0, Math.min(100, Number(it.score ?? it.confidence) || 0)),
        } satisfies SourceResult;
      })
    : [];
  return {
    id: crypto.randomUUID(),
    brandName,
    timestamp: createdAt || new Date().toISOString(),
    dimensions: dims,
    trustScore,
    sources,
    sentimentTrend: [],
    sourceBreakdown: [],
    status: 'completed',
  };
};

const normalizeSentiment = (s: unknown): SourceResult['sentiment'] => {
  if (typeof s === 'string') {
    const v = s.trim().toLowerCase();
    if (v === 'positive' || v === 'pozytywny' || v === 'positive\n') return 'Positive';
    if (v === 'negative' || v === 'negatywny') return 'Negative';
    return 'Neutral';
  }
  if (typeof s === 'number') {
    if (s >= 66) return 'Positive';
    if (s <= 33) return 'Negative';
    return 'Neutral';
  }
  return 'Neutral';
};

export const GUEST_LIMIT = 3;


export function useBrewing() {
  const [progress, setProgress] = useState(0);
  // Guards against a second scan starting while one is already in flight.
  // Nine of the first fourteen rows in `analyses` were duplicates written
  // 0.4-1.8s apart — the same scan saved two or three times, because every
  // entry point (the URL effect, the re-scan button, the setTimeout retry)
  // could call startBrewing again before the first call finished. A ref, not
  // state, so the check is synchronous: two calls in the same tick must not
  // both read a stale `false`.
  const inFlight = useRef(false);
  const [status, setStatus] = useState<'idle' | 'brewing' | 'loading' | 'completed' | 'error'>('idle');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [guestLimitReached, setGuestLimitReached] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Scanning deliberately paused by an admin (503 + scansDisabled from
  // analyze.js) — a maintenance state, not a failure, so the UI can say so
  // calmly instead of showing the red "something went wrong" treatment.
  const [scansDisabled, setScansDisabled] = useState(false);
  // A report id that no longer resolves — deleted, or belonging to another
  // account (RLS makes those indistinguishable, and deliberately so).
  // Retrying can't help, so the UI needs to tell them apart from a failed
  // scan.
  const [notFound, setNotFound] = useState(false);
  // Every model provider refused the request (no credits, no key, outage).
  // Retrying cannot help, so the UI must not offer it.
  const [providerUnavailable, setProviderUnavailable] = useState(false);

  const startBrewing = useCallback(async (rawBrandName: string) => {
    if (inFlight.current) return;
    inFlight.current = true;
    const brandName = canonicalBrandName(rawBrandName);
    // Guest limit (no session) is enforced server-side by analyze.js itself
    // (atomic per-IP counter) — it responds with guestLimitReached below
    // rather than this needing its own pre-flight check-and-increment call.

    setStatus('brewing');
    setProgress(0);
    setResult(null);
    setError(null);
    setGuestLimitReached(false);
    setScansDisabled(false);
    setProviderUnavailable(false);

    let current = 0;
    const interval = setInterval(() => {
      current += Math.random() * 8 + 2;
      if (current >= 90) {
        clearInterval(interval);
        setProgress(90);
      } else {
        setProgress(Math.round(current));
      }
    }, 200);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }

      const response = await fetch('/.netlify/functions/analyze', {
        method: 'POST',
        headers,
        body: JSON.stringify({ url: brandName, models: loadModelPrefs().selected })
      });

      const data = await response.json();

      if (!response.ok) {
        clearInterval(interval);
        if (data?.guestLimitReached) {
          setGuestLimitReached(true);
          setStatus('idle');
          setProgress(0);
          return;
        }
        if (data?.providerUnavailable) {
          setProviderUnavailable(true);
          setError(data?.error || 'Scanning is unavailable right now.');
          setStatus('error');
          setProgress(0);
          return;
        }
        if (data?.scansDisabled) {
          setScansDisabled(true);
          setError(data?.error || 'Scanning is temporarily paused.');
          setStatus('error');
          setProgress(0);
          return;
        }
        // Never turn a failed scan into a plausible-looking report.
        throw new Error(data?.error || `Request failed (${response.status})`);
      }

      clearInterval(interval);
      setProgress(100);

      const sourcesData = (data.sources && Array.isArray(data.sources)) ? data.sources : [];
      const toScore = (value: unknown, label: string) => {
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100) {
          throw new Error(`The analysis response contained an invalid ${label} score.`);
        }
        return Math.round(value);
      };

      const dimensions = {
        authority: toScore(data.authority, 'authority'),
        sentiment: toScore(data.sentiment, 'sentiment'),
        recency: toScore(data.recency, 'recency'),
        mentions: toScore(data.mentions, 'mentions'),
        accuracy: toScore(data.accuracy, 'accuracy'),
      };
      const computedTrust = toScore(data.trustScore, 'trust');
      if (sourcesData.length === 0) {
        throw new Error('The analysis response did not include model evidence.');
      }
      const sources: SourceResult[] = sourcesData.map((raw) => {
        const item = (raw ?? {}) as Record<string, unknown>;
        if (typeof item.model !== 'string' || !item.model.trim()) {
          throw new Error('The analysis response contained invalid model evidence.');
        }
        return {
          model: item.model,
          modelId: typeof item.modelId === 'string' ? item.modelId : undefined,
          modelVersion: typeof item.modelVersion === 'string' ? item.modelVersion : undefined,
          generatedAt: typeof item.generatedAt === 'string' ? item.generatedAt : undefined,
          questionSetVersion: typeof item.questionSetVersion === 'string' ? item.questionSetVersion : undefined,
          answers: Array.isArray(item.answers)
            ? item.answers.flatMap((rawAnswer: unknown) => {
                const answer = (rawAnswer ?? {}) as Record<string, unknown>;
                return typeof answer.id === 'string' && typeof answer.question === 'string' && typeof answer.answer === 'string'
                  ? [{ id: answer.id, question: answer.question, answer: answer.answer }]
                  : [];
              })
            : undefined,
          citations: Array.isArray(item.citations)
            ? item.citations.flatMap((rawCitation: unknown) => {
                const citation = (rawCitation ?? {}) as Record<string, unknown>;
                return typeof citation.url === 'string' && typeof citation.title === 'string'
                  ? [{ url: citation.url, title: citation.title }]
                  : [];
              })
            : undefined,
          sentiment: normalizeSentiment(item.sentiment),
          association: String(item.association ?? ''),
          score: toScore(item.score, 'model'),
        };
      });

      const analysisResult: AnalysisResult = {
        id: crypto.randomUUID(),
        brandName,
        timestamp: new Date().toISOString(),
        dimensions,
        trustScore: computedTrust,
        sources,
        sentimentTrend: Array.isArray(data.sentimentTrend) ? data.sentimentTrend : [],
        sourceBreakdown: Array.isArray(data.sourceBreakdown) ? data.sourceBreakdown : [],
        status: 'completed'
      };

      // Authenticated scans are already saved by the server. Inserting here
      // would charge the monthly allowance twice.
      if (typeof data.id === 'string' && data.id) {
        analysisResult.id = data.id;
        analysisResult.timestamp = data.createdAt || analysisResult.timestamp;
      } else {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) throw new Error('Your analysis could not be saved. Please try again.');
      }

      setProgress(100);
      setTimeout(() => {
        setResult(analysisResult);
        setStatus('completed');
      }, 300);
    } catch (err) {
      clearInterval(interval);
      console.error('Analyze request failed:', err);
      // Previously this fabricated a deterministic fake result and showed it
      // as a completed scan — indistinguishable from a real AI-generated
      // report, with no indication the actual API call had failed. Show a
      // real error instead so a user never mistakes a failed scan for data.
      setProgress(0);
      setResult(null);
      setError(err instanceof Error ? err.message : 'Something went wrong while scanning. Please try again.');
      setStatus('error');
    } finally {
      // Released on every exit path, including the error branch — otherwise a
      // single failed scan would wedge the hook and the user could never
      // retry without a full reload.
      inFlight.current = false;
    }
  }, []);

  const reset = useCallback(() => {
    inFlight.current = false;
    setStatus('idle');
    setProgress(0);
    setResult(null);
    setError(null);
    setScansDisabled(false);
    setNotFound(false);
    setProviderUnavailable(false);
  }, []);

  const loadStoredAnalysis = useCallback(async (id: string) => {
    // 'loading', not 'brewing' — this is just a DB read of an existing
    // report, not a live AI scan, so it shouldn't show the model-scanning
    // animation built for the latter.
    setStatus('loading');
    setNotFound(false);
    setError(null);
    const { data, error } = await supabase
      .from('analyses')
      .select('*')
      .eq('id', id)
      .single();
    if (error || !data) {
      // Was a silent `setStatus('idle')`, which rendered an all-but-empty
      // page: no message, no explanation, no way back. Opening a report that
      // had been deleted looked exactly like the app being broken.
      console.error('Failed to load analysis', error);
      setNotFound(true);
      setError("This report doesn't exist any more, or it belongs to another account.");
      setStatus('error');
      setProgress(0);
      return null;
    }
    const view = {
      ...buildViewFromStored(
        data.brand_name,
        {
          authority: data.authority,
          sentiment: data.sentiment,
          recency: data.recency,
          mentions: data.mentions,
          accuracy: data.accuracy,
        },
        data.trust_score,
        data.created_at,
        data.sources,
      ),
      // buildViewFromStored fabricates a fresh id (it has no way to know the
      // real one) — overwrite with the actual row id so "Client audit" and
      // any other feature keyed on result.id points at something that
      // exists.
      id: data.id,
    };
    setProgress(100);
    setResult(view);
    setStatus('completed');
    return view;
  }, []);

  return { progress, status, result, startBrewing, reset, loadStoredAnalysis, guestLimitReached, error, scansDisabled, notFound, providerUnavailable };
}
