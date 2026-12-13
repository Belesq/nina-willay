import { fmtDateTime, fmtTime } from '../engine/time.js';
import { useLang } from '../i18n/index.jsx';
import Badge from './Badge.jsx';

// "REAL DATA, Open-Meteo · fetched <time>" or "DEMO DATA" for the mock engine.
export default function SourceBadge({ summary }) {
  const { t } = useLang();
  if (summary.isDemo) return <Badge type="demo" />;
  const provider = (summary.source ?? 'unknown source').split(' (')[0];
  const when = summary.fetchedAt ? fmtTime(summary.fetchedAt) : '?';
  return (
    <Badge type="real" title={t('badge.realTitle', { source: summary.source, at: fmtDateTime(summary.fetchedAt), tz: t('time') })}>
      {t('badge.realSource', { provider, when })}
    </Badge>
  );
}
