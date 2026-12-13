import { useEffect, useMemo, useState } from 'react';
import * as engine from '../engine/index.js';
import ObservationsPanel from './ObservationsPanel.jsx';
import SpreadPanel, { SpreadLayer } from './SpreadPanel.jsx';
import { COMMUNITIES, COMMUNITIES_SOURCE } from '../lib/communities.js';
import { distanceKm } from '../lib/geo.js';
import { appendLog } from '../lib/auditLog.js';
import { loadProtectedAreas, NEAR_PROTECTED_KM } from '../lib/protectedAreas.js';
import ProtectedAreaLayer from './ProtectedAreaLayer.jsx';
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
import { loadSatellite, loadExampleDeclarations, SATELLITE_KIND } from '../lib/satellite.js';
import HotspotLayer from './HotspotLayer.jsx';
import SatellitePanel from './SatellitePanel.jsx';
import BayesView from './BayesView.jsx';
import CannotDoYet from './CannotDoYet.jsx';
import { ExploratoryCheck, Credits, ValleyCover } from './AboutPanels.jsx';
import { TabPanel } from './TabBar.jsx';

const EXAMPLE_DECLARATIONS = loadExampleDeclarations(SATELLITE_KIND);
const NO_HOTSPOTS = [];
// Map framing only widens for hotspots near the pilot communities (a FIRMS file may cover a whole region).
const nearPilot = (hs) => hs.filter((h) => COMMUNITIES.some((c) => distanceKm(h, c) <= 25));

// Optional P2 engine functions: their panels render only if the engine exports them.
const { fetchHourly, dailySummary, crossCheck } = engine;
// Looked up by name so the build does not warn while the engine does not export them yet.
const optional = (name) => engine[name];
const applyCommunityObservations = optional('applyCommunityObservations');
const simulateSpread = optional('simulateSpread');
const ADJUSTMENT_LABEL = optional('COMMUNITY_ADJUSTMENT_LABEL') ?? 'community-adjusted, experimental';

const DAYS = [
  { offset: 0, label: 'Today' },
  { offset: 1, label: 'Tomorrow (forecast)' },
];

export default function Dashboard({ tab = 'today', onStatus }) {
  const [selectedId, setSelectedId] = useState(COMMUNITIES[0].id);
  const community = COMMUNITIES.find((c) => c.id === selectedId);
  const [weather, setWeather] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [dayOffset, setDayOffset] = useState(0);
  const [declaring, setDeclaring] = useState(false);
  const [draft, setDraft] = useState(null);
  const ownDeclarations = useDeclarations();
  const declarations = useMemo(() => [...EXAMPLE_DECLARATIONS, ...ownDeclarations], [ownDeclarations]);
  // Satellite data loads after the first render (lazy chunk).
  const [satellite, setSatellite] = useState(null);
  const [satError, setSatError] = useState(null);
  useEffect(() => {
    let alive = true;
    loadSatellite()
      .then((s) => alive && setSatellite(s))
      .catch((e) => alive && setSatError(e.message || 'Could not load satellite data'));
    return () => {
      alive = false;
    };
  }, []);
  const hotspots = satellite?.hotspots ?? NO_HOTSPOTS;
  const frameHotspots = useMemo(() => nearPilot(hotspots), [hotspots]);
  const checks = useMemo(() => crossCheck(hotspots, declarations), [hotspots, declarations]);
  const [hotspotId, setHotspotId] = useState(null);
  const [spread, setSpread] = useState(null);
  const [observed, setObserved] = useState(null); // last community-observations result
  useEffect(() => setObserved(null), [community, dayOffset]);
  // Protected areas: fetched only when the layer is shown or a burn is being declared.
  const [showProtected, setShowProtected] = useState(false);
  const [protectedAreas, setProtectedAreas] = useState(null);
  const [paError, setPaError] = useState(null);
  const needAreas = showProtected || declaring || Boolean(draft);
  useEffect(() => {
    if (!needAreas || protectedAreas) return;
    let alive = true;
    setPaError(null);
    loadProtectedAreas()
      .then((a) => alive && setProtectedAreas(a))
      .catch((e) => alive && setPaError(e.message || 'Could not load protected areas'));
    return () => {
      alive = false;
    };
  }, [needAreas, protectedAreas]);

  useEffect(() => {
    let alive = true;
    setWeather(null);
    setError(null);
    fetchHourly(community.lat, community.lon)
      .then((w) => alive && setWeather(w))
      .catch((e) => {
        if (!alive) return;
        setError(e.message || 'Weather request failed');
        appendLog({ type: 'weather_failed', community: community.name, text: `Weather request failed: ${e.message || 'unknown error'}` });
      });
    return () => {
      alive = false;
    };
  }, [community, attempt]);

  const summary = useMemo(() => {
    if (!weather) return null;
    const s = dailySummary(community, weather, dayOffset);
    return s.hours.length ? s : null;
  }, [weather, community, dayOffset]);

  // Weather source and time for the header badge (visible on every tab).
  useEffect(() => {
    onStatus?.(error ? { error } : weather ? { summary: { source: weather.source, fetchedAt: weather.fetchedAt, isDemo: Boolean(engine.IS_MOCK) } } : null);
  }, [weather, error, onStatus]);

  const retry = () => setAttempt((n) => n + 1);
  // Shown on tabs that need the weather when it is not there (never fake numbers).
  const weatherNotice = (
    <div className="col-12">
      {error ? (
        <div className="error-box" role="alert">
          <p>
            <strong>Could not load weather from Open-Meteo</strong> for {community.name}: {error}. No indicator, window or
            message is shown, because Nina Willay does not guess weather.
          </p>
          <button type="button" className="btn" onClick={retry}>Try again</button>
        </div>
      ) : weather && !summary ? (
        <p className="error" role="alert">No hourly data for this day in the weather response.</p>
      ) : (
        <p className="meta" aria-live="polite">Loading weather for {community.name}…</p>
      )}
    </div>
  );
  const communityBar = (headingId, extra) => (
    <section className="panel col-12" aria-labelledby={headingId}>
      <h2 id={headingId}>
        Community <Badge type="approx" /> <Badge type="demo">Demo communities</Badge>
      </h2>
      <p className="sub">Five pilot communities in the Sacred Valley (approximate district-capital coordinates). The choice is shared by all tabs.</p>
      <CommunitySelector communities={COMMUNITIES} selectedId={selectedId} onSelect={setSelectedId} />
      {extra}
    </section>
  );

  return (
    <>
      <TabPanel id="today" active={tab === 'today'}>
        {communityBar('community-h', (
          <>
            {COMMUNITIES_SOURCE && (
              <p className="meta">
                Coordinates: district capitals, not the fields where people burn. Source:{' '}
                {COMMUNITIES_SOURCE.url ? (
                  <a href={COMMUNITIES_SOURCE.url} target="_blank" rel="noopener noreferrer">{COMMUNITIES_SOURCE.label}</a>
                ) : (
                  COMMUNITIES_SOURCE.label
                )}
                .
              </p>
            )}
            <div className="row" role="group" aria-label="Choose the day">
              <div className="tabs" style={{ margin: 0 }}>
                {DAYS.map((d) => (
                  <button key={d.offset} type="button" aria-pressed={dayOffset === d.offset} onClick={() => setDayOffset(d.offset)}>
                    {d.label}
                  </button>
                ))}
              </div>
              {summary?.isForecast && <span className="meta">Forecast: less certain than today.</span>}
            </div>
          </>
        ))}
        {!summary && weatherNotice}
        <CycleRunner key={community.id} community={community} verifierContext={satellite ? { checks, sourceLabel: satellite.label } : undefined} />
        {summary && <RiskChart summary={summary} />}
        {summary && <ExplanationCard summary={summary} />}
      </TabPanel>

      <TabPanel id="communicate" active={tab === 'communicate'}>
        {!summary && weatherNotice}
        {summary && (
          <p className="col-12 meta tab-context">
            Messages for <strong>{community.name}</strong>, {summary.dayOffset === 1 ? 'tomorrow' : 'today'} ({summary.date}). Change the community or day in the Today tab.
          </p>
        )}
        {summary && <MessagesPanel summary={summary} />}
        {summary && <PhoneSimulator summary={summary} />}
        {summary && <WillaqPanel summary={summary} />}
        {summary && <PrintableCard summary={summary} />}
      </TabPanel>

      <TabPanel id="map" active={tab === 'map'}>
        <section className="panel col-12" aria-labelledby="map-h">
          <h2 id="map-h">
            Map and burn declarations <Badge type="approx" /> <Badge type="demo">Demo communities</Badge>
          </h2>
          <p className="sub">Declare a planned burn by clicking on the map. Small dots are satellite hotspots; D = declared burn. Click a community to select it.</p>
          <CommunitySelector communities={COMMUNITIES} selectedId={selectedId} onSelect={setSelectedId} />
          <CommunityMap communities={COMMUNITIES} selectedId={selectedId} onSelect={setSelectedId} picking={declaring} extraPoints={frameHotspots} visible={tab === 'map'}>
            <MapClickCatcher active={declaring} onPick={(p) => { setDraft(p); setDeclaring(false); }} />
            <DeclarationLayer declarations={declarations} draft={draft} />
            <HotspotLayer checks={checks} selectedId={hotspotId} onSelect={setHotspotId} />
            {spread?.grid && <SpreadLayer result={spread} />}
            {showProtected && <ProtectedAreaLayer areas={protectedAreas} communities={COMMUNITIES} />}
          </CommunityMap>
          <DeclareForm
            communities={COMMUNITIES}
            draft={draft}
            declaring={declaring}
            setDeclaring={setDeclaring}
            declarations={declarations}
            protectedAreas={protectedAreas}
            suggestedWindow={summary && summary.dayOffset === 0 ? summary.windows[0] : null}
            onDone={() => { setDraft(null); setDeclaring(false); }}
          />
          <div className="layer-toggles">
            <label>
              <input type="checkbox" checked={showProtected} onChange={(e) => setShowProtected(e.target.checked)} /> Machupicchu Historic Sanctuary (SERNANP)
            </label>
            {showProtected && protectedAreas && (
              <span className="meta">
                Green dashed line. Source:{' '}
                <a href={protectedAreas[0]?.sourceUrl ?? 'https://geoservidorperu.minam.gob.pe/'} target="_blank" rel="noopener noreferrer">SERNANP official boundary via MINAM Geoservidor</a>
                , simplified for the web (~20 m). Declared burns within {NEAR_PROTECTED_KM} km get a “near protected area” note.
              </span>
            )}
            {showProtected && !protectedAreas && !paError && <span className="meta">Loading boundary…</span>}
            {paError && <span className="error" role="alert">{paError}</span>}
          </div>
        </section>
        {satellite ? (
          <SatellitePanel satellite={satellite} checks={checks} selectedId={hotspotId} onSelect={setHotspotId} community={community} />
        ) : (
          <section className="panel col-12" aria-labelledby="sat-h">
            <h2 id="sat-h">Satellite hotspots vs declared burns</h2>
            {satError ? <p className="error" role="alert">Could not load satellite data: {satError}</p> : <p className="meta" aria-live="polite">Loading satellite data…</p>}
          </section>
        )}
        <BayesView check={checks.find((c) => c.hotspot.id === hotspotId) ?? null} />
        {!summary && weatherNotice}
        {summary && typeof applyCommunityObservations === 'function' && (
          <ObservationsPanel key={`${community.id}-${dayOffset}`} summary={summary} apply={applyCommunityObservations} label={ADJUSTMENT_LABEL} onResult={setObserved} />
        )}
        {summary && typeof simulateSpread === 'function' && (
          <SpreadPanel key={`spread-${community.id}`} summary={summary} weather={weather} declarations={declarations} simulate={simulateSpread} result={spread} setResult={setSpread} communityDryDays={observed?.summary?.communityObservations?.observedDryDays ?? null} />
        )}
      </TabPanel>

      <TabPanel id="about" active={tab === 'about'}>
        <ValleyCover />
        <WhyStrip />
        <CannotDoYet />
        <ExploratoryCheck />
        <AuditLog />
        <Credits />
      </TabPanel>
    </>
  );
}
