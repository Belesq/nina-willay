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
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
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
  const { t, lang } = useLang();
  return (detections ?? []).map((d, i) => {
    const confidence = t(`firmsLive.conf.${CONF[d.confidence] ?? 'nominal'}`);
    const time = fmtShort(d.time);
    const coords = `${d.lat.toFixed(2)}, ${d.lon.toFixed(2)}`;
    const label = lang === 'es'
      ? `Detección satelital NASA FIRMS NRT en vivo, confianza ${confidence}, ${time}, ubicación aproximada ${coords}. No es un incendio confirmado.`
      : `Live NASA FIRMS NRT satellite detection, ${confidence} confidence, ${time}, approximate location ${coords}. This is not a confirmed fire.`;
    const setRef = (layer) => {
      const marker = layer?.getElement();
      if (!marker) return;
      marker.setAttribute('tabindex', '0');
      marker.setAttribute('role', 'img');
      marker.setAttribute('aria-label', label);
      marker.setAttribute('title', label);
      marker.onfocus = () => layer.openTooltip();
      marker.onblur = () => layer.closeTooltip();
    };
    return (
    <CircleMarker
      ref={setRef}
      key={`${d.time}-${d.lat}-${d.lon}-${i}`}
      center={[d.lat, d.lon]}
      radius={7}
      bubblingMouseEvents={false}
      pathOptions={{ color: '#111111', weight: 2, fillColor: '#ffd400', fillOpacity: 0.95 }}
    >
      <Tooltip direction="top" offset={[0, -6]}>
        {t('firmsLive.tooltip', { time, conf: confidence })} · {coords}
      </Tooltip>
    </CircleMarker>
    );
  });
}

export function LiveFiresStatus({ state }) {
  const { t, lang } = useLang();
  const es = lang === 'es';
  const nrtCount = state.status === 'ready' ? state.data.detections.length : null;
  const hasNrtPoints = nrtCount > 0;
  return (
    <div className="firms-live" aria-live="polite">
      {hasNrtPoints && <><Badge type="real">{t('firmsLive.badge')}</Badge>{' '}
        <span className="live-swatch" aria-hidden="true" />{' '}
        <span>{es ? 'Puntos amarillos: NASA FIRMS NRT de las últimas 48 h.' : 'Yellow points: NASA FIRMS NRT from the last 48 hours.'}</span>{' '}
      </>}
      {state.status === 'ready' && nrtCount === 0 && (
        <span>{es
          ? 'NASA FIRMS NRT consultado: sin detecciones en las últimas 48 h, no hay puntos amarillos actuales. El replay histórico es una capa separada.'
          : 'NASA FIRMS NRT checked: no detections in the last 48 hours, so there are no current yellow points. Historical replay is a separate layer.'}</span>
      )}
      {hasNrtPoints && t(nrtCount === 1 ? 'firmsLive.countOne' : 'firmsLive.count', { n: nrtCount, at: fmtShort(state.data.fetchedAt) })}
      {(state.status === 'loading' || state.status === 'idle') && (
        <span>{es
          ? 'Datos NASA FIRMS NRT actuales pendientes; la capa histórica está separada.'
          : 'Current NASA FIRMS NRT data pending; the historical layer is separate.'}</span>
      )}
      {state.status === 'error' && (
        <span role="status">{es
          ? 'NASA FIRMS NRT actual no disponible; no se puede determinar si hubo detecciones. El replay histórico es una capa separada.'
          : 'Current NASA FIRMS NRT unavailable; detections cannot be determined. Historical replay is a separate layer.'}</span>
      )}
      {hasNrtPoints && <span className="meta"> {t('firmsLive.note')}</span>}
    </div>
  );
}
