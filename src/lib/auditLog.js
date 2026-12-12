// DEMO audit log stored in this browser's localStorage only. Nothing is sent anywhere.
const KEY = 'ninawillay.auditlog.v1';
const MAX = 200;

export function readLog() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? [];
  } catch {
    return [];
  }
}

export function appendLog(entry) {
  const log = [{ at: new Date().toISOString(), ...entry }, ...readLog()].slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(log));
  } catch {
    /* storage full or disabled: keep in memory only */
  }
  window.dispatchEvent(new CustomEvent('ninawillay:log'));
  return log;
}

export function clearLog() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new CustomEvent('ninawillay:log'));
}
