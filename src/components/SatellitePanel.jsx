import { fmtShort, TIME_LABEL } from '../engine/time.js';
import { useState } from 'react';
import { CONFIDENCE_LEVELS } from '../engine/index.js';
import { levelOf } from './HotspotLayer.jsx';
import Badge from './Badge.jsx';
import { distanceKm } from '../lib/geo.js';

const NEAR_KM = 15;
const PAGE = 20;

const PRIORITY = {
  check_first: 'Check first',
  check: 'Check',
  monitor: 'Monitor (planned burn)',
  follow_official: 'Follow the official response',
};
const ORDER = { check_first: 0, follow_official: 1, check: 2, monitor: 3 };
const fmt = fmtShort;

export default function SatellitePanel({ satellite, checks, selectedId, onSelect, community }) {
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
        Satellite hotspots vs declared burns{' '}
        {satellite.kind === 'replay' ? <Badge type="replay">{satellite.label}</Badge> : <Badge type="demo">Mock hotspots</Badge>}
      </h2>
      <p className="sub">
        {checks.length} hotspots · {declared} planned (declared) · {checks.length - declared} undeclared. A hotspot is a heat
        signal seen from space, <strong>not a confirmed fire</strong>. Levels describe how much we know, not who is to blame.
        Source: {satellite.source}.
      </p>
      <ul className="levels" aria-label="Confidence levels">
        {CONFIDENCE_LEVELS.map((l) => (
          <li key={l.id}>
            <i className="swatch" style={{ background: l.color }} /> <strong>{l.label}</strong> — {l.text}
          </li>
        ))}
        <li><i className="swatch ring-solid" /> solid white ring = planned (declared) · <i className="swatch ring-dashed" /> dashed ring = undeclared</li>
      </ul>
      {community && (
        <p className={near.length ? 'meta' : 'empty'} aria-live="polite">
          {near.length
            ? `${near.length} of these within ${NEAR_KM} km of ${community.name}: ${near.length - nearUndeclared} planned (declared), ${nearUndeclared} undeclared.`
            : `No satellite hotspots within ${NEAR_KM} km of ${community.name} in this dataset. That does not prove there was no burn: satellites miss small and short burns, and clouds hide others.`}
        </p>
      )}
      {checks.length === 0 ? (
        <p className="empty">This dataset has no hotspots for the area.</p>
      ) : (
      <div className="chart-wrap">
        <table className="hotspots">
          <thead>
            <tr><th>Detected ({TIME_LABEL})</th><th>Status</th><th>Confidence</th><th>Priority</th><th>Satellite</th><th><span className="visually-hidden">Action</span></th></tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const lvl = levelOf(c.level);
              const sel = c.hotspot.id === selectedId;
              return (
                <tr key={c.hotspot.id} className={sel ? 'selected' : ''}>
                  <td data-label="Detected">{fmt(c.hotspot.time)}</td>
                  <td data-label="Status">{c.declared ? 'planned (declared)' : 'undeclared'}</td>
                  <td data-label="Confidence"><i className="swatch" style={{ background: lvl.color }} /> {lvl.label}</td>
                  <td data-label="Priority">{PRIORITY[c.priority]}</td>
                  <td data-label="Satellite" className="col-sat">{c.hotspot.instrument} {c.hotspot.satellite}</td>
                  <td className="col-action"><button type="button" className="btn-ghost" aria-pressed={sel} onClick={() => onSelect(c.hotspot.id)}>{sel ? 'Selected' : 'Explain'}</button></td>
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
            Showing {Math.min(rows.length, pool.length)} of {pool.length} {scope === 'near' && community ? `near ${community.name}` : 'in the whole area'}, most urgent first.
          </span>
          {pool.length > PAGE && (
            <button type="button" className="btn-ghost" onClick={() => setShowAll((s) => !s)}>{showAll ? 'Show fewer' : `Show all ${pool.length}`}</button>
          )}
          {community && (
            <button type="button" className="btn-ghost" onClick={() => { setScope((s) => (s === 'near' ? 'all' : 'near')); setShowAll(false); }}>
              {scope === 'near' ? `Whole area (${checks.length})` : `Only near ${community.name}`}
            </button>
          )}
        </div>
      )}
      <p className="meta">
        Cross-check rule: a hotspot counts as planned if a declaration is within 2 km and the detection time falls inside the
        declared window. Try it: declare a burn on the map near an undeclared hotspot, for its date and hour.
      </p>
    </section>
  );
}
