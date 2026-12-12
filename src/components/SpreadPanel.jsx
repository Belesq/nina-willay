import { Fragment } from 'react';
import { Rectangle, Tooltip } from 'react-leaflet';
import Badge from './Badge.jsx';
import { appendLog } from '../lib/auditLog.js';

// Slot for the P2 engine function simulateSpread (src/engine/spread.js), rendered only if exported.
// Expected contract (flexible):
//   simulateSpread({ lat, lon, wind, windDir, rh, dryDays, runs }) -> {
//     grid: number[][]  (rows north→south, cols west→east; share of runs in which each cell burned, 0..1),
//     bounds?: [[south, west], [north, east]]   or   cellKm? (centred on lat/lon),
//     runs?, note?
//   }
const KM_PER_DEG_LAT = 110.574;

export function spreadBounds(result, center) {
  if (result.bounds) return result.bounds;
  const rows = result.grid.length;
  const cols = result.grid[0]?.length ?? 0;
  const cellKm = result.cellKm ?? 0.25;
  const dLat = (rows * cellKm) / KM_PER_DEG_LAT / 2;
  const dLon = (cols * cellKm) / (111.32 * Math.cos((center.lat * Math.PI) / 180)) / 2;
  return [[center.lat - dLat, center.lon - dLon], [center.lat + dLat, center.lon + dLon]];
}

/** Map layer: one translucent rectangle per cell with probability > 0. */
export function SpreadLayer({ result, center }) {
  if (!result?.grid?.length) return null;
  const [[s, w], [n, e]] = spreadBounds(result, center);
  const rows = result.grid.length;
  const cols = result.grid[0].length;
  const dy = (n - s) / rows;
  const dx = (e - w) / cols;
  return (
    <>
      {result.grid.map((row, i) =>
        row.map((p, j) =>
          p > 0.02 ? (
            <Rectangle
              key={`${i}-${j}`}
              bounds={[[n - (i + 1) * dy, w + j * dx], [n - i * dy, w + (j + 1) * dx]]}
              pathOptions={{ stroke: false, fillColor: '#b3261e', fillOpacity: Math.min(0.75, 0.1 + p * 0.65) }}
              interactive={false}
            />
          ) : (
            <Fragment key={`${i}-${j}`} />
          ),
        ),
      )}
      <Rectangle bounds={[[s, w], [n, e]]} pathOptions={{ color: '#6a2c91', weight: 1, dashArray: '4 4', fill: false }}>
        <Tooltip permanent direction="top" className="sim-label">ILLUSTRATIVE SIMULATION — not a prediction</Tooltip>
      </Rectangle>
    </>
  );
}

export default function SpreadPanel({ summary, simulate, result, setResult }) {
  function run() {
    const ref = summary.peak ?? {};
    const input = {
      lat: summary.community.lat,
      lon: summary.community.lon,
      wind: ref.wind ?? null,
      windDir: ref.windDir ?? null,
      rh: ref.rh ?? null,
      dryDays: summary.dryDays,
      runs: 200,
    };
    try {
      const r = simulate(input);
      if (!r?.grid?.length) throw new Error('The simulation returned no grid');
      setResult({ ...r, center: { lat: input.lat, lon: input.lon }, input });
      appendLog({ type: 'spread_simulated', community: summary.community.name, text: `Illustrative spread simulation run (${r.runs ?? input.runs} runs)` });
    } catch (err) {
      setResult({ error: err.message || 'Simulation failed' });
    }
  }
  const max = result?.grid ? Math.max(...result.grid.flat()) : null;
  return (
    <section className="panel col-6" aria-labelledby="spread-h">
      <h2 id="spread-h">
        Fire spread <Badge type="illustrative">Illustrative simulation</Badge>
      </h2>
      <p className="sub">
        A simple cellular automaton run many times from the community centre, using the peak-hour wind and humidity. It shows
        how conditions change the spread pattern. It is not a forecast of any real fire.
      </p>
      <div className="row">
        <button type="button" className="btn" onClick={run}>Run simulation on the map</button>
        {result?.grid && <button type="button" className="btn-ghost" onClick={() => setResult(null)}>Clear</button>}
      </div>
      {result?.error && <p className="error" role="alert">{result.error}</p>}
      {result?.grid && (
        <p className="meta" aria-live="polite">
          {result.runs ?? result.input.runs} runs · grid {result.grid.length}×{result.grid[0].length} · darker red = burned in more runs
          (max {Math.round(max * 100)}% of runs). {result.note ?? ''}
        </p>
      )}
    </section>
  );
}
