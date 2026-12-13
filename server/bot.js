import { COMMUNITY_IDS, findCommunity, formatReport, formatDetails, sendQuechuaAlert, todaySummary } from './report.js';
import { BLOCKS, TX, langOf } from './texts.js';
import { NOTICES_PER_CHAT_PER_DAY, RATE_LIMIT_PER_MIN } from './store.js';
import { normalizePhone } from './twilio.js';
import { sendExplain } from './explainPng.js';

const COMMANDS = new Set(['start', 'hoy', 'detalles', 'willaq', 'aviso', 'llamada', 'stop', 'help', ...COMMUNITY_IDS]);
const ALERT_ID = /^[a-f0-9]{12}$/;
/** Local signs the Willaq can report each morning: crackling grass, strong wind now, smoke visible. */
export const SIGNS = ['pasto', 'viento', 'humo'];

export const signButtons = (t, cid) => ({
  inline_keyboard: SIGNS.map((k) => [
    { text: `${t.signs[k]} ${t.yes}`, callback_data: `sg:${cid}:${k}:y` },
    { text: t.no, callback_data: `sg:${cid}:${k}:n` },
  ]),
});

/** "/Calca@NinaWillayBot extra" -> "calca". Returns null for anything that is not a known command. */
export function parseCommand(text) {
  if (typeof text !== 'string' || text.length > 200) return null;
  const m = text.trim().match(/^\/([A-Za-z_]+)(?:@[A-Za-z0-9_]+)?(?:\s|$)/);
  if (!m) return null;
  const cmd = m[1].toLowerCase();
  return COMMANDS.has(cmd) ? cmd : null;
}

/** "ack:0a1b2c3d4e5f" -> { action, arg, arg2 } after validation, or null. */
export function parseCallback(data) {
  if (typeof data !== 'string' || data.length > 64) return null;
  const [action, arg, arg2] = data.split(':');
  if (['sub', 'wq', 'av', 'dt'].includes(action) && COMMUNITY_IDS.includes(arg)) return { action, arg };
  if (action === 'avb' && COMMUNITY_IDS.includes(arg) && /^[0-3]$/.test(arg2 ?? '')) return { action, arg, arg2: Number(arg2) };
  if (['ack', 'rel'].includes(action) && ALERT_ID.test(arg ?? '')) return { action, arg };
  const [, , , ans] = data.split(':');
  if (action === 'sg' && COMMUNITY_IDS.includes(arg) && SIGNS.includes(arg2) && ['y', 'n'].includes(ans)) return { action, arg, arg2, ans };
  return null;
}

const communityButtons = (prefix) => ({
  inline_keyboard: COMMUNITY_IDS.map((id) => [{ text: findCommunity(id).name, callback_data: `${prefix}:${id}` }]),
});

export const detailsRow = (t, cid) => (cid ? [[{ text: t.btnDetails, callback_data: `dt:${cid}` }]] : []);
export const alertButtons = (t, aid, cid) => ({
  inline_keyboard: [[{ text: t.btnReceived, callback_data: `ack:${aid}` }], [{ text: t.btnRelayed, callback_data: `rel:${aid}` }], ...detailsRow(t, cid)],
});

/**
 * Handles one Telegram update. deps: { store, tg(method, payload), summaryFor(cid), now }.
 * Returns a short status string (for tests); never throws on bad input.
 */
export async function handleUpdate(update, deps) {
  const { store, tg } = deps;
  const summaryFor = deps.summaryFor ?? ((cid) => todaySummary(cid, { store: deps.store }));
  const msg = update?.message;
  const cb = update?.callback_query;
  const chatId = msg?.chat?.id ?? cb?.message?.chat?.id;
  if (!Number.isSafeInteger(chatId)) return 'ignored';
  const lang = langOf(msg?.from ?? cb?.from);
  const t = TX[lang];
  const say = (text, extra = {}) => tg('sendMessage', { chat_id: chatId, text, ...extra });

  if ((await store.rateHit(chatId)) > RATE_LIMIT_PER_MIN) {
    if (cb) await tg('answerCallbackQuery', { callback_query_id: cb.id });
    return 'rate_limited';
  }

  async function details(cid) {
    try {
      await say(formatDetails(await summaryFor(cid), lang));
      return 'details';
    } catch {
      await say(t.weatherError);
      return 'weather_error';
    }
  }

  async function report(cid) {
    try {
      const summary = await summaryFor(cid);
      await say(formatReport(summary, lang), { reply_markup: { inline_keyboard: detailsRow(t, cid) } });
      await sendQuechuaAlert(tg, chatId, summary, deps.recordedAudio);
      if (deps.explainImage !== false) await sendExplain(tg, chatId, summary, lang);
      return 'report';
    } catch {
      await say(t.weatherError);
      return 'weather_error';
    }
  }

  if (msg?.contact) {
    // Shared with the 📞 button: only the sender's own number, stored server-side for the voice call.
    const chat = await store.getChat(chatId);
    const number = normalizePhone(msg.contact.phone_number);
    if (!chat?.community) {
      await say(t.chooseFirst, { reply_markup: { remove_keyboard: true } });
      return 'choose_first';
    }
    if (msg.contact.user_id !== msg.from?.id || !number) {
      await say(t.callOwnOnly, { reply_markup: { remove_keyboard: true } });
      return 'contact_rejected';
    }
    await store.addPhone(`tg:${chatId}`, { number, cid: chat.community, lang });
    await say(t.callSaved(findCommunity(chat.community).name), { reply_markup: { remove_keyboard: true } });
    return 'phone_saved';
  }

  if (msg) {
    const cmd = parseCommand(msg.text);
    if (!cmd) {
      await say(t.help);
      return 'help';
    }
    if (cmd === 'start') {
      await say(t.consent, { reply_markup: communityButtons('sub') });
      return 'start';
    }
    if (cmd === 'stop') {
      await store.deleteChat(chatId, COMMUNITY_IDS);
      await say(t.stopped);
      return 'stopped';
    }
    if (cmd === 'help') {
      await say(t.help);
      return 'help';
    }
    if (cmd === 'willaq') {
      await say(t.willaqChoose, { reply_markup: communityButtons('wq') });
      return 'willaq_choose';
    }
    if (cmd === 'aviso') {
      await say(t.avisoChoose, { reply_markup: communityButtons('av') });
      return 'aviso_choose';
    }
    if (cmd === 'llamada') {
      const chat = await store.getChat(chatId);
      if (!chat?.community) {
        await say(t.chooseFirst);
        return 'choose_first';
      }
      await say(t.callConsent(findCommunity(chat.community).name), {
        reply_markup: { keyboard: [[{ text: t.btnShareNumber, request_contact: true }]], one_time_keyboard: true, resize_keyboard: true },
      });
      return 'call_consent';
    }
    if (cmd === 'detalles') {
      const chat = await store.getChat(chatId);
      if (!chat?.community) {
        await say(t.chooseFirst);
        return 'choose_first';
      }
      return details(chat.community);
    }
    if (cmd === 'hoy') {
      const chat = await store.getChat(chatId);
      if (!chat?.community) {
        await say(t.chooseFirst);
        return 'choose_first';
      }
      return report(chat.community);
    }
    return report(cmd); // /calca, /pisac, ...
  }

  // Inline buttons
  const c = parseCallback(cb?.data);
  const answer = (text) => tg('answerCallbackQuery', { callback_query_id: cb.id, ...(text ? { text } : {}) });
  if (!c) {
    await answer();
    return 'bad_callback';
  }
  const name = findCommunity(c.arg)?.name;
  if (c.action === 'dt') {
    await answer();
    return details(c.arg);
  }
  if (c.action === 'sub') {
    await store.subscribe(chatId, c.arg, lang);
    await answer();
    await say(t.subscribed(name));
    return 'subscribed';
  }
  if (c.action === 'wq') {
    const role = await store.setWillaq(chatId, c.arg, lang);
    await answer();
    await say(t.willaq[role](name));
    return `willaq_${role}`;
  }
  if (c.action === 'av') {
    await answer();
    await say(t.avisoBlock(name), {
      reply_markup: { inline_keyboard: t.blocks.map((b, i) => [{ text: b, callback_data: `avb:${c.arg}:${i}` }]) },
    });
    return 'aviso_block';
  }
  if (c.action === 'avb') {
    const b = BLOCKS[c.arg2];
    const date = store.today();
    if ((await store.noticeHit(chatId, date)) > NOTICES_PER_CHAT_PER_DAY) {
      await answer();
      await say(t.avisoLimit(NOTICES_PER_CHAT_PER_DAY));
      return 'notice_limit';
    }
    await store.addNotice({ cid: c.arg, date, start: b.start, end: b.end });
    await answer();
    await say(t.avisoThanks(name, t.blocks[c.arg2]));
    return 'notice';
  }
  if (c.action === 'sg') {
    // Anonymous count per community/day; a short-lived per-chat flag (2 days, deleted by /stop) stops double votes.
    const date = store.today();
    if (!(await store.signOnce(date, chatId, c.arg2))) {
      await answer(t.already);
      return 'sign_already';
    }
    await store.addSign(date, c.arg, c.arg2, c.ans);
    await answer(t.signThanks);
    return 'sign';
  }
  // ack / rel: only the chat the alert was sent to can confirm it.
  const alert = await store.getAlert(c.arg);
  if (!alert || alert.chatId !== String(chatId)) {
    await answer(t.gone);
    return 'gone';
  }
  const changed = await store.ack(alert, c.action === 'rel' ? 'relayed' : 'received');
  await answer(changed ? (c.action === 'rel' ? t.relayed : t.received) : t.already);
  return changed ? c.action : 'already';
}
