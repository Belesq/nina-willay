import { useEffect, useRef, useState } from 'react';
import { CircleMarker, Tooltip } from 'react-leaflet';
import { fmtShort } from '../engine/time.js';
import { useLang } from '../i18n/index.jsx';
import Badge from './Badge.jsx';

// Live NASA FIRMS VIIRS NRT detections (last 48 h) from our server proxy /api/firms. The key stays on the server.
export function useLiveFires(enabled) {
  const [state, setState] = useState({ status: 'idle' });
  const started = useRef(false);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  useEffect(() => {
    // Fetch once, the first time the map tab is shown.
    if (!enabled || started.current) return;
    started.current = true;
    setState({ status: 'loading' });
    fetch('/api/firms')
      .then(async (r) => {
        const body = await r.json().catch(() => null);
        if (!r.ok || !body?.ok) throw new Error(body?.error || (r.ok ? 'unexpected response' : `HTTP ${r.status}`));
        return body;
      })
      .then((data) => alive.current && setState({ status: 'ready', data }))
      .catch((e) => alive.current && setState({ status: 'error', error: e.message }));
  }, [enabled]);
  return state;
}

const CONF = { l: 'low', n: 'nominal', h: 'high' };

export function LiveFiresLayer({ detections }) {
  const { t } = useLang();
  return (detections ?? []).map((d, i) => (
    <CircleMarker
      key={`${d.time}-${d.lat}-${d.lon}-${i}`}
      center={[d.lat, d.lon]}
      radius={7}
      bubblingMouseEvents={false}
      pathOptions={{ color: '#111111', weight: 2, fillColor: '#ffd400', fillOpacity: 0.95 }}
    >
      <Tooltip direction="top" offset={[0, -6]}>
        {t('firmsLive.tooltip', { time: fmtShort(d.time), conf: t(`firmsLive.conf.${CONF[d.confidence] ?? 'nominal'}`) })}
      </Tooltip>
    </CircleMarker>
  ));
}

export function LiveFiresStatus({ state }) {
  const { t } = useLang();
  return (
    <div className="firms-live" aria-live="polite">
      <Badge type="real">{t('firmsLive.badge')}</Badge>{' '}
      <span className="live-swatch" aria-hidden="true" />{' '}
      {state.status === 'ready' && t(state.data.detections.length === 1 ? 'firmsLive.countOne' : state.data.detections.length ? 'firmsLive.count' : 'firmsLive.none', { n: state.data.detections.length, at: fmtShort(state.data.fetchedAt) })}
      {(state.status === 'loading' || state.status === 'idle') && t('firmsLive.loading')}
      {state.status === 'error' && <span className="error" role="alert">{t('firmsLive.error', { error: state.error })}</span>}
      <span className="meta"> {t('firmsLive.note')}</span>
    </div>
  );
}
