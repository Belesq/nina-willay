import Glossary from './Glossary.jsx';
import { useMemo } from 'react';
import { computeIndicators } from '../engine/indices.js';
import { limaTime } from '../engine/time.js';
import { rich, useLang } from '../i18n/index.jsx';
import Badge from './Badge.jsx';
import SourceBadge from './SourceBadge.jsx';

const pad = (h) => (h == null ? '' : `${String(h).padStart(2, '0')}:00`);

/** v0.2: four published fire-weather indices beside the frozen v0.1 indicator (thresholds pre-registered). */
export default function IndicatorPanel({ summary, weather }) {
  const { t } = useLang();
  const r = useMemo(() => {
    const now = summary.replay ? limaTime(summary.date, 23, 59) : Date.now();
    return computeIndicators(summary.community, weather, now, { dayOffset: summary.replay ? 0 : summary.dayOffset });
  }, [summary, weather]);
  const yes = (high) => (high == null ? t('ind.noData') : high ? t('ind.high') : t('ind.notHigh'));
  const rows = [
    { key: 'ffwi', value: r.ffwi.value == null ? null : t('ind.ffwiValue', { v: r.ffwi.value, at: pad(r.ffwi.hour) }), cat: r.ffwi.value == null ? null : t(r.ffwi.high ? 'ind.ffwiHigh' : 'ind.ffwiLow'), high: r.ffwi.high, src: 'S25' },
    { key: 'angstrom', value: r.angstrom.value, cat: r.angstrom.cls && t(`ind.ang.${r.angstrom.cls}`), high: r.angstrom.high, src: 'S26' },
    { key: 'vpd', value: r.vpd.value == null ? null : t('ind.vpdValue', { v: r.vpd.value, at: pad(r.vpd.hour) }), cat: r.vpd.band && t(`ind.vpdBand.${r.vpd.band}`), high: r.vpd.high, src: 'S27' },
    { key: 'gust', value: r.gust.value == null ? null : t('ind.gustValue', { v: r.gust.value, at: pad(r.gust.hour) }), cat: r.gust.beaufort == null ? null : t('ind.beaufort', { n: r.gust.beaufort }), high: r.gust.high, src: 'S28' },
  ];
  const p = r.percentile;
  return (
    <section className="panel col-12" aria-labelledby="ind-h">
      <h2 id="ind-h">
        {t('ind.title', { name: summary.community.name })} <Badge type="experimental" /> <SourceBadge summary={summary} />
      </h2>
      <Glossary terms={['ffwi', 'angstrom', 'vpd', 'percentile']} />
      <p className="ind-agreement">{rich(t('ind.agreement', { n: r.agreement.high, of: r.agreement.of }))}{r.agreement.available < 4 ? ` ${t('ind.missing', { n: 4 - r.agreement.available })}` : ''}</p>
      {p && (
        <ul className="ind-percentile">
          {p.v01.pct != null && <li>{rich(t('ind.pctV01', { pct: p.v01.pct, days: p.v01.days }))}</li>}
          {p.ffwi.pct != null && <li>{rich(t('ind.pctFfwi', { pct: p.ffwi.pct, days: p.ffwi.days }))}</li>}
        </ul>
      )}
      {!p && <p className="meta">{t('ind.noPercentile')}</p>}
      <div className="table-wrap">
        <table className="tg-table">
          <thead>
            <tr>
              <th scope="col">{t('ind.cols.index')}</th>
              <th scope="col">{t('ind.cols.value')}</th>
              <th scope="col">{t('ind.cols.category')}</th>
              <th scope="col">{t('ind.cols.high')}</th>
              <th scope="col">{t('ind.cols.source')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <td data-label={t('ind.cols.index')}>{t(`ind.name.${row.key}`)}</td>
                <td data-label={t('ind.cols.value')}>{row.value ?? t('ind.noData')}</td>
                <td data-label={t('ind.cols.category')}>{row.cat ?? '—'}</td>
                <td data-label={t('ind.cols.high')}>{yes(row.high)}</td>
                <td data-label={t('ind.cols.source')}><span className="src-chip">{t(`ind.src.${row.key}`)} [{row.src}]</span></td>
              </tr>
            ))}
            <tr>
              <td data-label={t('ind.cols.index')}>{t('ind.name.soil')}</td>
              <td data-label={t('ind.cols.value')}>{r.water.soil == null ? t('ind.noData') : t('ind.soilValue', { v: r.water.soil })}</td>
              <td data-label={t('ind.cols.category')} colSpan={3}>{t('ind.noThreshold')}</td>
            </tr>
            <tr>
              <td data-label={t('ind.cols.index')}>{t('ind.name.water')}</td>
              <td data-label={t('ind.cols.value')}>{r.water.et0MinusRain == null ? t('ind.noData') : t('ind.waterValue', { v: r.water.et0MinusRain })}</td>
              <td data-label={t('ind.cols.category')} colSpan={3}>{t('ind.noThreshold')}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="meta">{rich(t('ind.note'))}</p>
    </section>
  );
}
