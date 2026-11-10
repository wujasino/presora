import { useRef, useState } from 'react';
import { ChatWidgetShell, type ChatMsg } from '@/components/ui/chat-widget-shell';
import { useTranslation } from '@/lib/locale';

const getRouteLink = (text: string, t: (key: string) => string): ChatMsg['link'] => {
  const question = text.toLowerCase();

  if (/\b(price|pricing|cost|plan|plans|cena|cennik|koszt|pakiet)\b/.test(question)) {
    return { label: t('sales_chat_link_pricing'), href: '/pricing' };
  }
  if (/\b(agency|agencies|agencj|white.label|client|clients)\b/.test(question)) {
    return { label: t('sales_chat_link_agencies'), href: '/agencies' };
  }
  if (/\b(api|webhook|integration|integrat|developer|developers)\b/.test(question)) {
    return { label: t('sales_chat_link_features'), href: '/features' };
  }
  if (/\b(model|models|chatgpt|claude|gemini|perplexity|mistral|llama)\b/.test(question)) {
    return { label: t('sales_chat_link_models'), href: '/#sample-report' };
  }
  if (/\b(report|reports|sample|action plan|recommendation)\b/.test(question)) {
    return { label: t('sales_chat_link_report'), href: '/#sample-report' };
  }
  if (/\b(sign up|signup|register|start|free|trial|zał[oó]ż|zaczn)\b/.test(question)) {
    return { label: t('sales_chat_link_start'), href: '/register' };
  }

  return undefined;
};

export function SalesChatWidget() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const greeting: ChatMsg = { role: 'assistant', text: t('sales_chat_greeting') };
  const suggestions = [
    t('sales_chat_suggestion_agency'),
    t('sales_chat_suggestion_price'),
    t('sales_chat_suggestion_models'),
  ];

  const send = async (text: string, retry = false) => {
    const trimmed = text.trim();
    if (!trimmed || inFlight.current) return;
    inFlight.current = true;
    setError('');
    const currentMessages = messages.length ? messages : [greeting];
    const next = retry ? currentMessages : [...currentMessages, { role: 'user' as const, text: trimmed }];
    setMessages(next);
    setInput('');
    setLoading(true);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 30_000);
    try {
      // Exclude the local greeting and links; keep the payload below the API's 8 KB limit.
      const history = next.slice(1).map(({ role, text }) => ({ role, text }));
      while (history.length > 1 && new TextEncoder().encode(JSON.stringify({ messages: history })).length > 7000) {
        history.shift();
        while (history[0]?.role === 'assistant') history.shift();
      }
      const res = await fetch('/.netlify/functions/chat-sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(res.status === 429
        ? t('sales_chat_rate_limit')
        : t('sales_chat_error'));
      const data = await res.json();
      if (typeof data.reply !== 'string' || !data.reply.trim()) throw new Error(t('sales_chat_empty_reply'));
      setMessages(m => [...m, {
        role: 'assistant',
        text: data.reply.trim(),
        link: getRouteLink(trimmed, t),
      }]);
    } catch (err) {
      console.error('Sales chat request failed:', err);
      setError(err instanceof Error && err.name === 'AbortError'
        ? t('sales_chat_timeout')
        : err instanceof TypeError || err instanceof SyntaxError
          ? t('sales_chat_connection_error')
          : err instanceof Error ? err.message : t('sales_chat_error'));
    } finally {
      window.clearTimeout(timeout);
      inFlight.current = false;
      setLoading(false);
    }
  };

  return (
    <ChatWidgetShell
      title={t('sales_chat_title')}
      subtitle={t('sales_chat_subtitle')}
      onRetry={() => {
        const last = messages[messages.length - 1];
        if (last?.role === 'user') void send(last.text, true);
      }}
      messages={messages.length ? messages : [greeting]}
      loading={loading}
      error={error}
      input={input}
      onInputChange={setInput}
      onSend={send}
      suggestions={suggestions}
      open={open}
      onOpenChange={setOpen}
      hideUntilScrolled
    />
  );
}

export default SalesChatWidget;
