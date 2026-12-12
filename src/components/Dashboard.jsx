import { useEffect, useMemo, useState } from 'react';
import { fetchHourly, dailySummary, crossCheck } from '../engine/index.js';
import { COMMUNITIES } from '../lib/communities.js';
import { distanceKm } from '../lib/geo.js';
import Badge from './Badge.jsx';
import WhyStrip from './WhyStrip.jsx';
import CommunitySelector from './CommunitySelector.jsx';
import CommunityMap from './CommunityMap.jsx';
import CycleRunner from './CycleRunner.jsx';
import RiskChart from './RiskChart.jsx';
import ExplanationCard from './ExplanationCard.jsx';
import MessagesPanel from './MessagesPanel.jsx';
import AuditLog from './AuditLog.jsx';
import PhoneSimulator from './PhoneSimulator.jsx';
import WillaqPanel from './WillaqPanel.jsx';
import PrintableCard from './PrintableCard.jsx';
import DeclarationLayer, { MapClickCatcher } from './DeclarationLayer.jsx';
import DeclareForm from './DeclareForm.jsx';
import { useDeclarations } from '../lib/declarations.js';
import { loadSatellite, loadExampleDeclarations } from '../lib/satellite.js';
import HotspotLayer from './HotspotLayer.jsx';
import SatellitePanel from './SatellitePanel.jsx';
import BayesView from './BayesView.jsx';

const SATELLITE = loadSatellite();
const EXAMPLE_DECLARATIONS = loadExampleDeclarations(SATELLITE.kind);
// Map framing only widens for hotspots near the pilot communities (a FIRMS file may cover a whole region).
const FRAME_HOTSPOTS = SATELLITE.hotspots.filter((h) => COMMUNITIES.some((c) => distanceKm(h, c) <= 25));

const DAYS = [
  { offset: 0, label: 'Today' },
  { offset: 1, label: 'Tomorrow (forecast)' },
];

export default function Dashboard() {
  const [selectedId, setSelectedId] = useState(COMMUNITIES[0].id);
  const community = COMMUNITIES.find((c) => c.id === selectedId);
  const [weather, setWeather] = useState(null);
  const [error, setError] = useState(null);
  const [dayOffset, setDayOffset] = useState(0);
  const [declaring, setDeclaring] = useState(false);
  const [draft, setDraft] = useState(null);
  const ownDeclarations = useDeclarations();
  const declarations = useMemo(() => [...EXAMPLE_DECLARATIONS, ...ownDeclarations], [ownDeclarations]);
  const checks = useMemo(() => crossCheck(SATELLITE.hotspots, declarations), [declarations]);
  const [hotspotId, setHotspotId] = useState(null);

  useEffect(() => {
    let alive = true;
    setWeather(null);
    setError(null);
    fetchHourly(community.lat, community.lon)
      .then((w) => alive && setWeather(w))
      .catch((e) => alive && setError(e.message || 'Weather request failed'));
    return () => {
      alive = false;
    };
  }, [community]);

  const summary = useMemo(() => {
    if (!weather) return null;
    const s = dailySummary(community, weather, dayOffset);
    return s.hours.length ? s : null;
  }, [weather, community, dayOffset]);

  return (
    <div className="grid">
      <WhyStrip />
      <section className="panel col-12" aria-labelledby="community-h">
        <h2 id="community-h">
          Community <Badge type="approx" /> <Badge type="demo">Demo communities</Badge>
        </h2>
        <p className="sub">Five pilot communities in the Sacred Valley (approximate district-capital coordinates). Declare a planned burn by clicking on the map. Small dots are satellite hotspots; D = declared burn.</p>
        <CommunitySelector communities={COMMUNITIES} selectedId={selectedId} onSelect={setSelectedId} />
        <CommunityMap communities={COMMUNITIES} selectedId={selectedId} onSelect={setSelectedId} picking={declaring} extraPoints={FRAME_HOTSPOTS}>
          <MapClickCatcher active={declaring} onPick={(p) => { setDraft(p); setDeclaring(false); }} />
          <DeclarationLayer declarations={declarations} draft={draft} />
          <HotspotLayer checks={checks} selectedId={hotspotId} onSelect={setHotspotId} />
        </CommunityMap>
        <DeclareForm
          communities={COMMUNITIES}
          draft={draft}
          declaring={declaring}
          setDeclaring={setDeclaring}
          declarations={declarations}
          suggestedWindow={summary && summary.dayOffset === 0 ? summary.windows[0] : null}
          onDone={() => { setDraft(null); setDeclaring(false); }}
        />
        {error && <p className="error" role="alert">Could not load weather: {error}</p>}
        {!weather && !error && <p className="meta" aria-live="polite">Loading weather…</p>}
      </section>
      <SatellitePanel satellite={SATELLITE} checks={checks} selectedId={hotspotId} onSelect={setHotspotId} />
      <BayesView check={checks.find((c) => c.hotspot.id === hotspotId) ?? null} />
      <CycleRunner key={community.id} community={community} verifierContext={{ checks, sourceLabel: SATELLITE.label }} />
      <div className="col-12 row" role="group" aria-label="Choose the day">
        <div className="tabs" style={{ margin: 0 }}>
          {DAYS.map((d) => (
            <button key={d.offset} type="button" aria-pressed={dayOffset === d.offset} aria-selected={dayOffset === d.offset} onClick={() => setDayOffset(d.offset)}>
              {d.label}
            </button>
          ))}
        </div>
        {summary?.isForecast && <span className="meta">Forecast: less certain than today.</span>}
      </div>
      {weather && !summary && <p className="col-12 error" role="alert">No hourly data for this day in the weather response.</p>}
      {summary && <RiskChart summary={summary} />}
      {summary && <ExplanationCard summary={summary} />}
      {summary && <MessagesPanel summary={summary} />}
      {summary && <PhoneSimulator summary={summary} />}
      {summary && <WillaqPanel summary={summary} />}
      {summary && <PrintableCard summary={summary} />}
      <AuditLog />
    </div>
  );
}
