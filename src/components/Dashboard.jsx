import { useEffect, useState } from 'react';
import { COMMUNITIES, fetchHourly, dailySummary } from '../engine/index.js';
import Badge from './Badge.jsx';
import CommunitySelector from './CommunitySelector.jsx';
import CommunityMap from './CommunityMap.jsx';
import CycleRunner from './CycleRunner.jsx';
import RiskChart from './RiskChart.jsx';
import ExplanationCard from './ExplanationCard.jsx';
import MessagesPanel from './MessagesPanel.jsx';
import AuditLog from './AuditLog.jsx';

export default function Dashboard() {
  const [selectedId, setSelectedId] = useState(COMMUNITIES[0].id);
  const community = COMMUNITIES.find((c) => c.id === selectedId);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    setSummary(null);
    setError(null);
    fetchHourly(community.lat, community.lon)
      .then((w) => alive && setSummary(dailySummary(community, w)))
      .catch((e) => alive && setError(e.message || 'Weather request failed'));
    return () => {
      alive = false;
    };
  }, [community]);

  return (
    <div className="grid">
      <section className="panel col-12" aria-labelledby="community-h">
        <h2 id="community-h">
          Community <Badge type="approx" /> <Badge type="demo">Demo communities</Badge>
        </h2>
        <p className="sub">Five pilot communities in the Sacred Valley. Markers use approximate district-capital coordinates.</p>
        <CommunitySelector communities={COMMUNITIES} selectedId={selectedId} onSelect={setSelectedId} />
        <CommunityMap communities={COMMUNITIES} selectedId={selectedId} onSelect={setSelectedId} />
        {error && <p className="error" role="alert">Could not load weather: {error}</p>}
        {!summary && !error && <p className="meta" aria-live="polite">Loading weather…</p>}
      </section>
      <CycleRunner key={community.id} community={community} />
      {summary && <RiskChart summary={summary} />}
      {summary && <ExplanationCard summary={summary} />}
      {summary && <MessagesPanel summary={summary} />}
      <AuditLog />

    </div>
  );
}
