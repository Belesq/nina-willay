import { CONFIDENCE_LEVELS } from '../engine/index.js';
import { levelOf } from './HotspotLayer.jsx';
import Badge from './Badge.jsx';
import { distanceKm } from '../lib/geo.js';

const NEAR_KM = 15;

const PRIORITY = {
  check_first: 'Check first',
  check: 'Check',
  monitor: 'Monitor (planned burn)',
  follow_official: 'Follow the official response',
};
const ORDER = { check_first: 0, follow_official: 1, check: 2, monitor: 3 };
const fmt = (iso) => new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function SatellitePanel({ satellite, checks, selectedId, onSelect, community }) {
  const near = community ? checks.filter((c) => distanceKm(c.hotspot, community) <= NEAR_KM) : checks;
  const nearUndeclared = near.filter((c) => !c.declared).length;
  const sorted = [...checks].sort((a, b) => ORDER[a.priority] - ORDER[b.priority]);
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
            <tr><th>Detected</th><th>Status</th><th>Confidence</th><th>Priority</th><th>Satellite</th><th></th></tr>
          </thead>
          <tbody>
            {sorted.map((c) => {
              const lvl = levelOf(c.level);
              const sel = c.hotspot.id === selectedId;
              return (
                <tr key={c.hotspot.id} className={sel ? 'selected' : ''}>
                  <td>{fmt(c.hotspot.time)}</td>
                  <td>{c.declared ? 'planned (declared)' : 'undeclared'}</td>
                  <td><i className="swatch" style={{ background: lvl.color }} /> {lvl.label}</td>
                  <td>{PRIORITY[c.priority]}</td>
                  <td>{c.hotspot.instrument} {c.hotspot.satellite}</td>
                  <td><button type="button" className="btn-ghost" aria-pressed={sel} onClick={() => onSelect(c.hotspot.id)}>{sel ? 'Selected' : 'Explain'}</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
      <p className="meta">
        Cross-check rule: a hotspot counts as planned if a declaration is within 2 km and the detection time falls inside the
        declared window. Try it: declare a burn on the map near an undeclared hotspot, for its date and hour.
      </p>
    </section>
  );
}
