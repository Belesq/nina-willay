import { describe, expect, it } from 'vitest';
import { createFakeRedis } from './fakeRedis.js';
import { createStore } from '../store.js';
import { handleUpdate } from '../bot.js';
import { buildLog, dailyHandler, logHandler } from '../handlers.js';
import { callHandler, smsHandler, voiceAckHandler } from '../voice.js';
import { alertTwiml, createTwilio, normalizePhone, twilioSignature, validTwilioSignature } from '../twilio.js';
import { PUBLIC_URL, todaySummary } from '../report.js';
import { smsShort, voiceSpanish, whyLine } from '../../src/lib/prevention.js';
import { dailySummary } from '../../src/engine/risk.js';
import { COMMUNITIES } from '../../src/data/communities.js';

const NOW = Date.parse('2026-12-13T10:00:00Z');
const PHONE = '+15005550006'; // Twilio's documented magic test number, not a person's
const CHAT = 987654321;
const TOKEN = 't'.repeat(32);
const weather = () => ({
  source: 'test', fetchedAt: new Date(NOW).toISOString(),
  hours: Array.from({ length: 24 * 16 }, (_, i) => {
    const time = new Date(NOW - 14 * 86400000 + i * 3600000).toISOString();
    const h = (new Date(time).getUTCHours() + 19) % 24; // Lima hour
    return { time, temp: 10 + (h > 10 && h < 17 ? 12 : 0), rh: h > 10 && h < 17 ? 22 : 70, wind: h > 11 && h < 17 ? 28 : 6, gust: h > 11 && h < 17 ? 41 : 10, precip: 0 };
  }),
});
const summaryOf = (cid) => dailySummary(COMMUNITIES.find((c) => c.id === cid), weather(), 0, NOW);

function setup() {
  const redis = createFakeRedis();
  const store = createStore(redis, () => NOW);
  const sent = [];
  const twilioCalls = [];
  const twilio = {
    configured: true,
    call: async (p) => { twilioCalls.push({ kind: 'call', ...p }); return { sid: 'CA1' }; },
    sms: async (p) => { twilioCalls.push({ kind: 'sms', ...p }); return { sid: 'SM1' }; },
  };
  const tg = async (method, payload) => { sent.push({ method, payload }); return { ok: true }; };
  const deps = { store, tg, twilio, twilioToken: TOKEN, summaryFor: async (cid) => summaryOf(cid), cronSecret: 'c'.repeat(64), webhookSecret: 'w'.repeat(64), now: () => NOW };
  return { redis, store, sent, twilioCalls, deps };
}
const msg = (text, extra = {}) => ({ message: { chat: { id: CHAT }, from: { id: CHAT, language_code: 'es' }, text, ...extra } });
const tap = (data) => ({ callback_query: { id: 'q', data, from: { id: CHAT, language_code: 'es' }, message: { chat: { id: CHAT } } } });
const auth = (deps) => ({ authorization: `Bearer ${deps.cronSecret}` });

describe('short texts (same numbers everywhere)', () => {
  const s = summaryOf('calca');
  it('SMS fits one GSM-7 segment and says hours, why and not a permit', () => {
    const t = smsShort(s);
    expect(t.length).toBeLessThanOrEqual(160);
    expect(t).not.toMatch(/[áíóúÁÍÓÚ]/);
    expect(t).toMatch(/EVITE EL FUEGO/);
    expect(t).toMatch(/No es permiso para quemar/);
    expect(t).toMatch(/41 km\/h/);
    expect(t).not.toMatch(/segur|\bsafe\b/i);
  });
  it('voice text and why line share the peak gust and humidity', () => {
    expect(voiceSpanish(s)).toMatch(/41 kilómetros por hora/);
    expect(voiceSpanish(s)).toMatch(/pasto está seco/);
    expect(voiceSpanish(s)).toMatch(/no es un permiso/);
    expect(whyLine(s, 'es')).toMatch(/41 km\/h.*22 %/);
  });
});

describe('Twilio helpers', () => {
  it('signature matches Twilio\'s documented algorithm and rejects tampering', () => {
    const url = `${PUBLIC_URL}/api/voice-ack?d=0123456789abcdef`;
    const params = { Digits: '1', CallSid: 'CA1' };
    const sig = twilioSignature(TOKEN, url, params);
    expect(validTwilioSignature(TOKEN, sig, url, params)).toBe(true);
    expect(validTwilioSignature(TOKEN, sig, url, { ...params, Digits: '2' })).toBe(false);
    expect(validTwilioSignature(TOKEN, sig, url.replace('d=0', 'd=1'), params)).toBe(false);
    expect(validTwilioSignature('', sig, url, params)).toBe(false);
  });
  it('normalizes numbers and builds TwiML with Play or Say, then Gather', () => {
    expect(normalizePhone('+51 987-654-321')).toBe('+51987654321');
    expect(normalizePhone('abc')).toBeNull();
    const withAudio = alertTwiml({ audioUrl: 'https://x/audio/alert_high.mp3', spanish: 'hola', ackUrl: 'https://x/api/voice-ack?d=1' });
    expect(withAudio).toMatch(/<Play>https:\/\/x\/audio\/alert_high\.mp3<\/Play><Gather numDigits="1"/);
    expect(alertTwiml({ audioUrl: null, spanish: 'Evite <fuego>', ackUrl: 'a&b' })).toMatch(/<Say language="es-US" voice="Polly.Lupe">Evite &lt;fuego&gt;<\/Say>.*action="a&amp;b"/);
  });
  it('the REST client sends credentials only in the Authorization header and never logs numbers', async () => {
    const seen = [];
    const fake = async (url, init) => { seen.push({ url, init }); return { ok: false, status: 400, json: async () => ({ code: 21219 }) }; };
    const tw = createTwilio({ sid: 'AC1', token: TOKEN, from: '+15005550001' }, fake);
    await expect(tw.call({ to: PHONE, twiml: '<Response/>' })).rejects.toThrow(/code 21219/);
    await tw.call({ to: PHONE, twiml: '<Response/>' }).catch((e) => expect(e.message).not.toContain(PHONE));
    expect(seen[0].url).not.toContain(TOKEN);
    expect(seen[0].init.headers.authorization).toMatch(/^Basic /);
  });
});

describe('phone registration and delivery', () => {
  it('/llamada asks for consent with a request_contact button; only the own number is stored; /stop deletes it', async () => {
    const { deps, sent, store, redis } = setup();
    await handleUpdate(msg('/start'), deps);
    await handleUpdate(tap('sub:calca'), deps);
    expect(await handleUpdate(msg('/llamada'), deps)).toBe('call_consent');
    const btn = sent.at(-1).payload.reply_markup.keyboard[0][0];
    expect(btn).toMatchObject({ request_contact: true });
    expect(btn.text).toMatch(/Compartir mi número/);
    expect(await handleUpdate(msg(undefined, { contact: { phone_number: '15005550006', user_id: 111 } }), deps)).toBe('contact_rejected');
    expect(await handleUpdate(msg(undefined, { contact: { phone_number: '15005550006', user_id: CHAT } }), deps)).toBe('phone_saved');
    expect((await store.phonesOf('calca')).map((p) => p.number)).toEqual([PHONE]);
    for (const k of redis.data.keys()) if (k.includes('phone')) expect(redis.ttl.get(k)).toBe(30 * 24 * 3600);
    // never echoed back to the chat
    expect(sent.some((s) => JSON.stringify(s.payload).includes('5550006'))).toBe(false);
    await handleUpdate(msg('/stop'), deps);
    expect(await store.phonesOf('calca')).toEqual([]);
    expect([...redis.data.keys()].some((k) => k.includes(':phone:'))).toBe(false);
  });

  it('call and SMS endpoints need CRON_SECRET, call registered numbers, and return no numbers', async () => {
    const { deps, store, twilioCalls } = setup();
    await store.addPhone('cli:abc', { number: PHONE, cid: 'calca' });
    expect((await callHandler({ method: 'GET', headers: {}, query: {} }, deps)).status).toBe(401);
    const call = await callHandler({ method: 'GET', headers: auth(deps), query: { community: 'calca' } }, deps);
    expect(call.body).toMatchObject({ ok: true, channel: 'voz', sent: 1, failed: 0 });
    expect(JSON.stringify(call.body)).not.toContain('5550006');
    expect(twilioCalls[0].to).toBe(PHONE);
    expect(twilioCalls[0].twiml).toMatch(/<Say[^>]*>Aviso de Nina Willay para Calca\..*no es un permiso/);
    expect(twilioCalls[0].twiml).toMatch(/action="https:\/\/[^"]+\/api\/voice-ack\?d=[a-f0-9]{16}"/);
    const sms = await smsHandler({ method: 'POST', headers: auth(deps), query: {} }, deps);
    expect(sms.body).toMatchObject({ sent: 1, channel: 'sms' });
    expect(twilioCalls[1].body.length).toBeLessThanOrEqual(160);
    expect((await callHandler({ method: 'GET', headers: auth(deps), query: { community: 'lima' } }, deps)).status).toBe(400);
    expect((await callHandler({ method: 'GET', headers: auth(deps), query: {} }, { ...deps, twilio: { configured: false } })).status).toBe(503);
  });

  it('voice-ack records ✅ only with a valid Twilio signature and digit 1; /api/log shows channels without numbers', async () => {
    const { deps, store, twilioCalls } = setup();
    await store.addPhone('cli:abc', { number: PHONE, cid: 'calca' });
    await callHandler({ method: 'GET', headers: auth(deps), query: { community: 'calca' } }, deps);
    const ackUrl = twilioCalls[0].twiml.match(/action="([^"]+)"/)[1].replace(/&amp;/g, '&');
    const path = ackUrl.slice(PUBLIC_URL.length);
    const d = new URL(ackUrl).searchParams.get('d');
    const body = { Digits: '1', CallSid: 'CA1' };
    const forged = await voiceAckHandler({ method: 'POST', url: path, query: { d }, headers: { 'x-twilio-signature': 'nope' }, body }, deps);
    expect(forged.status).toBe(403);
    const ok = await voiceAckHandler({ method: 'POST', url: path, query: { d }, headers: { 'x-twilio-signature': twilioSignature(TOKEN, ackUrl, body) }, body }, deps);
    expect(ok.status).toBe(200);
    expect(ok.raw).toMatch(/su confirmación quedó registrada/);
    const log = await logHandler({ method: 'GET' }, deps);
    const row = log.body.rows.find((r) => r.community === 'calca');
    expect(row.channels.voz).toEqual({ sent: 1, received: 1, failed: 0 });
    expect(JSON.stringify(log.body)).not.toMatch(/5550006|cli:|tg:/);
  });

  it('daily sends Telegram first, then the voice call; a Twilio failure is counted, never fatal', async () => {
    const { deps, store, sent } = setup();
    await handleUpdate(msg('/start'), deps);
    await handleUpdate(tap('sub:calca'), deps);
    await store.addPhone('cli:abc', { number: PHONE, cid: 'calca' });
    deps.twilio.call = async () => { const e = new Error('twilio Calls failed: 400 code 21219'); e.code = 21219; throw e; };
    const r = await dailyHandler({ method: 'GET', headers: auth(deps), query: {} }, deps);
    expect(r.body).toMatchObject({ sent: 1, voice: { channel: 'voz', sent: 0, failed: 1, errors: ['twilio 21219'] } });
    expect(sent.some((s) => s.method === 'sendMessage')).toBe(true);
  });
});

describe('local signs from the Willaq', () => {
  it('daily alert to the Willaq carries the three sign questions; answers are anonymous counts, once per chat', async () => {
    const { deps, sent, redis } = setup();
    await handleUpdate(msg('/start'), deps);
    await handleUpdate(tap('wq:calca'), deps);
    await dailyHandler({ method: 'GET', headers: auth(deps), query: {} }, deps);
    const ask = sent.find((s) => /qué ve ahora/.test(s.payload.text ?? ''));
    expect(ask.payload.reply_markup.inline_keyboard.flat().map((b) => b.callback_data)).toContain('sg:calca:pasto:y');
    expect(await handleUpdate(tap('sg:calca:pasto:y'), deps)).toBe('sign');
    expect(await handleUpdate(tap('sg:calca:pasto:n'), deps)).toBe('sign_already');
    expect(await handleUpdate(tap('sg:calca:humo:n'), deps)).toBe('sign');
    const log = await logHandler({ method: 'GET' }, deps);
    const row = log.body.rows.find((r) => r.community === 'calca');
    expect(row.signs).toEqual({ pasto: { yes: 1, no: 0 }, viento: { yes: 0, no: 0 }, humo: { yes: 0, no: 1 } });
    const signKey = [...redis.data.keys()].find((k) => k.includes(':signs:'));
    expect(JSON.stringify(redis.data.get(signKey))).not.toContain(String(CHAT));
    await handleUpdate(msg('/stop'), deps);
    expect([...redis.data.keys()].some((k) => k.includes(':sgd:'))).toBe(false);
  });
  it('the daily cron stores the 05:00 forecast facts per community (no personal data, 30-day TTL)', async () => {
    const { deps, store, redis } = setup();
    await dailyHandler({ method: 'GET', headers: auth(deps), query: {} }, deps);
    const key = `nw:fc:${store.today()}:calca`;
    const facts = redis.data.get(key);
    expect(facts).toMatchObject({ gust: 41, rh: 22 });
    expect(Object.keys(facts).sort()).toEqual(['allDay', 'avoid', 'gust', 'rh']);
    expect(redis.ttl.get(key)).toBe(30 * 24 * 3600);
  });

});

describe('native recordings in the call flow', async () => {
  const { alertTwiml, ackTwiml } = await import('../twilio.js');
  it('plays press_one and thanks_confirmed when recorded, otherwise Spanish speech', () => {
    expect(alertTwiml({ spanish: 'x', ackUrl: 'https://a/b', pressOneUrl: 'https://a/audio/press_one.mp3' })).toContain('<Gather numDigits="1" timeout="8" method="POST" action="https://a/b"><Play>https://a/audio/press_one.mp3</Play></Gather>');
    expect(alertTwiml({ spanish: 'x', ackUrl: 'https://a/b' })).toContain('Marque 1 si escuchó este aviso.');
    expect(ackTwiml(true, 'https://a/audio/thanks_confirmed.mp3')).toContain('<Play>https://a/audio/thanks_confirmed.mp3</Play>');
    expect(ackTwiml(true)).toContain('Gracias, su confirmación quedó registrada.');
  });
});
