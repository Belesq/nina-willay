import { useState } from 'react';
import Badge from './Badge.jsx';
import { appendLog } from '../lib/auditLog.js';
import { fmtShort } from '../engine/time.js';
import { hotspotsNear, insidePilot, nearestCommunity, NEARBY_HOTSPOT_KM, roundPosition } from '../lib/location.js';
import { useLang } from '../i18n/index.jsx';

const km = (d) => d.toFixed(1);

// Optional "Use my location". Location is never requested on load: the user first reads what is sent, then the
// browser asks for permission. The position is rounded (~1 km), kept only in memory and never stored.
export default function LocationPanel({ communities, hotspots, myLoc, onInside, onClear }) {
  const { t } = useLang();
  const [step, setStep] = useState('idle'); // idle | explain | asking | outside | denied | unavailable
  const supported = typeof navigator !== 'undefined' && 'geolocation' in navigator;

  function locate() {
    if (!supported) return setStep('unavailable');
    setStep('asking');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = roundPosition(pos.coords); // the exact position is not kept anywhere
        const inside = insidePilot(p);
        appendLog({ type: 'location_used', text: t(inside ? 'loc.logInside' : 'loc.logOutside') });
        if (inside) {
          setStep('idle');
          onInside(p);
        } else {
          setStep('outside');
          onClear();
        }
      },
      (err) => setStep(err?.code === 1 ? 'denied' : 'unavailable'),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
    );
  }

  const near = myLoc ? nearestCommunity(myLoc, communities) : null;
  const spots = myLoc ? hotspotsNear(myLoc, hotspots) : [];

  return (
    <div className="loc-box">
      {!myLoc && step !== 'explain' && (
        <button type="button" className="btn-ghost" onClick={() => setStep('explain')} disabled={step === 'asking'}>
          📍 {step === 'asking' ? t('loc.asking') : t('loc.button')}
        </button>
      )}

      {step === 'explain' && (
        <div className="loc-explain" role="region" aria-label={t('loc.button')}>
          <p><strong>{t('loc.explain')}</strong></p>
          <p className="meta">{t('loc.explainMore')}</p>
          <div className="row">
            <button type="button" className="btn" onClick={locate}>{t('loc.continue')}</button>
            <button type="button" className="btn-ghost" onClick={() => setStep('idle')}>{t('loc.cancel')}</button>
          </div>
        </div>
      )}

      {step === 'outside' && <p className="meta loc-msg" role="status">{t('loc.outside')}</p>}
      {step === 'denied' && <p className="meta loc-msg" role="status">{t('loc.denied')}</p>}
      {step === 'unavailable' && <p className="meta loc-msg" role="status">{t('loc.unavailable')}</p>}

      {myLoc && (
        <div className="loc-result" role="status">
          <p>
            <strong>{t('loc.inside')}</strong> <Badge type="approx">{t('loc.rounded')}</Badge>
          </p>
          {near && <p>{t('loc.nearest', { name: near.community.name, km: km(near.km) })}</p>}
          <p>
            {t('loc.hotspots', { n: spots.length, km: NEARBY_HOTSPOT_KM })} <Badge type="replay" />
          </p>
          {spots.length > 0 && (
            <ul className="loc-spots">
              {spots.slice(0, 5).map(({ hotspot, km: d }) => (
                <li key={hotspot.id}>{t('loc.spot', { km: km(d), when: fmtShort(hotspot.time) })}</li>
              ))}
            </ul>
          )}
          <p className="meta">{t('loc.notConfirmed')}</p>
          <button type="button" className="btn-ghost" onClick={() => { setStep('idle'); onClear(near?.community.id); }}>
            {t('loc.remove')}
          </button>
        </div>
      )}
    </div>
  );
}
