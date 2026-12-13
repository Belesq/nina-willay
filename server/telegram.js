// Minimal Telegram Bot API client. The token is only used in the request URL and never logged.
export function createTelegram(token, fetchImpl = fetch) {
  return async function tg(method, payload) {
    const res = await fetchImpl(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!data.ok) console.error(`telegram ${method} failed:`, data.description ?? res.status);
    return data;
  };
}
