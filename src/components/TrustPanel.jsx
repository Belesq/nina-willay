import Glossary from './Glossary.jsx';
import { stationText } from '../lib/station.js';
import { useEffect, useState } from 'react';
import Badge from './Badge.jsx';
import { useLang } from '../i18n/index.jsx';
import { gustCaveat, whyLine } from '../lib/prevention.js';
import { yesterdayText } from '../lib/yesterday.js';
import { probabilityFor } from '../lib/probability.js';
import { similarDay, similarText } from '../lib/similar.js';
import { useLiveLog } from '../lib/liveLog.js';

const SIGNS = ['pasto', 'viento', 'humo'];

function useStation() {
  const [state, setState] = useState({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    fetch('/api/station')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data) => alive && setState({ status: data?.ok ? 'ok' : 'error', data }))
      .catch(() => alive && setState({ status: 'error' }));
    return () => { alive = false; };
  }, []);
  return state;
}

export function useYesterday(cid) {
  const [state, setState] = useState({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    setState({ status: 'loading' });
    fetch(`/api/yesterday?community=${encodeURIComponent(cid)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data) => alive && setState({ status: data?.ok ? 'ok' : 'error', data }))
      .catch(() => alive && setState({ status: 'error' }));
    return () => { alive = false; };
  }, [cid]);
  return state;
}

function useSimilar(summary, weather) {
  const [data, setData] = useState(null);
  useEffect(() => {
    let alive = true;
    import('../data/similar_days.json').then((m) => alive && setData(m.default ?? m));
    return () => { alive = false; };
  }, []);
  const prob = weather ? probabilityFor(summary.community, weather, summary.date) : null;
  return data && prob ? similarDay(summary.community.id, prob.features, data, summary.date) : null;
}

/**
 * Trust strip under the headline: why (same numbers as every message), did we get yesterday right
 * (pre-registered check, misses included), a similar past day (historical) and what the community sees.
 */
export default function TrustPanel({ summary, weather }) {
  const { t, lang } = useLang();
  const cid = summary.community.id;
  const known = ['calca', 'pisac', 'urubamba', 'ollantaytambo', 'chinchero'].includes(cid);
  const y = useYesterday(known ? cid : 'calca');
  const similar = useSimilar(summary, weather);
  const { data: log } = useLiveLog();
  const today = log?.rows?.find((r) => r.community === cid && r.date === summary.date);
  const signs = today?.signs;
  const days = y.data?.days ?? [];
  const station = useStation();
  const windYes = signs?.viento?.yes ?? 0;
  return (
    <section className="panel col-12 trust-panel" aria-labelledby="trust-h">
      <h2 id="trust-h">{t('trust.title')} <Badge type="experimental" /></h2>
      <Glossary terms={['metar']} />
      <p className="trust-why">{whyLine(summary, lang)}</p>
      {gustCaveat(summary, lang) && <p className="meta">{gustCaveat(summary, lang)}</p>}
      <p className="meta trust-wind-signs">{t('trust.windSigns', { n: windYes })}</p>

      {known && (
        <div className="trust-block">
          <h3>{t('trust.yesterday')} <Badge type="real">{t('trust.verified')}</Badge></h3>
          {y.status === 'loading' && <p className="meta" role="status">{t('trust.loading')}</p>}
          {y.status === 'error' && <p className="error" role="alert">{t('trust.error')}</p>}
          {y.status === 'ok' && (
            <>
              <p>{yesterdayText(y.data, lang) ?? t('trust.noYesterday')}</p>
              <ol className="trust-dots" aria-label={t('trust.dots', { hits: y.data.hits, total: y.data.total })}>
                {days.map((d) => (
                  <li key={d.date} className={d.hit ? 'hit' : 'miss'} title={`${d.date}: ${d.hit ? '✔' : '✘'}`}>{d.hit ? '✔' : '✘'}</li>
                ))}
              </ol>
              <p className="meta">{t('trust.method')}</p>
              {station.status === 'ok' && station.data.yesterday && (
                <p className="trust-station"><Badge type="real">{t('trust.stationBadge')}</Badge> {stationText(station.data.yesterday, lang)}</p>
              )}
              {station.status === 'error' && <p className="error" role="alert">{t('trust.stationError')}</p>}
            </>
          )}
        </div>
      )}

      {similar && (
        <div className="trust-block">
          <h3>{t('trust.similar')} <Badge type="replay">{t('trust.historical')}</Badge></h3>
          <p>{similarText(similar, lang)}</p>
          <p className="meta">{t('trust.similarNote')}</p>
        </div>
      )}

      <div className="trust-block">
        <h3>{t('trust.community')} <Badge type="real">Telegram</Badge></h3>
        {signs && SIGNS.some((k) => signs[k].yes + signs[k].no) ? (
          <ul className="trust-signs">
            {SIGNS.map((k) => (
              <li key={k}>{t(`trust.signs.${k}`)}: {t('trust.yes')} {signs[k].yes} · {t('trust.no')} {signs[k].no}</li>
            ))}
          </ul>
        ) : (
          <p className="meta">{t('trust.noSigns')}</p>
        )}
        <p className="meta">{t('trust.signsNote')}</p>
      </div>
    </section>
  );
}
