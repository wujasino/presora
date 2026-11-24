const seen = new Set<string>();

function analyticsAllowed(): boolean {
  try {
    if (localStorage.getItem('cookie-consent') !== 'true') return false;
    const raw = localStorage.getItem('cookie-preferences');
    return raw ? JSON.parse(raw).analytics === true : true;
  } catch {
    return false;
  }
}

// Anonymous, once-per-page-load section view; no identifiers are sent.
export function trackSectionView(section: string) {
  if (seen.has(section) || !analyticsAllowed()) return;
  seen.add(section);
  const body = JSON.stringify({ section, path: window.location.pathname });
  if (!navigator.sendBeacon?.('/api/track', body)) {
    void fetch('/api/track', { method: 'POST', body, keepalive: true }).catch(() => {});
  }
}

export function observeSections(ids: string[]): () => void {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          trackSectionView(entry.target.id);
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.4 },
  );
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });
  return () => observer.disconnect();
}
