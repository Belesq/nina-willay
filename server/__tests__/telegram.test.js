import { describe, expect, it } from 'vitest';
import { createFakeRedis } from './fakeRedis.js';
import { createStore, TTL_S } from '../store.js';
import { parseCallback, parseCommand, handleUpdate } from '../bot.js';
import { avoidRanges, formatReport, formatDetails, quechuaAlertAudio, todaySummary, COMMUNITIES } from '../report.js';
import { computeIndicators } from '../../src/engine/indices.js';
import { pct, probabilityFor } from '../../src/lib/probability.js';
import { buildLog, dailyHandler, escalateHandler, logHandler, telegramHandler } from '../handlers.js';
import { redisConfig } from '../redis.js';
import { dailySummary } from '../../src/engine/risk.js';
import { limaTime } from '../../src/engine/time.js';

const SAFE_WORDS = /\bsafe\b|\bsegur[oa]s?\b/i;
const NOW = limaTime('2026-12-13', 7, 0);
const CHAT = 987654321;

// 14 dry days, then a day with calm mornings and windy afternoons (06:00–10:00 is a lower-risk window).
function weatherFixture() {
  const hours = [];
  for (let d = -14; d <= 1; d++) {
    for (let h = 0; h < 24; h++) {
      const t = limaTime('2026-12-13', 0, 0) + d * 86400000 + h * 3600000;
      const calm = h >= 6 && h < 10;
      hours.push({ time: new Date(t).toISOString(), temp: 15, rh: calm ? 70 : 30, wind: calm ? 5 : 22, gust: 30, windDir: 90, precip: 0 });
    }
  }
  return { source: 'Open-Meteo (forecast API)', fetchedAt: new Date(NOW).toISOString(), hours };
}
const summaryOf = (cid, w = weatherFixture()) => dailySummary(COMMUNITIES.find((c) => c.id === cid), w, 0, NOW);

function setup() {
  const redis = createFakeRedis();
  let clock = NOW;
  const store = createStore(redis, () => clock);
  const sent = [];
  const tg = async (method, payload) => {
    sent.push({ method, payload });
    return { ok: true };
  };
  const deps = { store, tg, summaryFor: async (cid) => summaryOf(cid), webhookSecret: 'w'.repeat(64), cronSecret: 'c'.repeat(64), now: () => clock };
  return { redis, store, sent, deps, tick: (ms) => (clock += ms) };
}
const msg = (text, lang = 'es') => ({ message: { chat: { id: CHAT }, from: { language_code: lang }, text } });
const tap = (data, lang = 'es') => ({ callback_query: { id: 'q1', from: { language_code: lang }, message: { chat: { id: CHAT } }, data } });

describe('report formatting', () => {
  it('shows the hours to avoid first, then precautions (no lowest-spread hours), with the required label', () => {
    for (const lang of ['es', 'en']) {
      const text = formatReport(summaryOf('calca'), lang);
      const lines = text.split('\n');
      expect(lines[0].startsWith('🔴')).toBe(true); // first line = hours to avoid
      expect(lines.length).toBeLessThanOrEqual(6); // short (field-test feedback)
      expect(text).not.toMatch(/menor propagación|lowest[- ]spread|🟢/i);
      expect(text).not.toMatch(SAFE_WORDS);
    }
    const es = formatReport(summaryOf('calca'), 'es');
    expect(es).toContain('🔴 Calca, hoy: EVITE EL FUEGO de 10 a 18 h.');
    expect(es).toContain('Qué hacer: no prenda fuego · tenga agua y cortafuego · avise a sus vecinos.');
    expect(es).toContain('Esto no es un permiso para quemar.');
    expect(es).not.toMatch(/AUC|Brier|VIIRS|Fosberg|percentil/);
    expect(es).toContain('Indicador experimental — no es un permiso. En el Perú, la quema al aire libre de residuos sólidos agrarios está prohibida, salvo las excepciones previstas en la normativa (DS 011-2026-MIDAGRI).');
    expect(formatDetails(summaryOf('calca'), 'es')).toMatch(/Días sin lluvia: .*14/);
  });

  it('adds the published indices with the same numbers the web panel computes', async () => {
    const w = weatherFixture();
    w.hours.forEach((h) => { h.vpd = 3; });
    const time = w.hours.map((h) => new Date(Date.parse(h.time) - 5 * 3600000).toISOString().slice(0, 16)); // Open-Meteo local format
    const fetchImpl = async () => ({ ok: true, json: async () => ({ hourly: {
      time, temperature_2m: w.hours.map((h) => h.temp), relative_humidity_2m: w.hours.map((h) => h.rh),
      precipitation: w.hours.map((h) => h.precip), wind_speed_10m: w.hours.map((h) => h.wind),
      wind_gusts_10m: w.hours.map((h) => h.gust ?? null), vapour_pressure_deficit: w.hours.map((h) => h.vpd),
    } }) });
    const s = await todaySummary('calca', { fetchImpl, now: NOW });
    const web = computeIndicators(COMMUNITIES.find((c) => c.id === 'calca'), { ...w, history: w.hours }, NOW);
    expect(s.indicators.vpd).toEqual(web.vpd);
    expect(s.indicators.agreement).toEqual(web.agreement);
    const webP = probabilityFor(COMMUNITIES.find((c) => c.id === 'calca'), { ...w, history: w.hours }, s.date);
    expect(s.probability.p).toBeCloseTo(webP.p, 12);
    expect(formatDetails(s, 'es')).toContain(`fuego a ≤10 km hoy: ${pct(webP.p)} %`);
    expect(formatDetails(s, 'en')).toContain('mostly burning activity, not escaped fires');
    for (const lang of ['es', 'en']) {
      const text = formatDetails(s, lang);
      expect(text).toContain(`VPD: ${web.vpd.value} kPa`);
      expect(text).toMatch(lang === 'es' ? /\d de 4 índices publicados/ : /\d of 4 published indices/);
      expect(text).not.toMatch(SAFE_WORDS);
    }
  });

  it('says to avoid all fire use when there is no window', () => {
    const w = weatherFixture();
    w.hours.forEach((h) => { h.wind = 25; h.rh = 20; });
    const s = summaryOf('pisac', w);
    expect(avoidRanges(s)).toEqual([{ start: 6, end: 18 }]);
    expect(formatReport(s, 'es')).toContain('EVITE EL FUEGO todo el día');
  });
});

describe('command and button parsing', () => {
  it('accepts known commands only', () => {
    expect(parseCommand('/start')).toBe('start');
    expect(parseCommand('/Calca@NinaWillayBot')).toBe('calca');
    expect(parseCommand('/hoy please')).toBe('hoy');
    expect(parseCommand('/lima')).toBeNull();
    expect(parseCommand('hola')).toBeNull();
    expect(parseCommand('/' + 'a'.repeat(300))).toBeNull();
  });
  it('validates callback data', () => {
    expect(parseCallback('sub:calca')).toEqual({ action: 'sub', arg: 'calca' });
    expect(parseCallback('avb:pisac:3')).toEqual({ action: 'avb', arg: 'pisac', arg2: 3 });
    expect(parseCallback('avb:pisac:9')).toBeNull();
    expect(parseCallback('sub:lima')).toBeNull();
    expect(parseCallback('ack:0123456789ab')).toEqual({ action: 'ack', arg: '0123456789ab' });
    expect(parseCallback('ack:../../x')).toBeNull();
  });
});

describe('secrets', () => {
  it('rejects webhook calls without the right secret header (401)', async () => {
    const { deps, sent } = setup();
    for (const headers of [{}, { 'x-telegram-bot-api-secret-token': 'nope' }]) {
      const r = await telegramHandler({ method: 'POST', headers, body: msg('/start') }, deps);
      expect(r.status).toBe(401);
    }
    const ok = await telegramHandler({ method: 'POST', headers: { 'x-telegram-bot-api-secret-token': deps.webhookSecret }, body: msg('/start') }, deps);
    expect(ok.status).toBe(200);
    expect(sent).toHaveLength(1);
  });
  it('rejects cron calls without the right bearer secret (401)', async () => {
    const { deps } = setup();
    for (const h of [dailyHandler, escalateHandler]) {
      expect((await h({ method: 'GET', headers: {} }, deps)).status).toBe(401);
      expect((await h({ method: 'GET', headers: { authorization: 'Bearer wrong' } }, deps)).status).toBe(401);
      expect((await h({ method: 'GET', headers: { authorization: `Bearer ${deps.cronSecret}` } }, deps)).status).toBe(200);
    }
  });
  it('detects either Upstash env naming', () => {
    expect(redisConfig({ KV_REST_API_URL: 'u', KV_REST_API_TOKEN: 't' }).source).toBe('KV_REST_API');
    expect(redisConfig({ UPSTASH_REDIS_REST_URL: 'u', UPSTASH_REDIS_REST_TOKEN: 't' }).source).toBe('UPSTASH_REDIS_REST');
    expect(redisConfig({})).toBeNull();
  });
});

describe('Quechua audio in Telegram', () => {
  const auth = (deps) => ({ authorization: `Bearer ${deps.cronSecret}` });
  it('sends nothing extra while the recordings are missing', async () => {
    const { deps, sent } = setup();
    await handleUpdate(msg('/start'), deps);
    await handleUpdate(tap('sub:calca'), deps);
    await handleUpdate(msg('/calca'), deps);
    await dailyHandler({ method: 'GET', headers: auth(deps), query: {} }, deps);
    expect(sent.some((s) => s.method === 'sendAudio')).toBe(false);
  });
  it('sends the matching recording after /calca and the daily alert, with the public URL and caption', async () => {
    const { deps, sent } = setup();
    deps.recordedAudio = new Set(['alert_high', 'alert_low']);
    await handleUpdate(msg('/start'), deps);
    await handleUpdate(tap('sub:calca'), deps);
    await handleUpdate(msg('/calca'), deps);
    await dailyHandler({ method: 'GET', headers: auth(deps), query: {} }, deps);
    const audios = sent.filter((s) => s.method === 'sendAudio');
    expect(audios).toHaveLength(2);
    const expected = quechuaAlertAudio(summaryOf('calca'), deps.recordedAudio);
    for (const a of audios) {
      expect(a.payload).toEqual({ chat_id: CHAT, audio: expected.url, caption: 'Aviso en quechua' });
      expect(a.payload.audio).toMatch(/^https:\/\/.+\/audio\/alert_(high|low)\.mp3$/);
    }
    // each audio follows its text message
    const idx = sent.findIndex((s) => s.method === 'sendAudio');
    expect(sent[idx - 1].method).toBe('sendMessage');
  });
  it('picks alert_high on High/Very high days and alert_low otherwise; only if that file exists', () => {
    const both = new Set(['alert_high', 'alert_low']);
    expect(quechuaAlertAudio({ peak: { level: 'Very high' } }, both, 'https://x').url).toBe('https://x/audio/alert_high.mp3');
    expect(quechuaAlertAudio({ peak: { level: 'Moderate' } }, both, 'https://x').url).toBe('https://x/audio/alert_low.mp3');
    expect(quechuaAlertAudio({ peak: { level: 'High' } }, new Set(['alert_low']))).toBeNull();
  });
});

describe('bot flow with mocked Redis', () => {
  it('start -> subscribe -> daily -> received -> relayed -> log aggregates, then /stop deletes the chat', async () => {
    const { redis, deps, sent, tick } = setup();
    const auth = { authorization: `Bearer ${deps.cronSecret}` };
    expect(await handleUpdate(msg('/start'), deps)).toBe('start');
    expect(await handleUpdate(tap('sub:calca'), deps)).toBe('subscribed');
    expect(await handleUpdate(msg('/calca'), deps)).toBe('report');
    const daily = await dailyHandler({ method: 'GET', headers: auth, query: {} }, deps);
    expect(daily.body).toMatchObject({ sent: 1, skipped: 0 });
    const again = await dailyHandler({ method: 'GET', headers: auth, query: {} }, deps);
    expect(again.body).toMatchObject({ sent: 0, skipped: 1 }); // once a day per chat
    const alertMsg = sent.findLast((s) => s.payload.reply_markup?.inline_keyboard?.[0]?.[0]?.callback_data?.startsWith('ack:'));
    const aid = alertMsg.payload.reply_markup.inline_keyboard[0][0].callback_data.split(':')[1];
    tick(12 * 60000);
    expect(await handleUpdate(tap(`ack:${aid}`), deps)).toBe('ack');
    expect(await handleUpdate(tap(`ack:${aid}`), deps)).toBe('already');
    expect(await handleUpdate(tap(`rel:${aid}`), deps)).toBe('rel');
    // every stored key has the 30-day TTL (except the short rate-limit counter)
    for (const k of redis.data.keys()) expect(redis.ttl.get(k), k).toBe(k.includes(':rl:') ? 120 : TTL_S);

    const log = await logHandler({ method: 'GET', headers: {} }, deps);
    expect(log.headers['Cache-Control']).toContain('max-age=60');
    const row = log.body.rows.find((r) => r.community === 'calca');
    expect(row).toMatchObject({ sent: 1, received: 1, relayed: 1, escalated: 0, medianMinutesToAck: 12 });
    expect(JSON.stringify(log.body)).not.toContain(String(CHAT));

    expect(await handleUpdate(msg('/stop'), deps)).toBe('stopped');
    const left = [...redis.data.entries()].filter(([k, v]) => !k.includes(':rl:') && (k.includes(String(CHAT)) || JSON.stringify(v).includes(String(CHAT))));
    expect(left).toEqual([]);
    expect((await logHandler({ method: 'GET', headers: {} }, deps)).body.rows[0].sent).toBe(1); // anonymous counters stay
  });

  it('only the chat an alert was sent to can confirm it', async () => {
    const { deps, store } = setup();
    const a = await store.createAlert({ chatId: 111, cid: 'pisac', date: store.today(), lang: 'es' });
    expect(await handleUpdate(tap(`ack:${a.id}`), deps)).toBe('gone');
  });

  it('reminds after 2 h and escalates to the backup Willaq after 4 h', async () => {
    const { deps, sent, store, tick } = setup();
    const auth = { authorization: `Bearer ${deps.cronSecret}` };
    await store.setWillaq(CHAT, 'urubamba', 'es');
    expect(await store.setWillaq(555, 'urubamba', 'es')).toBe('backup');
    await store.createAlert({ chatId: CHAT, cid: 'urubamba', date: store.today(), lang: 'es' });
    tick(2 * 3600000 + 1);
    expect((await escalateHandler({ method: 'GET', headers: auth }, deps)).body).toMatchObject({ reminded: 1, escalated: 0 });
    tick(2 * 3600000);
    expect((await escalateHandler({ method: 'GET', headers: auth }, deps)).body).toMatchObject({ reminded: 0, escalated: 1 });
    expect(sent.at(-1).payload.chat_id).toBe(555);
    expect(sent.at(-1).payload.text).toContain('no confirmó');
    const log = (await logHandler({ method: 'GET', headers: {} }, deps)).body;
    expect(log.rows.find((r) => r.community === 'urubamba').escalated).toBe(1);
  });

  it('records anonymous /aviso notices without chat ids', async () => {
    const { deps } = setup();
    await handleUpdate(msg('/aviso'), deps);
    expect(await handleUpdate(tap('avb:chinchero:1'), deps)).toBe('notice');
    const log = (await logHandler({ method: 'GET', headers: {} }, deps)).body;
    expect(log.notices).toEqual([{ community: 'chinchero', date: '2026-12-13', start: 9, end: 12, source: 'telegram' }]);
    expect(log.rows[0].notices).toBe(1);
    expect(JSON.stringify(log)).not.toContain(String(CHAT));
  });

  it('caps anonymous notices at 3 per chat per day, server-side, without exposing chat ids', async () => {
    const { deps, redis, sent, tick } = setup();
    for (let i = 0; i < 3; i++) expect(await handleUpdate(tap('avb:calca:0'), deps)).toBe('notice');
    expect(await handleUpdate(tap('avb:calca:1'), deps)).toBe('notice_limit');
    expect(sent.at(-1).payload.text).toContain('máximo por día');
    expect(await handleUpdate({ ...tap('avb:calca:1'), callback_query: { ...tap('avb:calca:1').callback_query, message: { chat: { id: 222 } } } }, deps)).toBe('notice'); // other chat unaffected
    const counter = [...redis.data.keys()].find((k) => k.includes(':nc:') && k.endsWith(String(CHAT)));
    expect(redis.ttl.get(counter)).toBe(TTL_S);
    const log = (await logHandler({ method: 'GET', headers: {} }, deps)).body;
    expect(log.notices).toHaveLength(4);
    expect(JSON.stringify(log)).not.toContain(String(CHAT));
    tick(24 * 3600000); // next day: allowed again
    expect(await handleUpdate(tap('avb:calca:2'), deps)).toBe('notice');
    await handleUpdate(msg('/stop'), deps);
    expect([...redis.data.keys()].filter((k) => k.includes(':nc:') && k.endsWith(String(CHAT)))).toEqual([]);
    const after = (await logHandler({ method: 'GET', headers: {} }, deps)).body;
    expect(after.notices).toHaveLength(5); // anonymous notices stay: they carry no identifier
  });

  it('rate-limits a chat to 20 messages per minute', async () => {
    const { deps } = setup();
    for (let i = 0; i < 20; i++) await handleUpdate(msg('/help'), deps);
    expect(await handleUpdate(msg('/help'), deps)).toBe('rate_limited');
  });

  it('answers in English when the Telegram language is English, never with "safe"', async () => {
    const { deps, sent } = setup();
    await handleUpdate(msg('/start', 'en'), deps);
    await handleUpdate(msg('/pisac', 'en'), deps);
    expect(sent[0].payload.text).toContain('What we store');
    expect(sent[1].payload.text).toContain('AVOID FIRE');
    for (const s of sent) expect(s.payload.text ?? s.payload.caption ?? '').not.toMatch(SAFE_WORDS);
  });
});

describe('api/log aggregation', () => {
  it('only outputs whitelisted aggregate fields, even if raw data contained a chat id', () => {
    const raw = {
      agg: { '2026-12-13|calca': { sent: 2, received: 1, chatId: '42424242', lastSentAt: NOW } },
      ackMin: { '2026-12-13|calca': [5, 9, 30] },
      notices: { '2026-12-13': [{ community: 'calca', start: 6, end: 9, chatId: '42424242' }, { community: 'lima', start: 1, end: 2 }] },
    };
    const out = buildLog(raw, ['2026-12-13'], ['calca'], NOW);
    expect(JSON.stringify(out)).not.toContain('42424242');
    expect(out.rows[0]).toMatchObject({ sent: 2, received: 1, medianMinutesToAck: 9 });
    expect(out.notices).toHaveLength(1);
  });
});
