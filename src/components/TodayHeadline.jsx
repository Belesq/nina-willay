import { limaHour, fmtTime } from '../engine/time.js';
import { avoidAllDay, avoidRanges, dayLabel, intraDayContrast, preventionLines, span } from '../lib/prevention.js';
import { rich, useLang } from '../i18n/index.jsx';
import Badge from './Badge.jsx';
import SourceBadge from './SourceBadge.jsx';

const pad = (h) => `${String(h).padStart(2, '0')}:00`;

/**
 * Today, in order of importance: (1) when to avoid any fire use, (2) the intra-day contrast,
 * (3) only then, as information and not authorization, the lowest-spread hours and precautions.
 */
export default function TodayHeadline({ summary, replayHotspots }) {
  const { t, lang } = useLang();
  const when = dayLabel(summary, lang);
  const ranges = avoidRanges(summary).map(span).join(lang === 'es' ? ' y ' : ' and ');
  const contrast = intraDayContrast(summary, limaHour);
  const p = preventionLines(summary, lang);
  return (
    <section className="panel col-12 today-headline today-decision" aria-labelledby="headline-h">
      <h2 id="headline-h" className="visually-hidden">{t('headline.title', { name: summary.community.name })}</h2>
      <div className="today-decision__lead">
        <p className="headline-avoid" role="status">
          {avoidAllDay(summary) ? t('headline.avoidAll', { when }) : t('headline.avoid', { when, ranges })}
        </p>
        <p className="meta headline-badges">
          {summary.community.name} · {summary.date} <Badge type="experimental" /> <SourceBadge summary={summary} />
        </p>
      </div>
      <div className="today-decision__body">
        <div className="today-decision__evidence">
          {contrast && (
            <p className="headline-contrast">
              {rich(t('headline.contrast', { peak: contrast.peak.score, peakAt: pad(contrast.peak.hour), low: contrast.low.score, lowAt: pad(contrast.low.hour), diff: contrast.diff }))}
            </p>
          )}
          {replayHotspots && (
            <div className="headline-replay">
              <p>
                <Badge type="replay" /> {rich(t('headline.replayHotspots', { n: replayHotspots.length, km: 10 }))}
              </p>
              <p className="meta">
                {[...new Set(replayHotspots.map((h) => fmtTime(h.time)))].join(' · ')} {t('headline.replayTz', { tz: t('time') })}. {t('headline.replayNote')}
              </p>
            </div>
          )}
        </div>
        <div className="headline-secondary">
          <h3>{p.ifFire}</h3>
          <p>
            {p.lowest} <Badge type="experimental">{t('headline.notAuthorization')}</Badge>
          </p>
          <ul>
            {p.advice.slice(1).map((a) => <li key={a}>{a}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}

