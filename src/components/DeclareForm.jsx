import { TIME_LABEL } from '../engine/time.js';
import { useEffect, useState } from 'react';
import { addDeclaration, removeDeclaration, BURN_TYPES } from '../lib/declarations.js';
import { appendLog } from '../lib/auditLog.js';
import { nearest, localDateStr } from '../lib/geo.js';
import Badge from './Badge.jsx';
import { nearProtected } from '../lib/protectedAreas.js';

const pad = (h) => `${String(h).padStart(2, '0')}:00`;
const HOURS = Array.from({ length: 25 }, (_, h) => h);

function ProtectedNote({ hit }) {
  if (!hit) return null;
  return (
    <p className="pa-note" role="note">
      Near protected area: {hit.distanceKm === 0 ? 'inside' : `${hit.distanceKm.toFixed(1)} km from`} {hit.area.name} ({hit.area.category}, SERNANP). Check the area's rules and tell the park rangers before burning.
    </p>
  );
}

export default function DeclareForm({ communities, draft, suggestedWindow, onDone, declaring, setDeclaring, declarations, protectedAreas }) {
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
    appendLog({ type: 'declaration', community: c.name, text: `Burn declared (DEMO): ${d.date} ${pad(d.start)}–${pad(d.end)}, ${d.type}, ${near.d.toFixed(1)} km from ${near.item.name}${paHit ? `; near protected area ${paHit.area.name} (${paHit.distanceKm.toFixed(1)} km)` : ''}` });
    onDone();
  }

  function remove(d) {
    removeDeclaration(d.id);
    appendLog({ type: 'declaration', community: d.communityName, text: `Declaration corrected/removed: ${d.date} ${pad(d.start)}–${pad(d.end)}` });
  }

  const own = declarations.filter((d) => !d.seed);

  return (
    <div className="declare">
      <div className="row">
        <button type="button" className={declaring ? 'btn' : 'btn-ghost'} aria-pressed={declaring} onClick={() => { setDeclaring(!declaring); if (declaring) onDone(); }}>
          {declaring ? 'Click on the map to place the burn… (cancel)' : 'Declare a planned burn'}
        </button>
        <Badge type="demo">Demo · stored in this browser</Badge>
      </div>

      {form && draft && (
        <form className="declare-form" onSubmit={submit} aria-label="Declare a planned burn">
          <p className="meta">
            Location {draft.lat.toFixed(4)}, {draft.lon.toFixed(4)} · {near.d.toFixed(1)} km from {near.item.name}. No names or phone numbers
            are stored.
          </p>
          <ProtectedNote hit={nearProtected(draft, protectedAreas)} />
          <label>
            Community
            <select value={form.communityId} onChange={(e) => setForm({ ...form, communityId: e.target.value })}>
              {communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>
            Date
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          </label>
          <label>
            From
            <select value={form.start} onChange={(e) => setForm({ ...form, start: +e.target.value })}>
              {HOURS.slice(0, 24).map((h) => <option key={h} value={h}>{pad(h)}</option>)}
            </select>
          </label>
          <label>
            To
            <select value={form.end} onChange={(e) => setForm({ ...form, end: +e.target.value })}>
              {HOURS.slice(1).map((h) => <option key={h} value={h}>{pad(h)}</option>)}
            </select>
          </label>
          <label>
            Type
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {BURN_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          {!valid && <p className="error" role="alert">The end time must be after the start time.</p>}
          {suggestedWindow && <p className="meta">Pre-filled with today's lower relative risk window ({pad(suggestedWindow.start)}–{pad(suggestedWindow.end)}).</p>}
          <div className="row">
            <button className="btn" type="submit" disabled={!valid}>Save declaration</button>
            <button className="btn-ghost" type="button" onClick={onDone}>Cancel</button>
          </div>
          <p className="meta">Date and hours are {TIME_LABEL}.</p>
        </form>
      )}

      {own.length > 0 && (
        <details className="declared-list">
          <summary>Your declared burns ({own.length})</summary>
          <ul>
            {own.map((d) => (
              <li key={d.id}>
                {d.communityName} · {d.date} · {pad(d.start)}–{pad(d.end)} · {d.type}{' '}
                <button type="button" className="btn-ghost" onClick={() => remove(d)}>Correct / remove</button>
                <ProtectedNote hit={nearProtected(d, protectedAreas)} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
