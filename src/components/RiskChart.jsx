import { fmtDateTime, limaHour, TIME_LABEL } from '../engine/time.js';
import Badge from './Badge.jsx';
import LegalNote from './LegalNote.jsx';
import SourceBadge from './SourceBadge.jsx';

const COLORS = { Low: 'var(--low)', Moderate: 'var(--moderate)', High: 'var(--high)', 'Very high': 'var(--veryhigh)', Unknown: 'var(--unknown)' };
const pad = (h) => `${String(h).padStart(2, '0')}:00`;

export default function RiskChart({ summary }) {
  const W = 720, H = 240, L = 34, R = 8, T = 14, B = 34;
  const cw = (W - L - R) / 24;
  const y = (v) => T + (H - T - B) * (1 - v / 100);
  const inWindow = (hr) => summary.windows.some((w) => hr >= w.start && hr < w.end);

  return (
    <section className="panel col-12" aria-labelledby="chart-h">
      <h2 id="chart-h">
        24-hour risk indicator — {summary.community.name} <Badge type="experimental" />
        <SourceBadge summary={summary} />
      </h2>
      <p className="sub">
        Experimental environmental risk indicator (0–100), not a fire probability. Hours in {TIME_LABEL}. Green band = lower relative risk hours
        (06:00–17:00, ≥ 2 h, indicator &lt; 45 and wind &lt; 15 km/h).
      </p>
      <LegalNote />
      <div className="chart-wrap">
        <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="chart-title chart-desc">
          <title id="chart-title">Hourly risk indicator for {summary.community.name}, {summary.date}</title>
          <desc id="chart-desc">
            {summary.postpone
              ? 'No lower relative risk window today.'
              : `Lower relative risk windows: ${summary.windows.map((w) => `${pad(w.start)} to ${pad(w.end)}`).join(', ')}.`}
            {summary.peak ? ` Peak ${summary.peak.score} at ${pad(summary.peak.hour)}.` : ''}
          </desc>
          {/* lower-risk windows */}
          {summary.windows.map((w) => (
            <rect key={w.start} x={L + w.start * cw} y={T} width={(w.end - w.start) * cw} height={H - T - B} fill="var(--window)" />
          ))}
          {/* gridlines */}
          {[0, 30, 45, 65, 100].map((v) => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={v === 45 ? '#b4441b' : '#e6dccf'} strokeDasharray={v === 45 ? '4 3' : undefined} />
              <text x={L - 4} y={y(v) + 4} fontSize="10" textAnchor="end" fill="#6b5d52">{v}</text>
            </g>
          ))}
          {/* bars */}
          {summary.hours.map((h) => {
            const hr = limaHour(h.time);
            const s = h.risk.score;
            const x = L + hr * cw + 2;
            return (
              <g key={h.time}>
                {s == null ? (
                  <g>
                    <rect x={x} y={T} width={cw - 4} height={H - T - B} fill="none" stroke="var(--unknown)" strokeDasharray="3 3" />
                    <text x={x + (cw - 4) / 2} y={y(50)} fontSize="11" textAnchor="middle" fill="var(--unknown)">?</text>
                  </g>
                ) : (
                  <rect x={x} y={y(s)} width={cw - 4} height={y(0) - y(s)} rx="2" fill={COLORS[h.risk.level]}>
                    <title>{`${pad(hr)} — ${s}/100 (${h.risk.level}); wind ${h.wind} km/h, humidity ${h.rh}%`}</title>
                  </rect>
                )}
                {hr % 3 === 0 && (
                  <text x={L + hr * cw + cw / 2} y={H - B + 14} fontSize="10" textAnchor="middle" fill="#6b5d52">{pad(hr)}</text>
                )}
                {inWindow(hr) && <rect x={x} y={H - B + 20} width={cw - 4} height="4" fill="var(--low)" />}
              </g>
            );
          })}
          <text x={W - R} y={y(45) - 4} fontSize="10" textAnchor="end" fill="#b4441b">threshold 45</text>
        </svg>
      </div>
      <div className="legend" aria-hidden="true">
        {Object.entries(COLORS).map(([k, c]) => (
          <span key={k}><i className="swatch" style={{ background: c }} />{k === 'Unknown' ? 'Missing data (?)' : k}</span>
        ))}
        <span><i className="swatch" style={{ background: 'var(--window)', border: '1px solid #8fd0a6' }} />Lower relative risk window</span>
      </div>
      <details>
        <summary>Show hourly table</summary>
        <div className="chart-wrap">
          <table className="hourly">
            <thead>
              <tr><th>Hour</th><th>Indicator</th><th>Level</th><th>Wind km/h</th><th>Gust</th><th>RH %</th><th>Wind part</th><th>Humidity part</th><th>Dryness part</th></tr>
            </thead>
            <tbody>
              {summary.hours.map((h) => (
                <tr key={h.time}>
                  <td>{pad(limaHour(h.time))}</td>
                  <td>{h.risk.score ?? '—'}</td>
                  <td>{h.risk.level}</td>
                  <td>{h.wind ?? '—'}</td>
                  <td>{h.gust ?? '—'}</td>
                  <td>{h.rh ?? 'missing'}</td>
                  <td>{h.risk.components.wind ?? '—'}</td>
                  <td>{h.risk.components.humidity ?? '—'}</td>
                  <td>{h.risk.components.dryness ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <p className="meta">
        Formula: 0.45·wind (30 km/h = 100) + 0.35·(100 − RH) + 0.20·dry days (15 = 100). Weights are unvalidated assumptions.
        Source: {summary.source} · fetched {fmtDateTime(summary.fetchedAt)} ({TIME_LABEL})
      </p>
    </section>
  );
}
