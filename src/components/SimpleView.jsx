import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n/index.jsx';
import { avoidAllDay, avoidRanges, voiceSpanish, whyLine } from '../lib/prevention.js';
import { yesterdayText } from '../lib/yesterday.js';
import { RECORDED } from '../engine/messages.js';
import { useYesterday } from './TrustPanel.jsx';
import Badge from './Badge.jsx';

const hh = (h) => String(h).padStart(2, '0');

// Four precaution pictograms (same meaning as the printed card).
const ICONS = {
  firebreak: (
    <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 30 L12 14 L20 30 L28 14 L36 30 L44 14" fill="none" stroke="#b4271b" strokeWidth="4" strokeLinejoin="round" /><path d="M4 40 H44" stroke="#1d1712" strokeWidth="5" strokeDasharray="6 4" /></svg>
  ),
  water: (
    <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 12 H34 L31 42 H13 Z" fill="#1f5f9e" /><path d="M24 4 C28 9 31 12 31 15 A7 7 0 0 1 17 15 C17 12 20 9 24 4 Z" fill="#6fa8dc" transform="translate(14 0) scale(.6)" /></svg>
  ),
  never: (
    <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="17" cy="12" r="6" fill="#1d1712" /><path d="M8 44 C8 28 26 28 26 44 Z" fill="#1d1712" /><path d="M36 22 C40 28 42 32 38 38 C34 42 28 40 28 34 C28 30 32 28 36 22 Z" fill="#d9481c" /></svg>
  ),
  willaq: (
    <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="16" cy="12" r="6" fill="#1d1712" /><path d="M6 44 C6 28 26 28 26 44 Z" fill="#1d1712" /><path d="M32 14 Q38 22 32 30 M37 9 Q46 22 37 35" fill="none" stroke="#1d1712" strokeWidth="3" strokeLinecap="round" /></svg>
  ),
};

function useSpeaker(summary) {
  const [state, setState] = useState('idle');
  const audio = useRef(null);
  useEffect(() => () => { audio.current?.pause(); window.speechSynthesis?.cancel(); }, []);
  const high = ['High', 'Very high'].includes(summary.peak?.level);
  const key = high ? 'alert_high' : 'alert_low';
  const recorded = RECORDED.has(key);
  const play = () => {
    audio.current?.pause();
    window.speechSynthesis?.cancel();
    setState('playing');
    if (recorded) {
      const a = new Audio(`/audio/${key}.mp3`);
      audio.current = a;
      a.onended = () => setState('idle');
      a.play().catch(() => setState('idle'));
      return;
    }
    if (!window.speechSynthesis) return setState('unavailable');
    const u = new SpeechSynthesisUtterance(voiceSpanish(summary));
    u.lang = 'es-ES';
    u.rate = 0.9;
    u.onend = () => setState('idle');
    u.onerror = () => setState('unavailable');
    window.speechSynthesis.speak(u);
  };
  return { play, state, recorded };
}

/** Big, plain view for the Willaq and the community: what to do today, why, and how far to trust it. */
export default function SimpleView({ summary, communities, selectedId, onSelect, error, onPrepare, children }) {
  const { t, lang } = useLang();
  const y = useYesterday(summary?.community?.id && communities.some((c) => c.id === summary.community.id) ? summary.community.id : communities[0].id);
  const speaker = useSpeaker(summary ?? { peak: null });
  const allDay = summary ? avoidAllDay(summary) : false;
  const ranges = summary ? avoidRanges(summary).map((r) => t('simple.range', { a: hh(r.start), b: hh(r.end) })).join(t('simple.and')) : '';
  return (
    <section className="simple-view" aria-labelledby="simple-h">
      <h2 id="simple-h">{t('simple.title')} · {communities.find(c => c.id === selectedId)?.name ?? summary?.community.name}</h2>
      <details className="simple-place">
        <summary>{lang === 'es' ? 'Cambiar comunidad' : 'Change community'}</summary>
      <div className="simple-communities" role="group" aria-label={t('simple.choose')}>
        {communities.map((c) => (
          <button key={c.id} type="button" aria-pressed={c.id === selectedId} onClick={event => {
            const group = event.currentTarget.closest('details');
            group.open = false;
            group.querySelector('summary').focus();
            window.speechSynthesis?.cancel();
            onSelect(c.id);
          }}>{c.name}</button>
        ))}
      </div>

      </details>
      {error && <p className="simple-error" role="alert">{t('simple.error')}</p>}
      {!summary && !error && <p className="simple-big" role="status">{t('simple.loading')}</p>}

      {summary && (
        <>
          <div className="simple-status" role="status">
            <svg className="simple-icon" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="46" fill="#b4271b" />
              <path d="M50 18 C62 34 70 44 70 58 A20 20 0 0 1 30 58 C30 48 38 42 42 32 C46 40 48 44 50 18 Z" fill="#fff" />
              <path d="M18 82 L82 18" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
            </svg>
            <p className="simple-avoid">
              {allDay ? t('simple.avoidAll') : t('simple.avoid', { ranges })}
            </p>
          </div>

          <p className="simple-permit">{t('simple.notPermit')}</p>
          <button type="button" className="simple-play" onClick={speaker.play} disabled={speaker.state === 'playing'}>
            <span aria-hidden="true">▶</span> {speaker.recorded ? t('simple.playQu') : t('simple.playEs')}
          </button>
          {speaker.state === 'unavailable' && <p role="status" className="simple-note">{lang === 'es' ? 'Este dispositivo no pudo leer el aviso. El texto está disponible arriba.' : 'This device could not read the alert. The text is available above.'}</p>}
          <button type="button" className="simple-prepare" onClick={onPrepare}>
            {lang === 'es' ? 'Preparar aviso con Willaq' : 'Prepare a Willaq warning'} →
          </button>
          {!speaker.recorded && <p className="simple-note"><Badge type="temp">{t('phone.tempShort')}</Badge> {t('simple.tempNote')}</p>}

          <div className="simple-block">
            <h3>{t('simple.why')}</h3>
            <p>{whyLine(summary, lang).replace(/^(Por qué|Why): /, '')}</p>
          </div>

          <details className="simple-block">
            <summary>{t('trust.yesterday')}</summary>
            <p>
              {y.status === 'ok'
                ? (yesterdayText(y.data, lang) ?? t('trust.noYesterday')).replace(/^(¿Acertamos ayer\?|Did we get yesterday right\?) /, '')
                : y.status === 'error' ? t('trust.error') : t('trust.loading')}
            </p>
          </details>

          <ul className="simple-pictos">
            {['firebreak', 'water', 'never', 'willaq'].map((k) => (
              <li key={k}>{ICONS[k]}<span>{t(`simple.p.${k}`)}</span></li>
            ))}
          </ul>

          {children}
          <p className="simple-disclaimer">{t('simple.disclaimer')}</p>
        </>
      )}
    </section>
  );
}
