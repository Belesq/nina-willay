// Decimal formatting per language: Spanish uses a decimal comma (8,4), English a point (8.4).
// Intl 'es-PE' still formats with a point in CLDR, so Spanish uses the 'es' locale (no grouping).
let current = 'en';
/** Set by the language provider so plain helpers (e.g. toFixed replacements in JSX) follow the UI language. */
export function setNumLang(lang) { current = lang === 'es' ? 'es' : 'en'; }

const fmts = new Map();
/** x with exactly `digits` decimals (or up to `digits` when `max` is true) in the given (or current) language. */
export function dec(x, digits = 1, lang = current, max = false) {
  if (!Number.isFinite(x)) return String(x);
  const loc = lang === 'es' ? 'es' : 'en-US';
  const key = `${loc}|${digits}|${max}`;
  if (!fmts.has(key)) fmts.set(key, new Intl.NumberFormat(loc, { minimumFractionDigits: max ? 0 : digits, maximumFractionDigits: digits, useGrouping: false }));
  return fmts.get(key).format(x);
}

/** A template variable: non-integer numbers and decimal strings ("8.4") get the language's separator. */
export function localNum(v, lang) {
  if (typeof v === 'number' && Number.isFinite(v) && !Number.isInteger(v)) return dec(v, 3, lang, true);
  if (lang === 'es' && typeof v === 'string' && /^-?\d+\.\d+$/.test(v)) return v.replace('.', ',');
  return v;
}
