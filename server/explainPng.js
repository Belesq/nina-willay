import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { compareHours, compareSvg, countsLine, DEFAULT_SLOPE_DEG } from '../src/lib/explain.js';
import { PUBLIC_URL } from './report.js';

// Bundled DejaVu fonts (free licence, server/fonts/DejaVu-LICENSE.txt): no system fonts, no network.
const FONTS = ['DejaVuSans.ttf', 'DejaVuSans-Bold.ttf'].map((f) => fileURLToPath(new URL(`./fonts/${f}`, import.meta.url)));

export function renderPng(svg, width = 1100) {
  for (const f of FONTS) readFileSync(f, { flag: 'r' }); // fail fast (and let the bundler trace the files)
  const r = new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'DejaVu Sans' }, background: '#fffaf0' });
  return r.render().asPng();
}

/** "06:00 vs 14:00" PNG with the same data and seeded model as the web explainer, or null if hours are missing. */
export function explainPng(summary, lang = 'es') {
  const cmp = compareHours(summary.hours, summary.date, Number.isFinite(summary.slopeDeg) ? summary.slopeDeg : DEFAULT_SLOPE_DEG);
  if (!cmp) return null;
  const png = renderPng(compareSvg(cmp, { lang, community: summary.community.name, date: summary.date }));
  return Object.assign(png, { counts: countsLine(cmp, lang) });
}

export const explainUrl = (cid) => `${PUBLIC_URL}/explica?c=${encodeURIComponent(cid)}`;

/** Sends the PNG with caption and a "▶ Ver por qué" URL button. Never throws (the text alert already went out). */
export async function sendExplain(tg, chatId, summary, lang = 'es') {
  try {
    const png = explainPng(summary, lang);
    if (!png) return false;
    await tg('sendPhoto', {
      chat_id: Number(chatId),
      photo: png,
      caption: `${lang === 'en' ? 'Illustration with today’s real data' : 'Ilustración con datos reales de hoy'}\n${png.counts}`,
      reply_markup: { inline_keyboard: [[{ text: lang === 'en' ? '▶ See why' : '▶ Ver por qué', url: explainUrl(summary.community.id) }]] },
    });
    return true;
  } catch (e) {
    console.error('explain png failed:', e?.message ?? 'error');
    return false;
  }
}
