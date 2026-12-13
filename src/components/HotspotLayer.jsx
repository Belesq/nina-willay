import { fmtShort } from '../engine/time.js';
import { CircleMarker, Tooltip } from 'react-leaflet';
import { CONFIDENCE_LEVELS } from '../engine/index.js';
import { useLang } from '../i18n/index.jsx';

export const levelOf = (id) => CONFIDENCE_LEVELS.find((l) => l.id === id) ?? CONFIDENCE_LEVELS[0];

export default function HotspotLayer({ checks, selectedId, onSelect }) {
  const { t } = useLang();
  return checks.map((c) => {
    const lvl = levelOf(c.level);
    const sel = c.hotspot.id === selectedId;
    return (
      <CircleMarker
        key={c.hotspot.id}
        center={[c.hotspot.lat, c.hotspot.lon]}
        radius={sel ? 10 : 7}
        bubblingMouseEvents={false}
        pathOptions={{
          color: sel ? '#000' : c.declared ? '#ffffff' : '#2a1f17',
          weight: sel ? 3 : 2,
          dashArray: c.declared ? undefined : '3 2',
          fillColor: lvl.color,
          fillOpacity: 0.9,
        }}
        eventHandlers={{ click: () => onSelect(c.hotspot.id) }}
      >
        <Tooltip direction="top" offset={[0, -6]}>
          {t('hotspot.label')} · {c.declared ? t('hotspot.planned') : t('hotspot.undeclared')}
          <br />
          {t(`conf.${lvl.id}.label`)} · {fmtShort(c.hotspot.time)} {t('time')}
        </Tooltip>
      </CircleMarker>
    );
  });
}

/** Reasons for a cross-check result in the interface language (the engine writes them in English). */
export function reasonsFor(check, t, lang) {
  if (lang === 'en') return check.reasons;
  const pad = (h) => `${String(h).padStart(2, '0')}:00`;
  const out = [];
  const d = check.declaration;
  if (check.declared && d) {
    out.push(t('reason.declared', { type: t(`burnType.${d.type}`).toLowerCase(), community: d.communityName, w: `${pad(d.start)}–${pad(d.end)}`, km: check.distanceKm.toFixed(1) }));
  } else {
    out.push(t('reason.noDecl', { km: 2 }));
    out.push(t('reason.noBlame'));
  }
  if (check.corroborations) out.push(t('reason.others', { n: check.corroborations }));
  if (check.hotspot.authorityConfirmed) out.push(check.hotspot.note ?? t('reason.authority'));
  return out;
}
