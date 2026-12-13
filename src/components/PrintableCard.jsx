import { TIME_LABEL } from '../engine/time.js';
import { useMemo } from 'react';
import { buildA5Svg, downloadA5Svg } from '../lib/a5card.js';
import { appendLog } from '../lib/auditLog.js';
import Badge from './Badge.jsx';
import SourceBadge from './SourceBadge.jsx';

export default function PrintableCard({ summary }) {
  const src = useMemo(() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(buildA5Svg(summary))}`, [summary]);

  function download() {
    downloadA5Svg(summary);
    appendLog({ type: 'card_downloaded', community: summary.community.name, text: `Printable A5 card downloaded for ${summary.date}` });
  }

  return (
    <section className="panel col-12" aria-labelledby="a5-h">
      <h2 id="a5-h">Printable card (A5) <Badge type="experimental" /> <SourceBadge summary={summary} /></h2>
      <p className="sub">
        For the community notice board or the Willaq's pocket. Icon-first: 24-hour clock in {TIME_LABEL} (green = lower relative risk, red =
        higher), wind strokes (1–3 by intensity), humidity drop (full / half / empty) and a 3-step checklist.
      </p>
      <div className="a5-layout">
        <img className="a5-preview" src={src} alt={`Printable card preview for ${summary.community.name}, ${summary.date}`} />
        <div>
          <button className="btn" type="button" onClick={download}>Download printable card (SVG, A5)</button>
          <ul className="meta" style={{ paddingLeft: 18 }}>
            <li>Wind strokes: 1 = under 15 km/h, 2 = 15–25 km/h, 3 = 25 km/h or more (max between 06:00 and 17:00).</li>
            <li>Humidity drop: full = 50% or more, half = 30–50%, empty = under 30% (min between 06:00 and 17:00).</li>
            <li>Open the SVG in a browser and print on A5, or scale to A4.</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
