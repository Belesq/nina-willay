// Minimal Telegram Bot API client. The token is only used in the request URL and never logged.
// A payload with a binary `photo` (Buffer / Uint8Array) is sent as multipart/form-data (sendPhoto upload).
export function createTelegram(token, fetchImpl = fetch) {
  return async function tg(method, payload) {
    let init;
    if (payload?.photo instanceof Uint8Array) {
      const form = new FormData();
      for (const [k, v] of Object.entries(payload)) {
        if (k === 'photo') form.append('photo', new Blob([v], { type: 'image/png' }), 'nina-willay.png');
        else form.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
      }
      init = { method: 'POST', body: form };
    } else {
      init = { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) };
    }
    const res = await fetchImpl(`https://api.telegram.org/bot${token}/${method}`, init);
    const data = await res.json().catch(() => ({}));
    if (!data.ok) console.error(`telegram ${method} failed:`, data.description ?? res.status);
    return data;
  };
}
