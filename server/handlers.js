import { addDays } from '../src/engine/time.js';
import { alertButtons, handleUpdate, signButtons } from './bot.js';
import { COMMUNITY_IDS, findCommunity, formatReport, sendQuechuaAlert, todaySummary } from './report.js';
import { TX } from './texts.js';

// Framework-free handlers: ({ method, headers, query, body }, deps) -> { status, headers?, body }.
// The files in /api adapt them to Vercel. Tests call them directly with a fake store and fake Telegram.

export { safeEqual, bearerOk } from './auth.js';
import { bearerOk, header, safeEqual } from './auth.js';
import { deliver } from './voice.js';
import { sendExplain } from './explainPng.js';
import { dayFacts } from '../src/lib/yesterday.js';

const NO_STORE = { 'Cache-Control': 'no-store' };

/** POST /api/telegram — Telegram webhook. */
export async function telegramHandler(req, deps) {
  if (!safeEqual(header(req, 'x-telegram-bot-api-secret-token'), deps.webhookSecret ?? '')) {
    return { status: 401, headers: NO_STORE, body: { ok: false } };
  }
  if (req.method !== 'POST' || !req.body || typeof req.body !== 'object') {
    return { status: 400, headers: NO_STORE, body: { ok: false } };
  }
  try {
    await handleUpdate(req.body, deps);
  } catch (e) {
    console.error('telegram update failed:', e?.message ?? 'error'); // never the payload or secrets
  }
  return { status: 200, headers: NO_STORE, body: { ok: true } }; // always 200 so Telegram does not retry forever
}

/** GET /api/daily — once a day (Vercel cron). Sends today's alert to every subscribed chat. */
export async function dailyHandler(req, deps) {
  if (!bearerOk(req, deps.cronSecret)) return { status: 401, headers: NO_STORE, body: { ok: false } };
  const { store, tg } = deps;
  const summaryFor = deps.summaryFor ?? ((cid) => todaySummary(cid));
  const force = req.query?.force === '1';
  const date = store.today();
  let sent = 0;
  let skipped = 0;
  const failed = [];
  for (const cid of COMMUNITY_IDS) {
    const chats = await store.subscribersOf(cid);
    let summary;
    try {
      summary = await summaryFor(cid);
    } catch {
      failed.push(cid); // no weather -> no alert; never invented numbers
      continue;
    }
    // Keep the 05:00 forecast for tomorrow's "did we get yesterday right?" (no personal data).
    try { await store.saveForecast(date, cid, dayFacts(summary)); } catch { /* never blocks the alert */ }
    if (!chats.length) continue;
    for (const chatId of chats) {
      if (!force && (await store.alreadySent(date, chatId))) {
        skipped++;
        continue;
      }
      const chat = await store.getChat(chatId);
      const lang = chat?.lang === 'en' ? 'en' : 'es';
      const alert = await store.createAlert({ chatId, cid, date, lang });
      await tg('sendMessage', {
        chat_id: Number(chatId),
        text: `${TX[lang].dailyIntro}\n\n${formatReport(summary, lang)}`,
        reply_markup: alertButtons(TX[lang], alert.id),
      });
      await sendQuechuaAlert(tg, chatId, summary, deps.recordedAudio);
      if (deps.explainImage !== false) await sendExplain(tg, chatId, summary, lang);
      if (chat?.willaqOf === cid) await tg('sendMessage', { chat_id: Number(chatId), text: TX[lang].signsAsk, reply_markup: signButtons(TX[lang], cid) });
      sent++;
    }
  }
  // Then the voice call to registered numbers (if Twilio is configured). Never blocks the Telegram alert.
  let voice = null;
  if (deps.twilio?.configured) {
    try {
      voice = await deliver('voz', COMMUNITY_IDS, deps);
    } catch {
      voice = { channel: 'voz', error: true };
    }
  }
  return { status: 200, headers: NO_STORE, body: { ok: true, date, sent, skipped, failed, voice } };
}

export const REMIND_AFTER_MS = 2 * 3600 * 1000;
export const ESCALATE_AFTER_MS = 4 * 3600 * 1000;

/** GET /api/escalate — every 30 min (GitHub Actions). Reminds after 2 h, escalates after 4 h. */
export async function escalateHandler(req, deps) {
  if (!bearerOk(req, deps.cronSecret)) return { status: 401, headers: NO_STORE, body: { ok: false } };
  const { store, tg } = deps;
  const now = deps.now ?? Date.now;
  let reminded = 0;
  let escalated = 0;
  for (const aid of await store.pendingAlerts()) {
    const alert = await store.getAlert(aid);
    if (!alert || alert.receivedAt) {
      await store.dropPending(aid);
      continue;
    }
    const t = TX[alert.lang === 'en' ? 'en' : 'es'];
    const name = findCommunity(alert.community)?.name ?? alert.community;
    const age = now() - alert.sentAt;
    if (age >= ESCALATE_AFTER_MS) {
      await store.markEscalated(alert);
      escalated++;
      const backup = await store.backupOf(alert.community);
      if (backup && backup !== alert.chatId) await tg('sendMessage', { chat_id: Number(backup), text: t.escalated(name) });
    } else if (age >= REMIND_AFTER_MS && !alert.remindedAt) {
      await store.markReminded(alert);
      reminded++;
      await tg('sendMessage', { chat_id: Number(alert.chatId), text: t.reminder(name), reply_markup: alertButtons(t, alert.id) });
    }
  }
  return { status: 200, headers: NO_STORE, body: { ok: true, reminded, escalated } };
}

const median = (xs) => {
  const v = xs.map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : Math.round((v[m - 1] + v[m]) / 2);
};
const n = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
const ts = (x) => (Number.isFinite(Number(x)) && Number(x) > 0 ? new Date(Number(x)).toISOString() : null);

const SIGN_KEYS = ['pasto', 'viento', 'humo'];
/** { pasto: { yes, no }, ... } from the anonymous sign hash, or null. */
function signCounts(hash) {
  if (!hash) return null;
  return Object.fromEntries(SIGN_KEYS.map((k) => [k, { yes: n(hash[`${k}_y`]), no: n(hash[`${k}_n`]) }]));
}

/** Whitelists aggregate fields only: no chat ids can leave through /api/log. */
export function buildLog(raw, dates, communityIds, generatedAt = Date.now()) {
  const rows = [];
  for (const date of dates) {
    for (const cid of communityIds) {
      const a = raw.agg[`${date}|${cid}`];
      const notices = (raw.notices[date] ?? []).filter((x) => x?.community === cid).length;
      if (!a && !notices) continue;
      rows.push({
        date,
        community: cid,
        sent: n(a?.sent),
        received: n(a?.received),
        relayed: n(a?.relayed),
        escalated: n(a?.escalated),
        medianMinutesToAck: median(raw.ackMin[`${date}|${cid}`] ?? []),
        notices: n(a?.notices) || notices,
        signs: signCounts(raw.signs?.[`${date}|${cid}`]),
        channels: {
          telegram: { sent: n(a?.sent), received: n(a?.received), relayed: n(a?.relayed) },
          voz: { sent: n(a?.sent_voz), received: n(a?.received_voz), failed: n(a?.failed_voz) },
          sms: { sent: n(a?.sent_sms), failed: n(a?.failed_sms) },
        },
        lastSentAt: ts(a?.lastSentAt),
        lastAckAt: ts(a?.lastAckAt),
      });
    }
  }
  const notices = dates.flatMap((date) =>
    (raw.notices[date] ?? [])
      .filter((x) => communityIds.includes(x?.community) && Number.isInteger(x?.start) && Number.isInteger(x?.end))
      .map((x) => ({ community: x.community, date, start: x.start, end: x.end, source: 'telegram' })),
  );
  return { ok: true, generatedAt: new Date(generatedAt).toISOString(), days: dates.length, rows, notices };
}

export const LOG_DAYS = 14;

/** GET /api/log — public aggregates only, cached 60 s. */
export async function logHandler(req, deps) {
  if (req.method !== 'GET') return { status: 405, headers: NO_STORE, body: { ok: false } };
  const today = deps.store.today();
  const dates = Array.from({ length: LOG_DAYS }, (_, i) => addDays(today, -i));
  const raw = await deps.store.readLogRaw(dates, COMMUNITY_IDS);
  return {
    status: 200,
    headers: { 'Cache-Control': 'public, max-age=60, s-maxage=60' },
    body: buildLog(raw, dates, COMMUNITY_IDS, (deps.now ?? Date.now)()),
  };
}
