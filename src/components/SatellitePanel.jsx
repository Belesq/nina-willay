import Glossary from './Glossary.jsx';
import { fmtShort } from '../engine/time.js';
import { rich, useLang } from '../i18n/index.jsx';
import { useState } from 'react';
import { CONFIDENCE_LEVELS } from '../engine/index.js';
import { levelOf } from './HotspotLayer.jsx';
import Badge from './Badge.jsx';
import { distanceKm } from '../lib/geo.js';

const NEAR_KM = 15;
const PAGE = 20;

const ORDER = { check_first: 0, follow_official: 1, check: 2, monitor: 3 };
const fmt = fmtShort;

export default function SatellitePanel({ satellite, checks, selectedId, onSelect, community }) {
  const { t, lang } = useLang();
  const near = community ? checks.filter((c) => distanceKm(c.hotspot, community) <= NEAR_KM) : checks;
  const nearDemoMatched = near.filter((c) => c.declaration && !c.declaration.telegram).length;
  const nearTelegramMatched = near.filter((c) => c.declaration?.telegram).length;
  const nearUnmatched = near.length - nearDemoMatched - nearTelegramMatched;
  const [scope, setScope] = useState('near');
  const [showAll, setShowAll] = useState(false);
  const pool = scope === 'near' && community ? near : checks;
  const sorted = [...pool].sort((a, b) => ORDER[a.priority] - ORDER[b.priority] || b.hotspot.time.localeCompare(a.hotspot.time));
  let rows = showAll ? sorted : sorted.slice(0, PAGE);
  const selected = checks.find((c) => c.hotspot.id === selectedId);
  if (selected && !rows.includes(selected)) rows = [selected, ...rows];
  const demoMatched = checks.filter((c) => c.declaration && !c.declaration.telegram).length;
  const telegramMatched = checks.filter((c) => c.declaration?.telegram).length;
  const unmatched = checks.length - demoMatched - telegramMatched;
  return (
    <section className="panel col-12" aria-labelledby="sat-h">
      <h2 id="sat-h">
        {t('dash.satTitle')}{' '}
        {satellite.kind === 'replay' ? <Badge type="replay">{satellite.range ? t('sat.replayLabel', { range: lang === 'es' ? satellite.range.replace(' to ', ' al ') : satellite.range }) : satellite.label}</Badge> : <Badge type="demo">{t('sat.mock')}</Badge>}
      </h2>
      <Glossary terms={['viirs', 'replay']} />
      {satellite.kind === 'replay' && <p className="meta">{lang === 'es'
        ? 'CAPA HISTÓRICA · Las prioridades ordenan qué revisar dentro de este archivo. No indican urgencia actual ni fuego confirmado.'
        : 'HISTORICAL LAYER · Priorities sort what to review in this archive. They do not indicate current urgency or a confirmed fire.'}</p>}
      <p className="sub">{satellite.kind === 'replay'
        ? lang === 'es'
          ? `Archivo histórico NASA FIRMS: ${checks.length} detecciones. ${demoMatched} coincidieron con una declaración local demo; ${telegramMatched} con un aviso de Telegram; ${unmatched} no tuvieron coincidencia. El emparejamiento usa hasta 2 km y horario coincidente; no confirma un incendio. Fuente: ${satellite.source}.`
          : `NASA FIRMS historical archive: ${checks.length} detections. ${demoMatched} matched a local demo declaration; ${telegramMatched} matched a Telegram notice; ${unmatched} had no match. Matching uses up to 2 km and overlapping times; it does not confirm a fire. Source: ${satellite.source}.`
        : lang === 'es'
          ? `Replay de demostración: ${checks.length} puntos inventados para probar la interfaz, sin datos de NASA FIRMS. ${demoMatched} coinciden con una declaración local demo; ${unmatched} no tienen coincidencia.`
          : `Demo replay: ${checks.length} invented points for testing the interface, with no NASA FIRMS data. ${demoMatched} match a local demo declaration; ${unmatched} have no match.`}</p>
      <ul className="levels" aria-label={t('sat.levels')}>
        {CONFIDENCE_LEVELS.map((l) => (
          <li key={l.id}>
            <i className="swatch" style={{ background: l.color }} /> <strong>{t(`conf.${l.id}.label`)}</strong> — {t(`conf.${l.id}.text`)}
          </li>
        ))}
        <li><i className="swatch ring-solid" /> {t('sat.ringSolid')} · <i className="swatch ring-dashed" /> {t('sat.ringDashed')}</li>
      </ul>
      {community && (
        <p className={near.length ? 'meta' : 'empty'} aria-live="polite">
          {near.length
            ? (lang === 'es'
              ? `${near.length} detecciones del archivo a menos de ${NEAR_KM} km de ${community.name}: ${nearDemoMatched} coincidieron con una declaración demo local, ${nearTelegramMatched} con un aviso de Telegram y ${nearUnmatched} no tuvieron coincidencia. Revisión histórica.`
              : `${near.length} archive detections within ${NEAR_KM} km of ${community.name}: ${nearDemoMatched} matched a local demo declaration, ${nearTelegramMatched} matched a Telegram notice, and ${nearUnmatched} had no match. Historical review.`)
            : t('sat.noneNear', { km: NEAR_KM, name: community.name })}
        </p>
      )}
      {checks.length === 0 ? (
        <p className="empty">{t('sat.empty')}</p>
      ) : (
      <div className="chart-wrap">
        <table className="hotspots">
          <thead>
            <tr><th>{t('sat.cols.detected')} ({t('time')})</th><th>{t('sat.cols.status')}</th><th>{t('sat.cols.confidence')}</th><th>{lang === 'es' ? 'Orden de revisión histórica' : 'Historical review order'}</th><th>{t('sat.cols.satellite')}</th><th><span className="visually-hidden">{t('sat.cols.action')}</span></th></tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const lvl = levelOf(c.level);
              const sel = c.hotspot.id === selectedId;
              return (
                <tr key={c.hotspot.id} className={sel ? 'selected' : ''}>
                  <td data-label={t('sat.cols.detected')}>{fmt(c.hotspot.time)}</td>
                  <td data-label={t('sat.cols.status')}>{c.declared
                    ? c.declaration?.telegram
                      ? (lang === 'es' ? 'Aviso Telegram' : 'Telegram notice')
                      : (lang === 'es' ? 'Declaración demo local' : 'Local demo declaration')
                    : lang === 'es' ? 'Sin coincidencia de declaración' : 'No matching declaration'}</td>
                  <td data-label={t('sat.cols.confidence')}><i className="swatch" style={{ background: lvl.color }} /> {t(`conf.${lvl.id}.label`)}</td>
                  <td data-label={lang === 'es' ? 'Orden de revisión histórica' : 'Historical review order'}>{t(`sat.priority.${c.priority}`)}</td>
                  <td data-label={t('sat.cols.satellite')} className="col-sat">{c.hotspot.instrument} {c.hotspot.satellite}</td>
                  <td className="col-action"><button type="button" className="btn-ghost" aria-pressed={sel} onClick={() => onSelect(c.hotspot.id)}>{sel ? t('sat.selected') : t('sat.explain')}</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
      {checks.length > 0 && (
        <div className="row table-controls">
          <span className="meta">
            {lang === 'es'
              ? `Se revisan ${Math.min(rows.length, pool.length)} de ${pool.length} detecciones, ordenadas para revisar el archivo histórico.`
              : `Reviewing ${Math.min(rows.length, pool.length)} of ${pool.length} detections, ordered for historical archive review.`}
          </span>
          {pool.length > PAGE && (
            <button type="button" className="btn-ghost" onClick={() => setShowAll((s) => !s)}>{showAll ? t('sat.showFewer') : t('sat.showAll', { n: pool.length })}</button>
          )}
          {community && (
            <button type="button" className="btn-ghost" onClick={() => { setScope((s) => (s === 'near' ? 'all' : 'near')); setShowAll(false); }}>
              {scope === 'near' ? t('sat.wholeArea', { n: checks.length }) : t('sat.onlyNear', { name: community.name })}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
