import { useEffect, useMemo, useState } from 'react';
import * as engine from '../engine/index.js';
import ObservationsPanel from './ObservationsPanel.jsx';
import SpreadPanel, { SpreadLayer } from './SpreadPanel.jsx';
import { COMMUNITIES, COMMUNITIES_SOURCE } from '../lib/communities.js';
import { distanceKm } from '../lib/geo.js';
import { appendLog } from '../lib/auditLog.js';
import { loadWeather, saveWeather, useOnline } from '../lib/offline.js';
import { loadProtectedAreas, NEAR_PROTECTED_KM } from '../lib/protectedAreas.js';
import ProtectedAreaLayer from './ProtectedAreaLayer.jsx';
import Badge from './Badge.jsx';
import WhyStrip from './WhyStrip.jsx';
import CommunitySelector from './CommunitySelector.jsx';
import CommunityMap from './CommunityMap.jsx';
import CycleRunner from './CycleRunner.jsx';
import LocationPanel from './LocationPanel.jsx';
import RiskChart from './RiskChart.jsx';
import ExplanationCard from './ExplanationCard.jsx';
import TodayHeadline from './TodayHeadline.jsx';
import IndicatorPanel from './IndicatorPanel.jsx';
import ProbabilityPanel from './ProbabilityPanel.jsx';
import PointPanel, { PointMarker, PointPicker } from './PointPanel.jsx';
import { LiveFiresLayer, LiveFiresStatus, useLiveFires } from './LiveFires.jsx';
import SeasonWeeksChart from './SeasonWeeksChart.jsx';
import { fetchArchiveHourly } from '../engine/weather.js';
import { limaTime } from '../engine/time.js';
import { seasonReplayDay } from '../lib/replayDay.js';
import MessagesPanel from './MessagesPanel.jsx';
import AuditLog from './AuditLog.jsx';
import PhoneSimulator from './PhoneSimulator.jsx';
import WillaqPanel from './WillaqPanel.jsx';
import TelegramLive from './TelegramLive.jsx';
import TrustPanel from './TrustPanel.jsx';
import SimpleView from './SimpleView.jsx';
import PhysicsExplainer from './PhysicsExplainer.jsx';
import JuryCards from './JuryCards.jsx';
import { useLiveLog } from '../lib/liveLog.js';
import PrintableCard from './PrintableCard.jsx';
import DeclarationLayer, { MapClickCatcher } from './DeclarationLayer.jsx';
import DeclareForm from './DeclareForm.jsx';
import { useDeclarations } from '../lib/declarations.js';
import { loadSatellite, loadExampleDeclarations, SATELLITE_KIND } from '../lib/satellite.js';
import HotspotLayer from './HotspotLayer.jsx';
import SatellitePanel from './SatellitePanel.jsx';
import MapSignalGuide, { MapSignalLegendControl } from './MapSignalGuide.jsx';
import SourceBadge from './SourceBadge.jsx';
import BayesView from './BayesView.jsx';
import CannotDoYet from './CannotDoYet.jsx';
import { ExploratoryCheck, Credits, ValleyCover } from './AboutPanels.jsx';
import { TabPanel } from './TabBar.jsx';
import { rich, useLang } from '../i18n/index.jsx';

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

const MY_LOCATION = 'my-location';

const DAYS = [
  { offset: 0, key: 'dash.today' },
  { offset: 1, key: 'dash.tomorrow' },
];

const CHAPTER_COPY = {
  setting: {
    number: '01',
    en: ['SHARED CONTEXT', 'Place & timing', 'Start with the community and day you want to understand.'],
    es: ['CONTEXTO COMPARTIDO', 'Lugar y fecha', 'Elige la comunidad y el día que quieres consultar.'],
  },
  outlook: {
    number: '02',
    en: ['FORECAST & EXPLANATION', 'Hourly outlook', 'An experimental weather-based indicator, with its source and uncertainty beside it.'],
    es: ['PRONÓSTICO Y EXPLICACIÓN', 'Detalle por hora', 'Un indicador experimental basado en el clima, con su fuente e incertidumbre a la vista.'],
  },
  cycle: {
    number: '03',
    en: ['RULE-BASED PIPELINE', 'Prepare the daily message', 'Review how the cycle turns the forecast and available evidence into a community-ready message.'],
    es: ['PROCESO DE REGLAS', 'Prepara el aviso del día', 'Revisa cómo el ciclo reúne el pronóstico y la evidencia disponible para redactar un mensaje comunitario.'],
  },
  communicate: {
    number: '04',
    en: ['RADIO, SMS & CALL', 'From warning to confirmation', 'Review the script and assign it to the Willaq. After 45 seconds without confirmation, the demo alerts the backup.'],
    es: ['RADIO, SMS Y LLAMADA', 'Del aviso a la confirmación', 'Revisa el guion y asigna el aviso al Willaq. Si no responde en 45 segundos, la demo lo pasa al suplente.'],
  },
  delivery: {
    number: '05',
    en: ['CONFIRM & TAKE AWAY', 'Delivery & print', 'Follow the demo confirmation flow or prepare a printable summary for a community notice board.'],
    es: ['CONFIRMACIÓN Y COPIA', 'Entrega e impresión', 'Recorre la confirmación de demostración o prepara un resumen imprimible para el tablón comunal.'],
  },
  map: {
    number: '06',
    en: ['MAP & DECLARATIONS', 'Place & declarations', 'Explore approximate community locations and the demo declaration layer.'],
    es: ['MAPA Y DECLARACIONES', 'Territorio y avisos', 'Explora ubicaciones aproximadas de comunidades y la capa de declaraciones de demostración.'],
  },
  evidence: {
    number: '07',
    en: ['REPLAY & COMMUNITY INPUT', 'Evidence & context', 'Historical satellite detections are signals to review, never confirmed fires.'],
    es: ['REPRODUCCIÓN Y APORTE COMUNAL', 'Evidencia y contexto', 'Las detecciones satelitales históricas son señales para revisar, nunca incendios confirmados.'],
  },
  notes: {
    number: '08',
    en: ['METHOD & LIMITS', 'Project notes', 'Read the prototype’s limits, method and sources before using its information.'],
    es: ['MÉTODO Y LÍMITES', 'Notas del proyecto', 'Conoce los límites, el método y las fuentes del prototipo antes de usar su información.'],
  },
};

function ChapterIntro({ id, chapter, lang }) {
  const [eyebrow, title, description] = CHAPTER_COPY[chapter][lang === 'es' ? 'es' : 'en'];
  return (
    <header className={`chapter-intro col-12 chapter-${chapter}`} aria-labelledby={id}>
      <p className="chapter-eyebrow"><span>{CHAPTER_COPY[chapter].number}</span><span>{eyebrow}</span></p>
      <h2 id={id} tabIndex={-1}>{title}</h2>
      <p>{description}</p>
    </header>
  );
}

// Keep the tab hash when jumping to a heading, including from the keyboard.
function Jump({ to, children }) {
  function move() {
    const target = document.getElementById(to);
    if (!target) return;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
  }
  return <button type="button" onClick={move}>{children}</button>;
}

export default function Dashboard({ tab = 'today', prepare, onStatus, simple = false }) {
  const { t, lang } = useLang();
  const [selectedId, setSelectedId] = useState(COMMUNITIES[0].id);
  // Optional "Use my location": rounded position, in memory only (never stored), shown as a temporary point.
  const [myLoc, setMyLoc] = useState(null);
  const allCommunities = useMemo(
    () => (myLoc ? [...COMMUNITIES, { id: MY_LOCATION, name: t('loc.name'), lat: myLoc.lat, lon: myLoc.lon, approx: true, temporary: true }] : COMMUNITIES),
    [myLoc, lang], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const community = allCommunities.find((c) => c.id === selectedId) ?? COMMUNITIES[0];
  const [weather, setWeather] = useState(null);
  const [saved, setSaved] = useState(null); // { savedAt } when showing the last saved copy instead of a live response
  const online = useOnline();
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [dayOffset, setDayOffset] = useState(0);
  const [declaring, setDeclaring] = useState(false);
  const [draft, setDraft] = useState(null);
  const ownDeclarations = useDeclarations();
  // Anonymous community notices from the real Telegram channel (/api/log): community + day + time block only,
  // so they are placed at the community centre and labelled as such.
  const live = useLiveLog();
  const telegramNotices = useMemo(
    () =>
      (live.data?.notices ?? []).flatMap((n, i) => {
        const c = COMMUNITIES.find((x) => x.id === n.community);
        return c ? [{ id: `tg-${n.date}-${i}`, lat: c.lat, lon: c.lon, date: n.date, start: n.start, end: n.end, type: 'Other', communityId: c.id, communityName: c.name, telegram: true }] : [];
      }),
    [live.data],
  );
  const declarations = useMemo(() => [...EXAMPLE_DECLARATIONS, ...ownDeclarations, ...telegramNotices], [ownDeclarations, telegramNotices]);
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
  const liveFires = useLiveFires(tab === 'map');
  const [point, setPoint] = useState(null); // tapped point, rounded to 0.01°, memory only
  const frameHotspots = useMemo(() => nearPilot(hotspots), [hotspots]);
  const checks = useMemo(() => crossCheck(hotspots, declarations), [hotspots, declarations]);
  const [hotspotId, setHotspotId] = useState(null);
  const [visibleHotspotIds, setVisibleHotspotIds] = useState(null);
  const [spread, setSpread] = useState(null);
  const [observed, setObserved] = useState(null); // last community-observations result
  useEffect(() => setObserved(null), [community.id, community.lat, dayOffset]);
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
    setSaved(null);
    fetchHourly(community.lat, community.lon)
      .then((w) => {
        if (!alive) return;
        setWeather(w);
        if (!community.temporary) saveWeather(community.id, w); // a personal location is never stored
      })
      .catch((e) => {
        if (!alive) return;
        // No connection or API error: show the last saved alert for this community, clearly labelled, if there is one.
        const copy = community.temporary ? null : loadWeather(community.id);
        if (copy) {
          setWeather({ ...copy.weather, saved: true });
          setSaved({ savedAt: copy.savedAt });
        } else {
          setError(e.message || 'Weather request failed');
        }
        appendLog({ type: 'weather_failed', community: community.name, text: t('dash.weatherFailedLog', { error: e.message || '?' }) });
      });
    return () => {
      alive = false;
    };
  }, [community.id, community.lat, community.lon, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  // Back online while showing a saved copy (or an error): fetch live weather again.
  useEffect(() => {
    if (online && (saved || error)) setAttempt((n) => n + 1);
  }, [online]); // eslint-disable-line react-hooks/exhaustive-deps

  const summary = useMemo(() => {
    if (!weather) return null;
    // A saved copy is read as of the day it was fetched, so "today" is that day, not a re-dated old forecast.
    const now = weather.saved ? Date.parse(weather.fetchedAt) : Date.now();
    const s = dailySummary(community, weather, dayOffset, now);
    return s.hours.length ? { ...s, saved: Boolean(weather.saved) } : null;
  }, [weather, community, dayOffset]);

  // "Real fire season" mode (Today tab only): a real past day for Calca, HISTORICAL REPLAY.
  const [mode, setMode] = useState('live');
  const [replayWeather, setReplayWeather] = useState(null);
  const [replayError, setReplayError] = useState(null);
  const seasonCommunity = COMMUNITIES.find((c) => c.id === 'calca') ?? COMMUNITIES[0];
  const seasonDay = useMemo(() => (satellite ? seasonReplayDay(hotspots, seasonCommunity) : null), [satellite, hotspots, seasonCommunity]);
  useEffect(() => {
    if (mode !== 'season' || !seasonDay || replayWeather?.archiveDate === seasonDay.date) return undefined;
    let alive = true;
    setReplayError(null);
    fetchArchiveHourly(seasonCommunity.lat, seasonCommunity.lon, seasonDay.date)
      .then((w) => alive && setReplayWeather(w))
      .catch((e) => alive && setReplayError(e.message || 'request failed'));
    return () => {
      alive = false;
    };
  }, [mode, seasonDay, replayWeather, seasonCommunity]);
  const replaySummary = useMemo(() => {
    if (!replayWeather || !seasonDay) return null;
    const s = dailySummary(seasonCommunity, replayWeather, 0, limaTime(seasonDay.date, 12));
    return s.hours.length ? { ...s, replay: true } : null;
  }, [replayWeather, seasonDay, seasonCommunity]);
  useEffect(() => {
    if (simple) { setDayOffset(0); setMode('live'); }
  }, [simple]);
  const season = mode === 'season';
  const es = lang === 'es';
  const todaySummary = season ? replaySummary : summary;

  // Weather source and time for the header badge (visible on every tab).
  useEffect(() => {
    if (season && tab === 'today' && !simple) {
      onStatus?.({ summary: replaySummary, error: replayError, online });
      return;
    }
    const base = error ? { error } : weather ? { summary: { source: weather.source, fetchedAt: weather.fetchedAt, isDemo: Boolean(engine.IS_MOCK), saved: Boolean(weather.saved) } } : null;
    onStatus?.(base || !online ? { ...base, online } : null);
  }, [weather, error, online, onStatus, season, replaySummary, replayError, tab, simple]);

  const retry = () => setAttempt((n) => n + 1);
  // Shown on tabs that need the weather when it is not there (never fake numbers).
  const weatherNotice = (
    <div className="col-12">
      {error ? (
        <div className="error-box" role="alert">
          <p>
            <strong>{t('dash.weatherErrorTitle')}</strong>{t('dash.weatherErrorBody', { name: community.name, error })}
          </p>
          <button type="button" className="btn" onClick={retry}>{t('dash.tryAgain')}</button>
        </div>
      ) : weather && !summary ? (
        <p className="error" role="alert">{t('dash.noHourly')}</p>
      ) : (
        <p className="meta" aria-live="polite">{t('dash.loadingWeather', { name: community.name })}</p>
      )}
    </div>
  );
  const communityBar = (headingId, extra) => (
    <section className="panel col-12 today-context__controls" aria-labelledby={headingId}>
      <h2 id={headingId}>
        {t('dash.community')} <Badge type="approx" /> <Badge type="demo">{t('dash.demoCommunities')}</Badge>
      </h2>
      <p className="sub">{t('dash.communitySub')}</p>
      <CommunitySelector communities={allCommunities} selectedId={community.id} onSelect={setSelectedId} />
      {extra}
    </section>
  );

  if (simple) {
    return (
      <SimpleView onPrepare={prepare} summary={dayOffset === 0 ? summary : null} communities={COMMUNITIES} selectedId={community.id} onSelect={(id) => { setDayOffset(0); setSelectedId(id); }} error={error && !weather}>
        {summary && weather && <PhysicsExplainer summary={summary} simple />}
      </SimpleView>
    );
  }

  return (
    <>
      <TabPanel id="today" active={tab === 'today'}>
        <div className="col-12" id="bulletin" tabIndex={-1}>
          {!season && !summary && weatherNotice}
          {todaySummary && <TodayHeadline summary={todaySummary} replayHotspots={season ? seasonDay?.hotspots : null}
            onPrepare={season ? null : prepare} />}
        </div>
        <div id="place" tabIndex={-1} className="today-context">
          {!season && <ChapterIntro id="today-place-title" chapter="setting" lang={lang} />}
          {!season && communityBar('community-h', (
          <>
            {COMMUNITIES_SOURCE && (
              <p className="meta">
                {t('dash.coordsNote')}{' '}
                {COMMUNITIES_SOURCE.url ? (
                  <a href={COMMUNITIES_SOURCE.url} target="_blank" rel="noopener noreferrer">{COMMUNITIES_SOURCE.label}</a>
                ) : (
                  COMMUNITIES_SOURCE.label
                )}
                .
              </p>
            )}
            <LocationPanel
              communities={COMMUNITIES}
              hotspots={hotspots}
              myLoc={myLoc}
              onInside={(p) => { setMyLoc(p); setSelectedId(MY_LOCATION); }}
              onClear={(fallbackId) => { setMyLoc(null); if (selectedId === MY_LOCATION) setSelectedId(fallbackId ?? COMMUNITIES[0].id); }}
            />
            <div className="row" role="group" aria-label={t('dash.chooseDay')}>
              <div className="tabs" style={{ margin: 0 }}>
                {DAYS.map((d) => (
                  <button key={d.offset} type="button" aria-pressed={dayOffset === d.offset} onClick={() => setDayOffset(d.offset)}>
                    {t(d.key)}
                  </button>
                ))}
              </div>
              {summary?.isForecast && <span className="meta">{t('dash.forecastNote')}</span>}
            </div>
          </>
          ))}
          <section className="panel col-12 mode-switch today-context__mode" aria-labelledby="mode-h">
            <h2 id="mode-h" className="visually-hidden">{t('mode.label')}</h2>
            <div className="tabs" role="group" aria-label={t('mode.label')} style={{ margin: 0 }}>
              <button type="button" aria-pressed={!season} onClick={() => setMode('live')}>{t('mode.live')}</button>
              <button type="button" aria-pressed={season} onClick={() => setMode('season')} disabled={!seasonDay}>
                {t('mode.season', { date: seasonDay?.date ?? '…' })}
              </button>
            </div>
            {season && (
              <p className="meta" style={{ marginTop: 8 }}>
                <Badge type="replay" /> {t('mode.seasonNote')}
              </p>
            )}
            {satellite && !seasonDay && <p className="meta">{t('mode.noDay')}</p>}
            {season && replayError && <p className="error" role="alert">{t('mode.error', { error: replayError })}</p>}
            {season && !replayError && !replaySummary && seasonDay && <p className="meta" aria-live="polite">{t('mode.loading', { date: seasonDay.date })}</p>}
            {todaySummary && <Jump to="bulletin">{es ? 'Ver aviso' : 'View warning'} · {todaySummary.community.name} ↑</Jump>}
          </section>
        </div>
        <ChapterIntro id="today-outlook-title" chapter="outlook" lang={lang} />
        <div className="today-outlook-grid">
          {todaySummary && <RiskChart summary={todaySummary} />}
          {todaySummary && <ExplanationCard summary={todaySummary} />}
        </div>
        {todaySummary && <details className="folio">
          <summary>{es ? 'Evidencia, incertidumbre e índices meteorológicos' : 'Evidence, uncertainty and weather indices'}</summary>
          <div className="today-evidence-stack">
            {!season && summary && weather && dayOffset === 0 && <TrustPanel summary={summary} weather={weather} />}
            {todaySummary && (season ? replayWeather : weather) && <ProbabilityPanel summary={todaySummary} weather={season ? replayWeather : weather} />}
            {todaySummary && (season ? replayWeather : weather) && <IndicatorPanel summary={todaySummary} weather={season ? replayWeather : weather} />}
          </div>
        </details>}
        {todaySummary && (season || dayOffset === 0) && (
          <details className="physics-details">
            <summary>{lang === 'es' ? 'Explorar la explicación del valle paso a paso' : 'Explore the valley explanation step by step'}</summary>
            <PhysicsExplainer key={season ? 'replay' : 'live'} summary={todaySummary} />
          </details>
        )}
        <ChapterIntro id="today-cycle-title" chapter="cycle" lang={lang} />
        {season && <p className="col-12 meta">{es
          ? 'La reproducción histórica termina aquí. El ciclo usa el pronóstico actual de ' + community.name + '.'
          : 'The historical replay ends here. The cycle uses the current forecast for ' + community.name + '.'}</p>}
        <CycleRunner key={`${community.id}-${community.lat}-${community.lon}`} community={community} runOnMount={Boolean(community.temporary)} verifierContext={satellite ? { checks, sourceLabel: lang === 'es' && satellite.range ? t('sat.replayLabel', { range: satellite.range.replace(' to ', ' al ') }) : satellite.label } : undefined} />
      </TabPanel>

      <TabPanel id="communicate" active={tab === 'communicate'}>
        <ChapterIntro id="communicate-prep-title" chapter="communicate" lang={lang} />
        {!summary && weatherNotice}
        {summary && (
          <p className="col-12 meta tab-context">
            {rich(t('dash.tabContext', { name: community.name, day: t(summary.dayOffset === 1 ? 'dayWord.tomorrow' : 'dayWord.today'), date: summary.date }))}
          </p>
        )}
        {summary && <nav className="waypoints col-12" aria-label={es ? 'Canales' : 'Channels'}>
          <Jump to="msg-h">{es ? 'Radio y SMS' : 'Radio & SMS'}</Jump>
          <Jump to="willaq-h">{es ? 'Probar Willaq' : 'Try Willaq'}</Jump>
          <Jump to="phone-h">{es ? 'Teléfono' : 'Phone'}</Jump>
          <Jump to="tglive-h">Telegram</Jump><Jump to="a5-h">{es ? 'Imprimir' : 'Print'}</Jump>
        </nav>}
        {summary && <MessagesPanel summary={summary} />}
        {summary && <WillaqPanel summary={summary} />}
        <ChapterIntro id="communicate-delivery-title" chapter="delivery" lang={lang} />
        {summary && <PhoneSimulator summary={summary} />}
        <TelegramLive />
        {summary && <PrintableCard summary={summary} />}
      </TabPanel>

      <TabPanel id="map" active={tab === 'map'}>
        <ChapterIntro id="map-place-title" chapter="map" lang={lang} />
        <nav className="waypoints col-12" aria-label={es ? 'Explorar' : 'Explore'}>
          <Jump to="map-h">{es ? 'Mapa' : 'Map'}</Jump><Jump to="layers">{es ? 'Ver áreas protegidas' : 'View protected areas'}</Jump>
          <Jump to="sat-h">{es ? 'Ver historial FIRMS' : 'View FIRMS history'}</Jump><Jump to="bayes-h">Bayes</Jump>
          {summary && simulateSpread && <Jump to="spread-h">{es ? 'Simulación' : 'Simulation'}</Jump>}
        </nav>
        <section className="panel col-12 map-workspace" aria-labelledby="map-h">
          <h2 id="map-h">
            {t('dash.mapTitle')} <Badge type="approx" /> <Badge type="demo">{t('dash.demoCommunities')}</Badge>
          </h2>
          <p className="sub">{t('dash.mapSub')}</p>
          <CommunitySelector communities={allCommunities} selectedId={community.id} onSelect={setSelectedId} />
          <div className="map-data-context" role="group" aria-label={es ? 'Estado y origen de los datos del mapa' : 'Map data status and sources'}>
            <section>
              <h3>{es ? 'Pronóstico meteorológico' : 'Weather forecast'}</h3>
              {weather
                ? <SourceBadge summary={{ ...weather, isDemo: Boolean(engine.IS_MOCK) }} />
                : <p role="status" className="meta">{error ? (es ? 'Clima no disponible' : 'Weather unavailable') : (es ? 'Consultando pronóstico…' : 'Checking forecast…')}</p>}
              <p className="meta">{weather?.saved ? (es ? 'Copia guardada; no es un dato en vivo.' : 'Saved copy; this is not live data.') : (es ? 'Para la comunidad seleccionada.' : 'For the selected community.')}</p>
            </section>
            <section>
              <h3>{es ? 'NASA FIRMS · últimas 48 h' : 'NASA FIRMS · last 48 h'}</h3>
              <LiveFiresStatus state={liveFires} />
            </section>
            <section>
              <h3>{es ? 'Archivo FIRMS histórico' : 'Historical FIRMS archive'}</h3>
              {satellite?.kind === 'replay'
                ? <><Badge type="replay">{satellite.range}</Badge><p className="meta">{hotspots.length} {es ? 'detecciones archivadas. No son observaciones actuales ni incendios confirmados.' : 'archived detections. These are not current observations or confirmed fires.'}</p></>
                : <p className="meta">{satellite ? (es ? 'Replay de demostración' : 'Demo replay') : (es ? 'Cargando archivo…' : 'Loading archive…')}</p>}
            </section>
            <section>
              <h3>{es ? 'Declaraciones locales' : 'Local declarations'}</h3>
              <p><Badge type="demo">{es ? 'DATOS DEMO' : 'DEMO DATA'}</Badge></p>
              <p className="meta">{es ? 'Las D locales y sus coincidencias son ejemplos guardados en este navegador. Los avisos de Telegram se identifican por separado.' : 'Local D markers and their matches are examples stored in this browser. Telegram notices are identified separately.'}</p>
            </section>
          </div>
          <CommunityMap communities={allCommunities} selectedId={community.id} onSelect={setSelectedId} picking={declaring} extraPoints={frameHotspots} visible={tab === 'map'}>
            <MapClickCatcher active={declaring} onPick={(p) => { setDraft(p); setDeclaring(false); }} />
            <PointPicker active={!declaring} onPick={setPoint} />
            <PointMarker point={point} />
            <DeclarationLayer declarations={declarations} draft={draft} />
            <HotspotLayer checks={checks} selectedId={hotspotId} onSelect={setHotspotId} visibleIds={visibleHotspotIds} />
            <MapSignalLegendControl replayRange={satellite?.range} liveState={liveFires.status} />
            {liveFires.status === 'ready' && <LiveFiresLayer detections={liveFires.data.detections} />}
            {spread?.grid && <SpreadLayer result={spread} />}
            {showProtected && <ProtectedAreaLayer areas={protectedAreas} communities={COMMUNITIES} />}
          </CommunityMap>
          <MapSignalGuide checks={checks} selectedId={hotspotId} onSelect={setHotspotId} onVisibleChange={setVisibleHotspotIds} />
          <PointPanel point={point} onClear={() => setPoint(null)} />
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
          <div id="layers" className="layer-toggles">
            <label>
              <input type="checkbox" checked={showProtected} onChange={(e) => setShowProtected(e.target.checked)} /> {t('dash.protectedToggle')}
            </label>
            {showProtected && protectedAreas && (
              <span className="meta">
                {t('dash.protectedSource')}{' '}
                <a href={protectedAreas[0]?.sourceUrl ?? 'https://geoservidorperu.minam.gob.pe/'} target="_blank" rel="noopener noreferrer">{t('dash.protectedLink')}</a>
                {t('dash.protectedRest', { km: NEAR_PROTECTED_KM })}
              </span>
            )}
            {showProtected && !protectedAreas && !paError && <span className="meta">{t('dash.loadingBoundary')}</span>}
            {paError && <span className="error" role="alert">{paError}</span>}
          </div>
        </section>
        <ChapterIntro id="map-evidence-title" chapter="evidence" lang={lang} />
        {satellite ? (
          <SatellitePanel satellite={satellite} checks={checks} selectedId={hotspotId} onSelect={setHotspotId} community={community} />
        ) : (
          <section className="panel col-12" aria-labelledby="sat-h">
            <h2 id="sat-h">{t('dash.satTitle')}</h2>
            {satError ? <p className="error" role="alert">{t('dash.satError', { error: satError })}</p> : <p className="meta" aria-live="polite">{t('dash.satLoading')}</p>}
          </section>
        )}
        <BayesView check={checks.find((c) => c.hotspot.id === hotspotId) ?? null} />
        {!summary && weatherNotice}
        {summary && typeof applyCommunityObservations === 'function' && (
          <ObservationsPanel key={`${community.id}-${dayOffset}`} summary={summary} apply={applyCommunityObservations} onResult={setObserved} />
        )}
        {summary && typeof simulateSpread === 'function' && (
          <SpreadPanel key={`spread-${community.id}`} summary={summary} weather={weather} declarations={declarations} simulate={simulateSpread} result={spread} setResult={setSpread} communityDryDays={observed?.summary?.communityObservations?.observedDryDays ?? null} />
        )}
      </TabPanel>

      <TabPanel id="about" active={tab === 'about'}>
        <ValleyCover />
        <nav className="waypoints col-12" aria-label={es ? 'Proyecto' : 'Project'}>
          <Jump to="validation-h">{es ? 'Evidencia' : 'Evidence'}</Jump>
          <Jump to="cdy-h">{es ? 'Límites' : 'Limitations'}</Jump>
          <Jump to="credits-h">{es ? 'Fuentes y equipo' : 'Sources and team'}</Jump>
          <Jump to="next-steps">{es ? 'Próximos pasos' : 'Next steps'}</Jump>
        </nav>
        <section className="col-12 evidence-brief" aria-labelledby="validation-h">
          <h2 id="validation-h">{es ? '¿Qué respalda este aviso?' : 'What supports this warning?'}</h2>
          <div>
            <article>
              <h3>{es ? 'El aviso · Reglas v0.1' : 'Warning · v0.1 rules'}</h3>
              <p>{es ? 'El puntaje combina viento (45 %), sequedad del aire (35 %) y días sin lluvia (20 %). Los pesos son supuestos. La ventana exige al menos dos horas seguidas con puntaje inferior a 45 y viento menor a 15 km/h. Si se prevén ráfagas de 39 km/h o más, se excluye esa hora.' : 'The hourly score combines wind (45%), air dryness (35%) and days without rain (20%). Weights are assumptions. A window requires at least two consecutive hours below 45 points with wind below 15 km/h. Forecast gusts of 39 km/h or more exclude an hour.'}</p>
              <strong>{es ? '268 de 305 días-comunidad' : '268 of 305 community-days'}</strong>
              <p>{es ? 'En septiembre y octubre de 2026, el máximo diario fue alto o muy alto el 87,9 % de las veces. Falsas alarmas frente a FIRMS: 222 de 259 días sin detección (85,7 %) también marcaron alto o muy alto. El satélite puede omitir quemas.' : 'In September and October 2026, 87.9% peaked at high or very high. The false-alarm rate against FIRMS was 85.7% (222 of 259 days without a detection also scored that high). Satellites can miss burns.'}</p>
            </article>
            <article>
              <h3>{es ? 'Detecciones · Modelo v0.3' : 'Detections · v0.3 model'}</h3>
              <p>{es ? 'Este modelo aparte usa humedad, ráfagas, días secos, índice de Fosberg y déficit de presión de vapor. Se entrenó con 2023–2025 y se probó del 1 de septiembre al 12 de diciembre de 2026 en cinco comunidades.' : 'This separate model uses humidity, gusts, dry days, the Fosberg index and vapour pressure deficit. Trained on 2023–2025, it was tested across five communities from 1 September to 12 December 2026.'}</p>
              <strong>{es ? 'AUC 0,797 · 515 días-comunidad' : 'AUC 0.797 · 515 community-days'}</strong>
              <p>{es ? 'Al comparar un día con detección FIRMS a 10 km o menos y otro sin detección, el modelo suele dar mayor puntuación al primero. El AUC mide ese orden. No mide aciertos al predecir incendios ni decide el aviso.' : 'For a pair of days with and without a FIRMS detection within 10 km, the model tends to rank the detection day higher. AUC measures that ranking. It does not measure wildfire prediction accuracy or determine the warning.'}</p>
            </article>
          </div>
          <p>{es ? 'Validación comunitaria pendiente. La confirmación simulada no demuestra comprensión ni cambios de conducta. Falta revisar y grabar el quechua con hablantes nativos.' : 'Community validation pending. A simulated confirmation cannot establish comprehension or behaviour change. Native Quechua review and recording are pending.'}</p>
          <a href="https://github.com/Belesq/nina-willay/blob/87f9255/docs/VALIDATION.md">{es ? 'Consultar métodos y resultados' : 'Review methods and results'} ↗</a>
        </section>
        <JuryCards />
        <WhyStrip />
        <details className="folio">
          <summary>{es ? 'Historial de detecciones por semana · NASA FIRMS' : 'Weekly detection history · NASA FIRMS'}</summary>
          <SeasonWeeksChart />
        </details>
        <ChapterIntro id="about-notes-title" chapter="notes" lang={lang} />
        <CannotDoYet />
        <details className="folio">
          <summary>{es ? 'Metodología y revisión histórica' : 'Method and historical review'}</summary>
          <ExploratoryCheck />
        </details>
        <details className="folio">
          <summary>{es ? 'Registro local de acciones · Demo' : 'Local activity log · Demo'}</summary>
          <AuditLog />
        </details>
        <Credits />
        <section className="panel col-12" aria-labelledby="next-steps">
          <h2 id="next-steps">{es ? 'Próximos pasos' : 'Next steps'}</h2>
          <p>{es
            ? 'Proponemos contrastar el indicador con observaciones locales, probar la comprensión de los avisos con las comunidades y revisar el quechua con hablantes nativos antes de usarlo en campo.'
            : 'We propose comparing the indicator with local observations, testing whether communities understand the warnings and reviewing Quechua with native speakers before field use.'}</p>
        </section>
      </TabPanel>
    </>
  );
}

