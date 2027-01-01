import { useEffect } from 'react';
import { useLocale } from '@/lib/locale';
import { supabase } from '@/lib/supabase';

/**
 * Keeps the signed-in user's interface language on their account, because
 * Supabase picks the language of account emails from it. Covers accounts made
 * with Google or before this was stored.
 */
export const useSyncAccountLanguage = () => {
  const { locale } = useLocale();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      clearTimeout(timer);
      if (!session) return;
      const saved = session.user.user_metadata?.app_language;
      let chosen: string | null = null;
      try { chosen = localStorage.getItem('bb_locale'); } catch { /* ignore */ }
      if (chosen !== 'en' && chosen !== 'pl') chosen = null;
      // On a new device the interface starts in English. That is not a choice,
      // so it must not replace the language saved earlier.
      const language = chosen ?? saved ?? 'en';
      if (language === saved) return;
      // Auth calls made directly inside this callback deadlock.
      timer = setTimeout(() => {
        supabase.auth.updateUser({ data: { app_language: language } }).catch(() => { /* retried on the next visit */ });
      }, 0);
    });
    return () => { clearTimeout(timer); subscription.unsubscribe(); };
    // Subscribing again after a language change replays the current session.
  }, [locale]);
};
