import { COMMUNITY_IDS, PUBLIC_URL, quechuaAlertAudio, todaySummary } from './report.js';
import { smsShort, voiceSpanish } from '../src/lib/prevention.js';
import { ackTwiml, alertTwiml, validTwilioSignature } from './twilio.js';
import { bearerOk } from './auth.js';
import { RECORDED } from '../src/engine/messages.js';

const NO_STORE = { 'Cache-Control': 'no-store' };
const DELIVERY_ID = /^[a-f0-9]{16}$/;

/**
 * Sends today's alert by voice call ('voz') or SMS ('sms') to every registered number of the given
 * communities. Returns counts and Twilio error codes only: never a number or an id.
 */
/** URL of a native recording if it exists (src/data/audio_manifest.json), else null. */
export function recordingUrl(key, recorded = RECORDED) {
  return (recorded ?? RECORDED).has(key) ? `${PUBLIC_URL}/audio/${key}.mp3` : null;
}

export async function deliver(channel, cids, deps) {
  const { store, twilio } = deps;
  const summaryFor = deps.summaryFor ?? ((cid) => todaySummary(cid, { store: deps.store }));
  const recorded = deps.recordedAudio;
  const out = { channel, sent: 0, failed: 0, errors: [] };
  for (const cid of cids) {
    const phones = await store.phonesOf(cid);
    if (!phones.length) continue;
    let summary;
    try {
      summary = await summaryFor(cid);
    } catch {
      out.errors.push('weather');
      continue;
    }
    const date = summary.date ?? store.today();
    for (const p of phones) {
      const rec = await store.createDelivery({ cid, date, channel });
      try {
        if (channel === 'voz') {
          await twilio.call({
            to: p.number,
            twiml: alertTwiml({
              audioUrl: quechuaAlertAudio(summary, recorded)?.url ?? null,
              pressOneUrl: recordingUrl('press_one', recorded),
              spanish: voiceSpanish(summary),
              ackUrl: `${PUBLIC_URL}/api/voice-ack?d=${rec.id}`,
            }),
          });
        } else {
          await twilio.sms({ to: p.number, body: smsShort(summary) });
        }
        await store.countSent(date, cid, channel);
        out.sent++;
      } catch (e) {
        await store.countFailed(date, cid, channel);
        out.failed++;
        out.errors.push(e?.code ? `twilio ${e.code}` : 'twilio');
      }
    }
  }
  out.errors = [...new Set(out.errors)];
  return out;
}

const channelHandler = (channel) => async (req, deps) => {
  if (!bearerOk(req, deps.cronSecret)) return { status: 401, headers: NO_STORE, body: { ok: false } };
  if (!['GET', 'POST'].includes(req.method)) return { status: 405, headers: NO_STORE, body: { ok: false } };
  if (!deps.twilio?.configured) return { status: 503, headers: NO_STORE, body: { ok: false, error: 'voice/SMS not configured' } };
  const q = String(req.query?.community ?? '').toLowerCase();
  if (q && !COMMUNITY_IDS.includes(q)) return { status: 400, headers: NO_STORE, body: { ok: false, error: 'unknown community' } };
  const result = await deliver(channel, q ? [q] : COMMUNITY_IDS, deps);
  return { status: 200, headers: NO_STORE, body: { ok: true, ...result } };
};

/** GET/POST /api/call (CRON_SECRET): voice call to registered numbers. ?community=calca optional. */
export const callHandler = channelHandler('voz');
/** GET/POST /api/sms (CRON_SECRET): the same short alert by SMS. */
export const smsHandler = channelHandler('sms');

/** POST /api/voice-ack — Twilio <Gather> callback. Valid X-Twilio-Signature required; "1" records ✅ (channel voz). */
export async function voiceAckHandler(req, deps) {
  const xml = (heard, status = 200) => ({ status, headers: { ...NO_STORE, 'Content-Type': 'text/xml' }, raw: ackTwiml(heard, recordingUrl('thanks_confirmed', deps.recordedAudio)) });
  if (req.method !== 'POST') return { status: 405, headers: NO_STORE, body: { ok: false } };
  const sig = req.headers?.['x-twilio-signature'];
  const params = req.body && typeof req.body === 'object' ? req.body : {};
  const url = `${PUBLIC_URL}${req.url ?? ''}`;
  if (!validTwilioSignature(deps.twilioToken, Array.isArray(sig) ? sig[0] : sig, url, params)) {
    return { status: 403, headers: NO_STORE, body: { ok: false } };
  }
  const id = String(req.query?.d ?? '');
  if (String(params.Digits ?? '') !== '1' || !DELIVERY_ID.test(id)) return xml(false);
  await deps.store.ackDelivery(id);
  return xml(true);
}
