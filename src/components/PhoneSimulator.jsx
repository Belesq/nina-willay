import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n/index.jsx';
import { smsShort, voiceFragments } from '../lib/prevention.js';
import { appendLog } from '../lib/auditLog.js';
import Badge from './Badge.jsx';


function spanishVoice() {
  const voices = window.speechSynthesis?.getVoices?.() ?? [];
  return voices.find((v) => v.lang?.toLowerCase().startsWith('es')) ?? null;
}

// Plays one fragment: recorded file → Spanish TTS → silent timer. Resolves with the mode used.
function playFragment(f, ctl) {
  return new Promise((resolve) => {
    const done = (mode) => {
      ctl.cleanup = null;
      resolve(mode);
    };
    const silent = () => {
      const ms = Math.max(900, f.es.split(/\s+/).length * 420);
      const t = setTimeout(() => done('silent'), ms);
      ctl.cleanup = () => clearTimeout(t);
    };
    const tts = () => {
      if (!window.speechSynthesis) return silent();
      // Phones often report no voices until later: without a matching voice, ask for Spanish and let the
      // browser pick its default voice instead of staying silent.
      const voice = spanishVoice();
      const u = new SpeechSynthesisUtterance(f.es);
      if (voice) u.voice = voice;
      u.lang = voice?.lang ?? 'es-ES';
      u.rate = 0.95;
      u.onend = () => done('tts');
      u.onerror = () => done('tts');
      ctl.cleanup = () => window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    };
    // TEMP fragments have no recording yet: go straight to speech (no 404, and no delay that makes phones
    // treat the speech as not started by the user's tap).
    if (f.temp) return tts();
    const audio = new Audio(f.file);
    ctl.cleanup = () => audio.pause();
    audio.onended = () => done('recording');
    audio.onerror = () => tts();
    audio.play().catch(() => tts());
  });
}

export default function PhoneSimulator({ summary }) {
  const { t, lang } = useLang();
  const [view, setView] = useState('sms');
  const [callState, setCallState] = useState('idle'); // idle | ringing | active | ended
  const [current, setCurrent] = useState(-1);
  const [modes, setModes] = useState({});
  const ctl = useRef({ cancelled: false, cleanup: null });
  const fragments = voiceFragments(summary);
  const sms = smsShort(summary); // exactly what the server sends

  // Browsers load TTS voices lazily: ask early so the first fragment can use them.
  useEffect(() => {
    window.speechSynthesis?.getVoices?.();
  }, []);

  // Reset when the summary changes.
  useEffect(() => () => hangUp(false), [summary]); // eslint-disable-line react-hooks/exhaustive-deps

  function ring() {
    setView('call');
    setCallState('ringing');
    setCurrent(-1);
    setModes({});
  }

  async function answer() {
    // Unlock speech inside the tap itself (iOS and Android only allow it from a user gesture).
    try {
      window.speechSynthesis?.cancel();
      window.speechSynthesis?.resume();
      window.speechSynthesis?.speak(new SpeechSynthesisUtterance(' '));
    } catch {
      /* no speech support: fragments fall back to the silent timer */
    }
    ctl.current = { cancelled: false, cleanup: null };
    setCallState('active');
    appendLog({ type: 'call_simulated', community: summary.community.name, text: t('phone.logStarted', { n: fragments.length }) });
    for (let i = 0; i < fragments.length; i++) {
      if (ctl.current.cancelled) return;
      setCurrent(i);
      const mode = await playFragment(fragments[i], ctl.current);
      setModes((m) => ({ ...m, [i]: mode }));
    }
    if (!ctl.current.cancelled) {
      setCallState('ended');
      setCurrent(-1);
      appendLog({ type: 'call_simulated', community: summary.community.name, text: t('phone.logDone') });
    }
  }

  function hangUp(log = true) {
    ctl.current.cancelled = true;
    ctl.current.cleanup?.();
    if (log && callState === 'active') {
      appendLog({ type: 'call_simulated', community: summary.community.name, text: t('phone.logHung') });
    }
    setCallState((s) => (s === 'idle' ? 'idle' : 'ended'));
    setCurrent(-1);
  }

  return (
    <section className="panel col-12" aria-labelledby="phone-h">
      <h2 id="phone-h">
        {t('phone.title')} {fragments.some((f) => f.temp) && <Badge type="temp">{t('phone.tempBadge')}</Badge>}{fragments.some((f) => !f.temp) && <> <Badge type="real">{t('phone.recordedBadge')}</Badge></>} <Badge type="demo">{t('phone.simulator')}</Badge>
      </h2>
      <p className="sub">{t('phone.sub', { tz: t('time') })}</p>
      <div className="phone-layout">
        <div className="phone" aria-label={t('phone.phone')}>
          <div className="phone-notch" aria-hidden="true" />
          <div className="phone-tabs" role="tablist" aria-label={t('phone.view')}>
            <button type="button" role="tab" aria-selected={view === 'sms'} onClick={() => setView('sms')}>SMS</button>
            <button type="button" role="tab" aria-selected={view === 'call'} onClick={() => setView('call')}>{t('phone.voice')}</button>
          </div>
          {view === 'sms' ? (
            <div className="phone-screen" role="tabpanel">
              <p className="phone-sender">NINA WILLAY</p>
              <p className="sms" lang="es">{sms}</p>
              <p className="phone-meta">{t('phone.chars', { n: sms.length, count: sms.length > 160 ? '2 SMS' : '1 SMS' })}</p>
            </div>
          ) : (
            <div className="phone-screen call" role="tabpanel">
              <p className="phone-sender">Nina Willay</p>
              <p className="phone-meta" aria-live="polite">
                {callState === 'idle' && t('phone.noCall')}
                {callState === 'ringing' && t('phone.incoming')}
                {callState === 'active' && t('phone.playing', { n: current + 1, total: fragments.length })}
                {callState === 'ended' && t('phone.ended')}
              </p>
              <div className="call-buttons">
                {(callState === 'idle' || callState === 'ended') && (
                  <button type="button" className="btn" onClick={ring}>{t('phone.simulate')}</button>
                )}
                {callState === 'ringing' && (
                  <button type="button" className="call-answer" onClick={answer}>{t('phone.answer')}</button>
                )}
                {(callState === 'ringing' || callState === 'active') && (
                  <button type="button" className="call-hangup" onClick={() => hangUp()}>{t('phone.hangup')}</button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="transcript">
          <h3>{t('phone.transcript')} <span className="meta">(QU / ES / EN)</span></h3>
          <ol>
            {fragments.map((f, i) => (
              <li key={`${f.key}-${i}`} className={i === current ? 'playing' : ''} aria-current={i === current ? 'true' : undefined}>
                <code>{f.key}</code> {f.temp ? <Badge type="temp">{t('phone.tempShort')}</Badge> : <Badge type="real">{t('phone.recordedShort')}</Badge>}
                <span lang="qu" className={f.qu ? '' : 'pending'}>QU: {f.qu ?? t('phone.quPending')}</span>
                <span lang="es">ES: {f.es}</span>
                <span lang="en">EN: {f.en}</span>
                {modes[i] && <span className="meta">{t('phone.played', { mode: t(`phone.mode.${modes[i]}`) })}</span>}
              </li>
            ))}
          </ol>
          <p className="meta">{t('phone.note')}</p>
        </div>
      </div>
    </section>
  );
}
