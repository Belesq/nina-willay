import { fmtDateTime, fmtShort, fmtTime } from '../engine/time.js';
import { useLang } from '../i18n/index.jsx';
import Badge from './Badge.jsx';

// "REAL DATA, Open-Meteo · fetched <time>" or "DEMO DATA" for the mock engine.
export default function SourceBadge({ summary }) {
  const { t } = useLang();
  if (summary.isDemo) return <Badge type="demo" />;
  const provider = (summary.source ?? 'unknown source').split(' (')[0];
  if (summary.replay) return <Badge type="replay">{t('badge.replaySource', { provider, date: summary.date })}</Badge>;
  // A saved copy shows the date too, so it is never mistaken for live data.
  const when = summary.fetchedAt ? (summary.saved ? fmtShort(summary.fetchedAt) : fmtTime(summary.fetchedAt)) : '?';
  return (
    <Badge type="real" title={t('badge.realTitle', { source: summary.source, at: fmtDateTime(summary.fetchedAt), tz: t('time') })}>
      {t(summary.saved ? 'badge.realSaved' : 'badge.realSource', { provider, when })}
    </Badge>
  );
}
