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
  const nearUndeclared = near.filter((c) => !c.declared).length;
  const [scope, setScope] = useState('near');
  const [showAll, setShowAll] = useState(false);
  const pool = scope === 'near' && community ? near : checks;
  const sorted = [...pool].sort((a, b) => ORDER[a.priority] - ORDER[b.priority] || b.hotspot.time.localeCompare(a.hotspot.time));
  let rows = showAll ? sorted : sorted.slice(0, PAGE);
  const selected = checks.find((c) => c.hotspot.id === selectedId);
  if (selected && !rows.includes(selected)) rows = [selected, ...rows];
  const declared = checks.filter((c) => c.declared).length;
  return (
    <section className="panel col-12" aria-labelledby="sat-h">
      <h2 id="sat-h">
        {t('dash.satTitle')}{' '}
        {satellite.kind === 'replay' ? <Badge type="replay">{satellite.range ? t('sat.replayLabel', { range: lang === 'es' ? satellite.range.replace(' to ', ' al ') : satellite.range }) : satellite.label}</Badge> : <Badge type="demo">{t('sat.mock')}</Badge>}
      </h2>
      <Glossary terms={['viirs', 'replay']} />
      <p className="sub">
        {rich(t('sat.sub', { n: checks.length, d: declared, u: checks.length - declared, source: satellite.source }))} <Badge type="demo" />
      </p>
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
            ? t('sat.near', { n: near.length, km: NEAR_KM, name: community.name, d: near.length - nearUndeclared, u: nearUndeclared })
            : t('sat.noneNear', { km: NEAR_KM, name: community.name })}
          {near.length ? <> <Badge type="demo" /></> : null}
        </p>
      )}
      {checks.length === 0 ? (
        <p className="empty">{t('sat.empty')}</p>
      ) : (
      <div className="chart-wrap">
        <table className="hotspots">
          <thead>
            <tr><th>{t('sat.cols.detected')} ({t('time')})</th><th>{t('sat.cols.status')}</th><th>{t('sat.cols.confidence')}</th><th>{t('sat.cols.priority')}</th><th>{t('sat.cols.satellite')}</th><th><span className="visually-hidden">{t('sat.cols.action')}</span></th></tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const lvl = levelOf(c.level);
              const sel = c.hotspot.id === selectedId;
              return (
                <tr key={c.hotspot.id} className={sel ? 'selected' : ''}>
                  <td data-label={t('sat.cols.detected')}>{fmt(c.hotspot.time)}</td>
                  <td data-label={t('sat.cols.status')}>{c.declared ? t('hotspot.planned') : t('hotspot.undeclared')}</td>
                  <td data-label={t('sat.cols.confidence')}><i className="swatch" style={{ background: lvl.color }} /> {t(`conf.${lvl.id}.label`)}</td>
                  <td data-label={t('sat.cols.priority')}>{t(`sat.priority.${c.priority}`)}</td>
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
            {t('sat.showing', { n: Math.min(rows.length, pool.length), total: pool.length, scope: scope === 'near' && community ? t('sat.scopeNear', { name: community.name }) : t('sat.scopeAll') })}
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
      <p className="meta">
        {t('sat.rule')}
      </p>
    </section>
  );
}
