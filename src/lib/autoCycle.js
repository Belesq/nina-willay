import { limaDateStr } from '../engine/time.js';

// The daily cycle runs by itself once per Cusco calendar day, the first time the app is opened that day.
// It is NOT a scheduled job: if nobody opens the app, nothing runs. A server-side run (e.g. 05:00 every morning)
// is a next step. Only the date, time and community of the last automatic run are stored, in this browser.
const KEY = 'ninawillay.autoCycle.v1';

/** { date: 'YYYY-MM-DD' (Lima), at: ms, community } or null. */
export function readAutoRun(storage = globalThis.localStorage) {
  try {
    return JSON.parse(storage.getItem(KEY));
  } catch {
    return null;
  }
}

export function saveAutoRun(community, now = Date.now(), storage = globalThis.localStorage) {
  const entry = { date: limaDateStr(now), at: now, community };
  try {
    storage.setItem(KEY, JSON.stringify(entry));
  } catch {
    /* storage blocked: it may run again on the next opening */
  }
  return entry;
}

/** True when no automatic run has happened yet on this Cusco calendar day. */
export const shouldAutoRun = (last, now = Date.now()) => !last || last.date !== limaDateStr(now);
