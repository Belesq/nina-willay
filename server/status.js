import { firmsHandler } from './firms.js';
import { stationRecord } from './station.js';

// GET /api/status — public health of every real component. No secrets, no ids, no URLs of webhooks.
const HOUR = 3600 * 1000;
const TIMEOUT_MS = 8000;
let memo = null;
export const _resetStatus = () => { memo = null; };

const withTimeout = (p) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), TIMEOUT_MS))]);
async function check(id, fn) {
  try {
    return { id, ...(await withTimeout(fn())) };
  } catch {
    return { id, state: 'red', detail: 'no response' };
  }
}

export async function statusRecord(deps) {
  const now = (deps.now ?? Date.now)();
  if (memo && now - memo.at < 60 * 1000) return memo.value;
  const fetchImpl = deps.fetchImpl ?? fetch;
  const nowIso = new Date(now).toISOString();
  const run = await deps.store.lastRun().catch(() => null);
  const components = await Promise.all([
    check('openmeteo', async () => {
      const r = await fetchImpl('https://api.open-meteo.com/v1/forecast?latitude=-13.32&longitude=-71.96&hourly=wind_gusts_10m&forecast_days=1');
      return r.ok ? { state: 'green', lastSuccess: nowIso } : { state: 'red', detail: `HTTP ${r.status}` };
    }),
    check('firms', async () => {
      const r = await firmsHandler({ method: 'GET', query: {} }, { fetchImpl });
      if (r.status === 200 && r.body?.ok) return { state: 'green', lastSuccess: r.body.fetchedAt ?? nowIso, detail: `${r.body.detections?.length ?? 0} detections in 48 h` };
      return { state: r.status === 503 ? 'amber' : 'red', detail: r.status === 503 ? 'not configured' : `HTTP ${r.status}` };
    }),
    check('telegram', async () => {
      const r = await deps.tg('getWebhookInfo', {});
      if (!r?.ok) return { state: 'red', detail: 'bot unreachable' };
      const w = r.result ?? {};
      if (!w.url) return { state: 'red', detail: 'webhook not set' };
      const lastErr = w.last_error_date ? w.last_error_date * 1000 : null;
      const recentErr = lastErr && now - lastErr < 24 * HOUR;
      return { state: recentErr ? 'amber' : 'green', lastSuccess: nowIso, detail: `${w.pending_update_count ?? 0} pending updates${recentErr ? `; last error ${new Date(lastErr).toISOString()}` : ''}` };
    }),
    check('daily', async () => {
      if (!run?.finishedAt) {
        // Before the first logged cycle: fall back to the public delivery log (alerts sent today).
        const { logHandler } = await import('./handlers.js');
        const rows = (await logHandler({ method: 'GET' }, deps)).body?.rows ?? [];
        const today = rows.filter((r) => r.date === deps.store.today?.() && r.sent > 0);
        if (!today.length) return { state: 'red', detail: 'no cycle recorded and no alert sent today' };
        const last = today.map((r) => r.lastSentAt).filter(Boolean).sort().at(-1) ?? null;
        return { state: 'amber', lastSuccess: last, detail: `${today.reduce((s, r) => s + r.sent, 0)} Telegram alerts sent today (${today.length} communities); step log starts with the next 05:00 run` };
      }
      const age = now - Date.parse(run.finishedAt);
      return { state: age < 26 * HOUR ? 'green' : age < 50 * HOUR ? 'amber' : 'red', lastSuccess: run.finishedAt, detail: `${run.communities} communities; Telegram ${run.channels?.telegram?.sent ?? 0} sent; ${run.automatic ? 'automatic' : 'manual'}` };
    }),
    check('twilio', async () => {
      if (!deps.twilio?.configured) return { state: 'amber', detail: 'not configured' };
      const v = run?.channels?.voz;
      return { state: v && v.failed > 0 && v.sent === 0 ? 'amber' : 'green', lastSuccess: v ? run.finishedAt : null, detail: v ? `last cycle: ${v.sent} calls, ${v.failed} failed (trial account)` : 'configured (trial account); no calls in the last cycle' };
    }),
    check('redis', async () => ((await deps.store.ping()) ? { state: 'green', lastSuccess: nowIso } : { state: 'red', detail: 'no answer' })),
    check('station', async () => {
      const s = await stationRecord({ fetchImpl, now: () => now });
      const t = s.latest?.time ? Date.parse(s.latest.time) : null;
      return { state: t && now - t < 3 * HOUR ? 'green' : 'amber', lastSuccess: s.latest?.time ?? null, detail: t ? `last METAR ${s.latest.time}` : 'no recent report' };
    }),
  ]);
  const value = { ok: true, checkedAt: nowIso, components, cycle: run ? { date: run.date, startedAt: run.startedAt, finishedAt: run.finishedAt, automatic: run.automatic, steps: run.steps ?? [] } : null };
  memo = { at: now, value };
  return value;
}

export async function statusHandler(req, deps) {
  if (req.method !== 'GET') return { status: 405, headers: { 'Cache-Control': 'no-store' }, body: { ok: false } };
  try {
    return { status: 200, headers: { 'Cache-Control': 'public, s-maxage=60, max-age=30' }, body: await statusRecord(deps) };
  } catch {
    return { status: 502, headers: { 'Cache-Control': 'no-store' }, body: { ok: false, error: 'status unavailable' } };
  }
}
