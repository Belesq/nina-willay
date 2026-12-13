import { useEffect, useState } from 'react';

// Public aggregates from /api/log (the real Telegram channel). Shared by the Willaq block and the map.
// Same-origin request, so the strict CSP (connect-src 'self') already allows it.
let cache = null;
let inflight = null;
const listeners = new Set();
const CACHE_MS = 60 * 1000;

async function load(force = false) {
  if (!force && cache && Date.now() - cache.at < CACHE_MS) return cache;
  if (!inflight) {
    inflight = fetch('/api/log', { headers: { accept: 'application/json' } })
      .then(async (r) => {
        if (!r.headers.get('content-type')?.includes('application/json')) throw new Error();
        const data = await r.json();
        if (data?.scope === 'local') return { at: Date.now(), data: null, error: 'local' };
        if (!r.ok || !data?.ok || !Array.isArray(data.rows)) throw new Error('unexpected response');
        return { at: Date.now(), data, error: null };
      })
      .catch(() => ({ at: Date.now(), data: null, error: 'unavailable' }))
      .then((res) => {
        cache = res;
        inflight = null;
        listeners.forEach((fn) => fn(res));
        return res;
      });
  }
  return inflight;
}

/** { data, error, loading, refresh } */
export function useLiveLog() {
  const [state, setState] = useState(cache);
  useEffect(() => {
    listeners.add(setState);
    load().then(setState);
    return () => listeners.delete(setState);
  }, []);
  return { data: state?.data ?? null, error: state?.error ?? null, loading: !state, refresh: () => load(true) };
}

export const BOT_USERNAME = String(import.meta.env.VITE_TELEGRAM_BOT_USERNAME ?? '').replace(/[<>@\s]/g, '') || null;
