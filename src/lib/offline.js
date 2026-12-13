import { useEffect, useState } from 'react';

// Last weather response per community, kept in this browser so the last alert (card, radio script, SMS,
// A5 card) can be shown without internet. It is always shown as a saved copy with its fetch time, never as live.
const KEY = 'ninawillay.lastWeather.v1';

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
}

export function saveWeather(communityId, weather) {
  try {
    const all = readAll();
    all[communityId] = { weather, savedAt: Date.now() };
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage full or blocked: the app still works online */
  }
}

/** { weather, savedAt } or null. */
export const loadWeather = (communityId) => readAll()[communityId] ?? null;

/** navigator.onLine, kept up to date. */
export function useOnline() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}
