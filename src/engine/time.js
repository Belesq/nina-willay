// All hour and calendar-day logic in Nina Willay uses Cusco/Lima time, never the viewer's browser timezone.
// Peru (America/Lima) is UTC−5 all year (no daylight saving since 1994), so a fixed offset is exact and
// gives the same answer in London, Kolkata or Lima.

export const LIMA_TZ = 'America/Lima';
export const LIMA_OFFSET_H = -5;
export const TIME_LABEL = 'Cusco time (UTC−5)';

const H = 3600000;
const D = 24 * H;
const toMs = (t) => (t instanceof Date ? t.getTime() : typeof t === 'number' ? t : new Date(t).getTime());
const p2 = (n) => String(n).padStart(2, '0');

/** limaParts(date | ms | iso) -> { year, month (1-12), day, hour, minute, weekday (0=Sun) } in Lima time. */
export function limaParts(t = Date.now()) {
  const d = new Date(toMs(t) + LIMA_OFFSET_H * H);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: d.getUTCHours(), minute: d.getUTCMinutes(), weekday: d.getUTCDay() };
}

/** Lima hour of day (0-23). */
export const limaHour = (t) => limaParts(t).hour;

/** Lima calendar date as 'YYYY-MM-DD'. */
export function limaDateStr(t = Date.now()) {
  const { year, month, day } = limaParts(t);
  return `${year}-${p2(month)}-${p2(day)}`;
}

/** UTC ms of a Lima wall-clock time: limaTime('2026-12-12', 6) = 06:00 Lima on 12 Dec. */
export function limaTime(ymd, hour = 0, minute = 0) {
  const [y, m, d] = ymd.split('-').map(Number);
  return Date.UTC(y, m - 1, d, hour - LIMA_OFFSET_H, minute);
}

/** Add whole days to a 'YYYY-MM-DD' Lima date. */
export const addDays = (ymd, n) => limaDateStr(limaTime(ymd, 12) + n * D);

/** Lima date for today (+ dayOffset days), relative to `now`. */
export const limaDay = (dayOffset = 0, now = Date.now()) => addDays(limaDateStr(now), dayOffset);

// Display helpers (24-hour clock, Lima time). Intl with an explicit timeZone, so output never depends on the viewer.
const fmt = (locale, opts) => new Intl.DateTimeFormat(locale, { timeZone: LIMA_TZ, hourCycle: 'h23', ...opts });
const make = (locale) => ({
  time: fmt(locale, { hour: '2-digit', minute: '2-digit' }),
  datetime: fmt(locale, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
  short: fmt(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
});
const FORMATS = { en: make('en-GB'), es: make('es-PE') };
let F = FORMATS.en;
/** Interface language for dates (month names). The time zone is always Lima. */
export function setTimeLang(lang) {
  F = FORMATS[lang] ?? FORMATS.en;
}
export const timeLabel = (lang) => (lang === 'es' ? 'hora de Cusco (UTC−5)' : TIME_LABEL);

/** '18:04' */
export const fmtTime = (t) => F.time.format(new Date(toMs(t)));
/** '12 Dec 2026, 18:04' */
export const fmtDateTime = (t) => F.datetime.format(new Date(toMs(t)));
/** '12 Oct, 01:10' */
export const fmtShort = (t) => F.short.format(new Date(toMs(t)));
