import Badge from './Badge.jsx';

// "REAL DATA, Open-Meteo · fetched <time>" or "DEMO DATA" for the mock engine.
export default function SourceBadge({ summary }) {
  if (summary.isDemo) return <Badge type="demo" />;
  const provider = (summary.source ?? 'unknown source').split(' (')[0];
  const when = summary.fetchedAt ? new Date(summary.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '?';
  return (
    <Badge type="real" title={`${summary.source}, fetched ${new Date(summary.fetchedAt).toLocaleString()}`}>
      Real data, {provider} · {when}
    </Badge>
  );
}
