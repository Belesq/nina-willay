import { useEffect, useRef, useState } from 'react';
import { TIME_LABEL } from '../engine/time.js';
import { buildSMS, quechuaFragments } from '../engine/index.js';
import { appendLog } from '../lib/auditLog.js';
import Badge from './Badge.jsx';

const MODE_LABEL = {
  recording: 'recorded file',
  tts: 'browser text-to-speech (Spanish)',
  silent: 'silent placeholder',
};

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
      const voice = spanishVoice();
      if (!window.speechSynthesis || !voice) return silent();
      const u = new SpeechSynthesisUtterance(f.es);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = 0.95;
      u.onend = () => done('tts');
      u.onerror = () => done('tts');
      ctl.cleanup = () => window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    };
    const audio = new Audio(f.file);
    ctl.cleanup = () => audio.pause();
    audio.onended = () => done('recording');
    audio.onerror = () => tts();
    audio.play().catch(() => tts());
  });
}

export default function PhoneSimulator({ summary }) {
  const [view, setView] = useState('sms');
  const [callState, setCallState] = useState('idle'); // idle | ringing | active | ended
  const [current, setCurrent] = useState(-1);
  const [modes, setModes] = useState({});
  const ctl = useRef({ cancelled: false, cleanup: null });
  const fragments = quechuaFragments(summary);
  const sms = buildSMS(summary);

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
    ctl.current = { cancelled: false, cleanup: null };
    setCallState('active');
    appendLog({ type: 'call_simulated', community: summary.community.name, text: `Simulated voice call started (${fragments.length} fragments, TEMP AUDIO)` });
    for (let i = 0; i < fragments.length; i++) {
      if (ctl.current.cancelled) return;
      setCurrent(i);
      const mode = await playFragment(fragments[i], ctl.current);
      setModes((m) => ({ ...m, [i]: mode }));
    }
    if (!ctl.current.cancelled) {
      setCallState('ended');
      setCurrent(-1);
      appendLog({ type: 'call_simulated', community: summary.community.name, text: 'Simulated voice call completed' });
    }
  }

  function hangUp(log = true) {
    ctl.current.cancelled = true;
    ctl.current.cleanup?.();
    if (log && callState === 'active') {
      appendLog({ type: 'call_simulated', community: summary.community.name, text: 'Simulated voice call hung up early' });
    }
    setCallState((s) => (s === 'idle' ? 'idle' : 'ended'));
    setCurrent(-1);
  }

  return (
    <section className="panel col-12" aria-labelledby="phone-h">
      <h2 id="phone-h">
        Phone simulator <Badge type="temp">TEMP AUDIO, native Quechua recording pending</Badge> <Badge type="demo">Simulator</Badge>
      </h2>
      <p className="sub">
        What a community member would receive. Judges can't receive real calls from our Twilio trial account (it only calls
        verified numbers), so this is a simulator. Nothing is sent. Hours are {TIME_LABEL}.
      </p>
      <div className="phone-layout">
        <div className="phone" aria-label="Simulated phone">
          <div className="phone-notch" aria-hidden="true" />
          <div className="phone-tabs" role="tablist" aria-label="Phone view">
            <button type="button" role="tab" aria-selected={view === 'sms'} onClick={() => setView('sms')}>SMS</button>
            <button type="button" role="tab" aria-selected={view === 'call'} onClick={() => setView('call')}>Voice call</button>
          </div>
          {view === 'sms' ? (
            <div className="phone-screen" role="tabpanel">
              <p className="phone-sender">NINA WILLAY</p>
              <p className="sms">{sms}</p>
              <p className="phone-meta">{sms.length} characters · {sms.length > 160 ? '2 SMS' : '1 SMS'}</p>
            </div>
          ) : (
            <div className="phone-screen call" role="tabpanel">
              <p className="phone-sender">Nina Willay</p>
              <p className="phone-meta" aria-live="polite">
                {callState === 'idle' && 'No call yet'}
                {callState === 'ringing' && 'Incoming call…'}
                {callState === 'active' && `Playing fragment ${current + 1} of ${fragments.length}`}
                {callState === 'ended' && 'Call ended'}
              </p>
              <div className="call-buttons">
                {(callState === 'idle' || callState === 'ended') && (
                  <button type="button" className="btn" onClick={ring}>Simulate incoming call</button>
                )}
                {callState === 'ringing' && (
                  <button type="button" className="call-answer" onClick={answer}>Answer</button>
                )}
                {(callState === 'ringing' || callState === 'active') && (
                  <button type="button" className="call-hangup" onClick={() => hangUp()}>Hang up</button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="transcript">
          <h3>Call transcript <span className="meta">(QU / ES / EN)</span></h3>
          <ol>
            {fragments.map((f, i) => (
              <li key={`${f.key}-${i}`} className={i === current ? 'playing' : ''} aria-current={i === current ? 'true' : undefined}>
                <code>{f.key}</code>
                <span lang="qu" className={f.qu ? '' : 'pending'}>QU: {f.qu ?? 'native recording pending'}</span>
                <span lang="es">ES: {f.es}</span>
                <span lang="en">EN: {f.en}</span>
                {modes[i] && <span className="meta">played: {MODE_LABEL[modes[i]]}</span>}
              </li>
            ))}
          </ol>
          <p className="meta">
            Fragments are reusable recordings (one per key) so a native speaker records a fixed set once. Until then the
            simulator uses the browser's Spanish voice or silence. Quechua text is not machine-translated.
          </p>
        </div>
      </div>
    </section>
  );
}
