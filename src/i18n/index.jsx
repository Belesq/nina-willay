// Small EN/ES dictionary + React context. No i18n library. Default English (judges); the choice is kept in localStorage.
import { localNum, setNumLang } from '../lib/num.js';
import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from './en.js';
import es from './es.js';
import { setTimeLang } from '../engine/time.js';

export const STRINGS = { en, es };
export const LANGS = [
  { id: 'en', short: 'EN', name: 'English' },
  { id: 'es', short: 'ES', name: 'Español' },
];
const KEY = 'ninawillay.lang.v1';

function storedLang() {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'es' || v === 'en') return v;
    return isSimplePath() ? 'es' : 'en'; // Simple mode is for the community: Spanish first
  } catch {
    return 'en';
  }
}

export function isSimplePath() {
  try {
    const p = window.location.pathname.replace(/\/+$/, '');
    const mobileHome = !p && !window.location.hash && !window.location.search && window.matchMedia?.('(max-width: 600px)').matches;
    return mobileHome || p === '/simple' || p === '/explica' || window.location.hash === '#simple';
  } catch {
    return false;
  }
}

const get = (lang, key) => key.split('.').reduce((o, k) => (o == null ? o : o[k]), STRINGS[lang]);

/** Text for a key, with {name} placeholders filled. Falls back to English, then to the key itself. */
export function translate(lang, key, vars) {
  let s = get(lang, key);
  if (s == null) s = get('en', key);
  if (s == null) return key;
  if (typeof s === 'string' && vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] == null ? m : localNum(vars[k], lang)));
  return s;
}

const DEFAULT_TAGS = {
  b: (c) => <strong>{c}</strong>,
  em: (c) => <em>{c}</em>,
  code: (c) => <code>{c}</code>,
};
/** Turns '<b>x</b>', '<em>', '<code>' and named tags (given in `tags`, e.g. links) into React elements. No nesting. */
export function rich(text, tags = {}) {
  const out = [];
  const re = /<(\w+)>(.*?)<\/\1>/gs;
  let last = 0;
  let m;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const fn = tags[m[1]] ?? DEFAULT_TAGS[m[1]];
    out.push(<Fragment key={i++}>{fn ? fn(m[2]) : m[2]}</Fragment>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const initial = storedLang();
setTimeLang(initial);

const LangContext = createContext({ lang: 'en', setLang: () => {}, t: (k, v) => translate('en', k, v) });

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(initial);
  setNumLang(lang);
  const setLang = useCallback((l) => {
    setTimeLang(l); // before the re-render, so dates use the new month names
    setLangState(l);
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* private mode: the choice lasts until reload */
    }
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const value = useMemo(() => ({ lang, setLang, t: (k, v) => translate(lang, k, v) }), [lang, setLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
export { LangContext };
