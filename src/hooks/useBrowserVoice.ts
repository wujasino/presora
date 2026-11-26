import { useCallback, useEffect, useRef, useState } from 'react';

type RecognitionEvent = { resultIndex: number; results: SpeechRecognitionResultList };
type RecognitionError = { error: string };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionError) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

export function useBrowserVoice(locale: string, t: (key: string) => string) {
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState('');
  const recognitionRef = useRef<Recognition | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const supported = typeof window !== 'undefined' && Boolean(
    (window as RecognitionWindow).SpeechRecognition || (window as RecognitionWindow).webkitSpeechRecognition,
  );
  const language = locale === 'pl' ? 'pl-PL' : 'en-US';

  const stopSpeech = useCallback(() => {
    if (!utteranceRef.current) return;
    utteranceRef.current.onend = null;
    utteranceRef.current.onerror = null;
    utteranceRef.current = null;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const cancel = useCallback(() => {
    const recognition = recognitionRef.current;
    if (recognition) {
      recognitionRef.current = null;
      recognition.onresult = recognition.onerror = recognition.onend = null;
      recognition.abort();
      setListening(false);
    }
    stopSpeech();
  }, [stopSpeech]);

  useEffect(() => () => {
    const recognition = recognitionRef.current;
    if (recognition) {
      recognition.onresult = recognition.onerror = recognition.onend = null;
      recognition.abort();
    }
    if (utteranceRef.current) {
      utteranceRef.current.onend = null;
      utteranceRef.current.onerror = null;
      window.speechSynthesis.cancel();
    }
  }, []);

  const start = (onTranscript: (text: string) => void) => {
    if (recognitionRef.current) return;
    const RecognitionConstructor = (window as RecognitionWindow).SpeechRecognition
      || (window as RecognitionWindow).webkitSpeechRecognition;
    if (!RecognitionConstructor) {
      setError(t('sales_voice_unsupported'));
      return;
    }
    stopSpeech();
    setError('');
    let recognition: Recognition;
    try {
      recognition = new RecognitionConstructor();
    } catch (err) {
      console.error('Speech recognition could not initialize:', err);
      setError(t('sales_voice_error'));
      return;
    }
    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognitionRef.current = recognition;
    let resultReceived = false;
    let failed = false;
    recognition.onresult = event => {
      if (recognitionRef.current !== recognition || resultReceived) return;
      const text = Array.from(event.results).slice(event.resultIndex)
        .filter(result => result.isFinal)
        .map(result => result[0]?.transcript ?? '').join(' ').trim();
      if (!text) return;
      resultReceived = true;
      if (text.length > 2000) {
        setError(t('sales_voice_too_long'));
        return;
      }
      onTranscript(text);
    };
    recognition.onerror = event => {
      if (recognitionRef.current !== recognition) return;
      failed = true;
      setError(event.error === 'not-allowed' || event.error === 'service-not-allowed'
        ? t('sales_voice_denied')
        : event.error === 'no-speech' ? t('sales_voice_no_speech') : t('sales_voice_error'));
    };
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      setListening(false);
      if (!resultReceived && !failed) setError(t('sales_voice_no_speech'));
    };
    try {
      recognition.start();
      setListening(true);
    } catch (err) {
      console.error('Speech recognition could not start:', err);
      recognitionRef.current = null;
      setError(t('sales_voice_error'));
    }
  };

  const speak = (text: string) => {
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      setError(t('sales_voice_output_unsupported'));
      return;
    }
    stopSpeech();
    setError('');
    const utterance = new SpeechSynthesisUtterance(text.replace(/\*\*/g, '').replace(/^\s*[-*]\s+/gm, ''));
    utterance.lang = language;
    utteranceRef.current = utterance;
    utterance.onend = () => {
      if (utteranceRef.current !== utterance) return;
      utteranceRef.current = null;
      setSpeaking(false);
    };
    utterance.onerror = () => {
      if (utteranceRef.current !== utterance) return;
      utteranceRef.current = null;
      setSpeaking(false);
      setError(t('sales_voice_output_error'));
    };
    try {
      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.error('Speech synthesis failed:', err);
      utteranceRef.current = null;
      setSpeaking(false);
      setError(t('sales_voice_output_error'));
    }
  };

  return { supported, listening, speaking, error, start, stop: () => recognitionRef.current?.stop(), cancel, speak, stopSpeech };
}
