import { fmtDateTime, fmtTime, TIME_LABEL } from '../engine/time.js';
import Badge from './Badge.jsx';

// "REAL DATA, Open-Meteo · fetched <time>" or "DEMO DATA" for the mock engine.
export default function SourceBadge({ summary }) {
  if (summary.isDemo) return <Badge type="demo" />;
  const provider = (summary.source ?? 'unknown source').split(' (')[0];
  const when = summary.fetchedAt ? fmtTime(summary.fetchedAt) : '?';
  return (
    <Badge type="real" title={`${summary.source}, fetched ${fmtDateTime(summary.fetchedAt)} (${TIME_LABEL})`}>
      Real data, {provider} · {when}
    </Badge>
  );
}
