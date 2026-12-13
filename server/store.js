import { randomBytes } from 'node:crypto';
import { addDays } from '../src/engine/time.js';

// Everything the bot stores lives here. Every key expires 30 days after it was last written.
// Chat ids are only ever stored server-side and never returned by /api/log.
export const TTL_S = 30 * 24 * 3600;
export const RATE_LIMIT_PER_MIN = 20;
export const NOTICES_PER_CHAT_PER_DAY = 3;
const P = 'nw:';

export const K = {
  chat: (id) => `${P}chat:${id}`,
  subs: (cid) => `${P}subs:${cid}`,
  willaq: (cid, role) => `${P}wq:${cid}:${role}`,
  alert: (aid) => `${P}alert:${aid}`,
  pending: () => `${P}pending`,
  chatAlerts: (id) => `${P}chatalerts:${id}`,
  sent: (date, id) => `${P}sent:${date}:${id}`,
  agg: (date, cid) => `${P}agg:${date}:${cid}`,
  ackMin: (date, cid) => `${P}ackmin:${date}:${cid}`,
  notices: (date) => `${P}notices:${date}`,
  rate: (id, minute) => `${P}rl:${id}:${minute}`,
  noticeCount: (date, id) => `${P}nc:${date}:${id}`,
  // Phone numbers for voice/SMS (server-side only, never returned): one record per registration.
  phone: (pid) => `${P}phone:${pid}`,
  phones: (cid) => `${P}phones:${cid}`,
  call: (callId) => `${P}call:${callId}`,
  fc: (date, cid) => `${P}fc:${date}:${cid}`,
  signs: (date, cid) => `${P}signs:${date}:${cid}`,
  signOnce: (date, id, sign) => `${P}sgd:${date}:${id}:${sign}`,
};

export const CHANNELS = ['telegram', 'voz', 'sms'];

export function createStore(r, now = () => Date.now()) {
  const exp = (key, s = TTL_S) => r.expire(key, s);

  async function setObj(key, obj) {
    await r.set(key, obj, { ex: TTL_S });
    return obj;
  }

  async function bump(date, cid, field, by = 1) {
    await r.hincrby(K.agg(date, cid), field, by);
    await exp(K.agg(date, cid));
  }

  return {
    async getChat(chatId) {
      return (await r.get(K.chat(chatId))) ?? null;
    },

    async saveChat(chatId, patch) {
      const cur = (await r.get(K.chat(chatId))) ?? { createdAt: now() };
      return setObj(K.chat(chatId), { ...cur, ...patch, updatedAt: now() });
    },

    async subscribe(chatId, cid, lang) {
      await this.saveChat(chatId, { community: cid, lang });
      await r.sadd(K.subs(cid), String(chatId));
      await exp(K.subs(cid));
    },

    /** Registers the chat as primary Willaq, or backup if a primary exists. Returns the role or 'full'. */
    async setWillaq(chatId, cid, lang) {
      const id = String(chatId);
      const primary = await r.get(K.willaq(cid, 'primary'));
      const backup = await r.get(K.willaq(cid, 'backup'));
      let role = 'full';
      if (!primary || String(primary) === id) role = 'primary';
      else if (!backup || String(backup) === id) role = 'backup';
      if (role !== 'full') await r.set(K.willaq(cid, role), id, { ex: TTL_S });
      await this.subscribe(chatId, cid, lang);
      await this.saveChat(chatId, { willaqOf: cid, role });
      return role;
    },

    async subscribersOf(cid) {
      return (await r.smembers(K.subs(cid))) ?? [];
    },

    async backupOf(cid) {
      const b = await r.get(K.willaq(cid, 'backup'));
      return b ? String(b) : null;
    },

    /** Deletes every key that mentions this chat. Aggregate counters (no chat ids) stay. */
    async deleteChat(chatId, communityIds) {
      const id = String(chatId);
      const alerts = (await r.smembers(K.chatAlerts(id))) ?? [];
      for (const cid of communityIds) {
        await r.srem(K.subs(cid), id);
        for (const role of ['primary', 'backup']) {
          const v = await r.get(K.willaq(cid, role));
          if (v != null && String(v) === id) await r.del(K.willaq(cid, role));
        }
      }
      if (alerts.length) await r.srem(K.pending(), ...alerts);
      const today = this.today();
      const days = Array.from({ length: 31 }, (_, i) => addDays(today, -i));
      const sentKeys = days.flatMap((d) => [K.sent(d, id), K.noticeCount(d, id), ...['pasto', 'viento', 'humo'].map((k) => K.signOnce(d, id, k))]);
      await r.del(K.chat(id), K.chatAlerts(id), ...alerts.map(K.alert), ...sentKeys);
      await this.deletePhone(`tg:${id}`, communityIds);
    },

    today() {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date(now()));
    },

    /** Returns the number of messages from this chat in the current minute (rate limit). */
    async rateHit(chatId) {
      const key = K.rate(chatId, Math.floor(now() / 60000));
      const n = await r.incr(key);
      if (n === 1) await exp(key, 120);
      return n;
    },

    async alreadySent(date, chatId) {
      return Boolean(await r.get(K.sent(date, chatId)));
    },

    async createAlert({ chatId, cid, date, lang }) {
      const alert = { id: randomBytes(6).toString('hex'), chatId: String(chatId), community: cid, date, lang, sentAt: now() };
      await setObj(K.alert(alert.id), alert);
      await r.sadd(K.pending(), alert.id);
      await exp(K.pending());
      await r.sadd(K.chatAlerts(chatId), alert.id);
      await exp(K.chatAlerts(chatId));
      await r.set(K.sent(date, chatId), cid, { ex: TTL_S });
      await bump(date, cid, 'sent');
      await r.hset(K.agg(date, cid), { lastSentAt: alert.sentAt });
      return alert;
    },

    async getAlert(aid) {
      return (await r.get(K.alert(aid))) ?? null;
    },

    async pendingAlerts() {
      return (await r.smembers(K.pending())) ?? [];
    },

    async dropPending(aid) {
      await r.srem(K.pending(), aid);
    },

    /** kind: 'received' | 'relayed'. Relaying also counts as received. Returns false if already recorded. */
    async ack(alert, kind) {
      const t = now();
      const next = { ...alert };
      let changed = false;
      if (!next.receivedAt) {
        next.receivedAt = t;
        changed = true;
        await bump(alert.date, alert.community, 'received');
        await r.rpush(K.ackMin(alert.date, alert.community), Math.max(0, Math.round((t - alert.sentAt) / 60000)));
        await exp(K.ackMin(alert.date, alert.community));
        await r.hset(K.agg(alert.date, alert.community), { lastAckAt: t });
      }
      if (kind === 'relayed' && !next.relayedAt) {
        next.relayedAt = t;
        changed = true;
        await bump(alert.date, alert.community, 'relayed');
      }
      if (changed) await setObj(K.alert(alert.id), next);
      return changed;
    },

    async markReminded(alert) {
      await setObj(K.alert(alert.id), { ...alert, remindedAt: now() });
      await bump(alert.date, alert.community, 'reminders');
    },

    async markEscalated(alert) {
      await setObj(K.alert(alert.id), { ...alert, escalatedAt: now() });
      await bump(alert.date, alert.community, 'escalated');
      await r.srem(K.pending(), alert.id);
    },

    /**
     * Counts this chat's /aviso notices today (server-side only, 30-day TTL) and returns the new count.
     * The counter key holds the chat id; the notice itself never does.
     */
    async noticeHit(chatId, date) {
      const key = K.noticeCount(date, chatId);
      const n = await r.incr(key);
      await exp(key);
      return n;
    },

    /** Anonymous notice: community + date + time block only. No chat id, name or location. */
    async addNotice({ cid, date, start, end }) {
      await r.rpush(K.notices(date), { community: cid, date, start, end, source: 'telegram' });
      await exp(K.notices(date));
      await bump(date, cid, 'notices');
    },

    /** Stores a phone number for voice/SMS alerts. pid: 'tg:<chatId>' (Telegram contact) or 'cli:<hash>'. */
    async addPhone(pid, { number, cid, lang = 'es' }) {
      await setObj(K.phone(pid), { number, community: cid, lang, consentAt: now() });
      await r.sadd(K.phones(cid), pid);
      await exp(K.phones(cid));
    },

    async deletePhone(pid, communityIds) {
      for (const cid of communityIds) await r.srem(K.phones(cid), pid);
      await r.del(K.phone(pid));
    },

    /** [{ pid, number, lang }] for a community; expired records are dropped from the set. */
    async phonesOf(cid) {
      const out = [];
      for (const pid of (await r.smembers(K.phones(cid))) ?? []) {
        const rec = await r.get(K.phone(pid));
        if (rec?.number && rec.community === cid) out.push({ pid, number: rec.number, lang: rec.lang ?? 'es' });
        else await r.srem(K.phones(cid), pid);
      }
      return out;
    },

    /** One voice call or SMS: a record with no number, used for the ✅ (press 1). Counted by countSent on success. */
    async createDelivery({ cid, date, channel }) {
      const rec = { id: randomBytes(8).toString('hex'), community: cid, date, channel, sentAt: now() };
      await setObj(K.call(rec.id), rec);
      return rec;
    },

    async countSent(date, cid, channel) {
      await bump(date, cid, `sent_${channel}`);
    },

    async getDelivery(id) {
      return (await r.get(K.call(id))) ?? null;
    },

    /** Records "heard" (press 1) once. Returns false if already recorded or unknown. */
    async ackDelivery(id) {
      const rec = await this.getDelivery(id);
      if (!rec || rec.receivedAt) return false;
      await setObj(K.call(id), { ...rec, receivedAt: now() });
      await bump(rec.date, rec.community, `received_${rec.channel}`);
      return true;
    },

    /** The 05:00 forecast facts for a community and day (gust, min RH, avoid hours). No personal data. */
    /** Public log of the last automatic 05:00 cycle (no chat ids, no numbers). */
    // Last good weather per community (48 h): the alert still goes out, with its time, if Open-Meteo does not answer.
    async saveWeather(cid, weather) {
      await r.set(`${P}wx:${cid}`, { savedAt: now(), weather }, { ex: 48 * 3600 });
    },
    async lastWeather(cid) {
      return (await r.get(`${P}wx:${cid}`)) ?? null;
    },
    async saveRun(run) {
      await r.set(`${P}run:last`, run, { ex: TTL_S });
    },
    async lastRun() {
      return (await r.get(`${P}run:last`)) ?? null;
    },
    async ping() {
      await r.set(`${P}ping`, now(), { ex: 3600 });
      return Number(await r.get(`${P}ping`)) > 0;
    },

    async saveForecast(date, cid, facts) {
      if (facts) await r.set(K.fc(date, cid), facts, { ex: TTL_S });
    },

    async forecastsOf(cid, days = 31) {
      const today = this.today();
      const out = {};
      for (let i = 1; i <= days; i++) {
        const d = addDays(today, -i);
        const v = await r.get(K.fc(d, cid));
        if (v) out[d] = v;
      }
      return out;
    },

    /** Anonymous local signs from the Willaq buttons: counts per community/day, no chat id. */
    async addSign(date, cid, sign, answer) {
      await r.hincrby(K.signs(date, cid), `${sign}_${answer}`, 1);
      await exp(K.signs(date, cid));
    },

    /** True the first time this chat answers this sign today (flag expires in 2 days, /stop deletes it). */
    async signOnce(date, chatId, sign) {
      const key = K.signOnce(date, chatId, sign);
      const n = await r.incr(key);
      await exp(key, 2 * 86400);
      return n === 1;
    },

    async countFailed(date, cid, channel) {
      await bump(date, cid, `failed_${channel}`);
    },

    /** Raw data for /api/log: aggregate hashes, ack-minute lists and notices for the given days. */
    async readLogRaw(dates, communityIds) {
      const agg = {};
      const ackMin = {};
      const notices = {};
      const signs = {};
      for (const date of dates) {
        notices[date] = (await r.lrange(K.notices(date), 0, -1)) ?? [];
        for (const cid of communityIds) {
          agg[`${date}|${cid}`] = (await r.hgetall(K.agg(date, cid))) ?? null;
          signs[`${date}|${cid}`] = (await r.hgetall(K.signs(date, cid))) ?? null;
          ackMin[`${date}|${cid}`] = (await r.lrange(K.ackMin(date, cid), 0, -1)) ?? [];
        }
      }
      return { agg, ackMin, notices, signs };
    },
  };
}
