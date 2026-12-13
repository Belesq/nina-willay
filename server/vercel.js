import { getRedis } from './redis.js';
import { createStore } from './store.js';
import { createTelegram } from './telegram.js';

/** Real dependencies from environment variables (Vercel / .env.local). */
export function realDeps() {
  return {
    store: createStore(getRedis()),
    tg: createTelegram(process.env.TELEGRAM_BOT_TOKEN),
    webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET,
    cronSecret: process.env.CRON_SECRET,
  };
}

/** Adapts a framework-free handler to Vercel's (req, res). */
export const toVercel = (handler) => async (req, res) => {
  try {
    const out = await handler({ method: req.method, headers: req.headers, query: req.query, body: req.body }, realDeps());
    for (const [k, v] of Object.entries(out.headers ?? {})) res.setHeader(k, v);
    res.status(out.status).json(out.body);
  } catch (e) {
    console.error('handler failed:', e?.message ?? 'error');
    res.setHeader('Cache-Control', 'no-store');
    res.status(500).json({ ok: false, error: 'server error' });
  }
};
