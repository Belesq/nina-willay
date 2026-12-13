import { useLang } from '../i18n/index.jsx';
import { useEffect, useState } from 'react';
import { addDeclaration, removeDeclaration, BURN_TYPES } from '../lib/declarations.js';
import { appendLog } from '../lib/auditLog.js';
import { nearest, localDateStr } from '../lib/geo.js';
import Badge from './Badge.jsx';
import { nearProtected } from '../lib/protectedAreas.js';

const pad = (h) => `${String(h).padStart(2, '0')}:00`;
const HOURS = Array.from({ length: 25 }, (_, h) => h);

function ProtectedNote({ hit }) {
  const { t } = useLang();
  if (!hit) return null;
  return (
    <p className="pa-note" role="note">
      {t('decl.nearPA', { where: hit.distanceKm === 0 ? t('decl.inside') : t('decl.kmFrom', { km: hit.distanceKm.toFixed(1) }), area: hit.area.name, category: hit.area.category })}
    </p>
  );
}

export default function DeclareForm({ communities, draft, suggestedWindow, onDone, point, setDraft, declarations, protectedAreas }) {
  const { t } = useLang();
  const near = draft ? nearest(draft, communities) : null;
  const [form, setForm] = useState(null);

  useEffect(() => {
    if (!draft) return setForm(null);
    setForm({
      communityId: near.item.id,
      date: localDateStr(),
      start: suggestedWindow?.start ?? 9,
      end: suggestedWindow?.end ?? 11,
      type: BURN_TYPES[0],
    });
  }, [draft]); // eslint-disable-line react-hooks/exhaustive-deps

  const valid = form && form.end > form.start;

  function submit(e) {
    e.preventDefault();
    if (!valid) return;
    const c = communities.find((x) => x.id === form.communityId);
    const paHit = nearProtected(draft, protectedAreas);
    const d = addDeclaration({ lat: draft.lat, lon: draft.lon, communityId: c.id, communityName: c.name, date: form.date, start: +form.start, end: +form.end, type: form.type });
    appendLog({ type: 'declaration', community: c.name, text: t('decl.logDeclared', { date: d.date, w: `${pad(d.start)}–${pad(d.end)}`, type: t(`burnType.${d.type}`), km: near.d.toFixed(1), name: near.item.name, pa: paHit ? t('decl.logPA', { area: paHit.area.name, km: paHit.distanceKm.toFixed(1) }) : '' }) });
    onDone();
  }

  function remove(d) {
    removeDeclaration(d.id);
    appendLog({ type: 'declaration', community: d.communityName, text: t('decl.logRemoved', { date: d.date, w: `${pad(d.start)}–${pad(d.end)}` }) });
  }

  const own = declarations.filter((d) => !d.seed);

  return (
    <div className="declare">
      <div className="row">
        {/* One map behaviour: a tap always shows the point's conditions. The notice uses the tapped point. */}
        <button type="button" className="btn-ghost" disabled={!point && !draft} onClick={() => (draft ? onDone() : setDraft({ lat: point.lat, lon: point.lon }))}>
          {draft ? t('decl.cancel') : t('decl.declare')}
        </button>
        {!point && !draft && <span className="meta">{t('decl.tapFirst')}</span>}
        <Badge type="demo">{t('decl.demoBadge')}</Badge>
      </div>

      {form && draft && (
        <form className="declare-form" onSubmit={submit} aria-label={t('decl.declare')}>
          <p className="meta">
            {t('decl.location', { lat: draft.lat.toFixed(4), lon: draft.lon.toFixed(4), km: near.d.toFixed(1), name: near.item.name })}
          </p>
          <ProtectedNote hit={nearProtected(draft, protectedAreas)} />
          <label>
            {t('decl.community')}
            <select value={form.communityId} onChange={(e) => setForm({ ...form, communityId: e.target.value })}>
              {communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>
            {t('decl.date')}
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          </label>
          <label>
            {t('decl.from')}
            <select value={form.start} onChange={(e) => setForm({ ...form, start: +e.target.value })}>
              {HOURS.slice(0, 24).map((h) => <option key={h} value={h}>{pad(h)}</option>)}
            </select>
          </label>
          <label>
            {t('decl.to')}
            <select value={form.end} onChange={(e) => setForm({ ...form, end: +e.target.value })}>
              {HOURS.slice(1).map((h) => <option key={h} value={h}>{pad(h)}</option>)}
            </select>
          </label>
          <label>
            {t('decl.type')}
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {BURN_TYPES.map((b) => <option key={b} value={b}>{t(`burnType.${b}`)}</option>)}
            </select>
          </label>
          {!valid && <p className="error" role="alert">{t('decl.endAfterStart')}</p>}
          {suggestedWindow && <p className="meta">{t('decl.prefilled', { w: `${pad(suggestedWindow.start)}–${pad(suggestedWindow.end)}` })}</p>}
          <div className="row">
            <button className="btn" type="submit" disabled={!valid}>{t('decl.save')}</button>
            <button className="btn-ghost" type="button" onClick={onDone}>{t('decl.cancel')}</button>
          </div>
          <p className="meta">{t('decl.hours', { tz: t('time') })}</p>
        </form>
      )}

      {own.length > 0 && (
        <details className="declared-list">
          <summary>{t('decl.yours', { n: own.length })}</summary>
          <ul>
            {own.map((d) => (
              <li key={d.id}>
                {d.communityName} · {d.date} · {pad(d.start)}–{pad(d.end)} · {t(`burnType.${d.type}`)}{' '}
                <button type="button" className="btn-ghost" onClick={() => remove(d)}>{t('decl.correct')}</button>
                <ProtectedNote hit={nearProtected(d, protectedAreas)} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
