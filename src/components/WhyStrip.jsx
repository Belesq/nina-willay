// Short "why" strip for judges and first-time visitors. [SOURCE] placeholders are filled by Person 4.
export default function WhyStrip() {
  return (
    <details className="why col-12" open>
      <summary>Why Nina Willay exists</summary>
      <div className="why-grid">
        <div>
          <h3>The problem</h3>
          <p>
            In Peru, agricultural burns that get out of control are the main cause of forest fires, according to SERFOR,
            the national forest service <span className="source-placeholder">[SOURCE]</span>. Burning is a traditional,
            necessary farming tool, so bans alone have not worked <span className="source-placeholder">[SOURCE]</span>.
          </p>
        </div>
        <div>
          <h3>After the headlines</h3>
          <p>
            Fires make headlines every dry season, then the rains come and the topic disappears{' '}
            <span className="source-placeholder">[SOURCE]</span>. Prevention has to happen in exactly those quiet months,
            before the next season.
          </p>
        </div>
        <div>
          <h3>What we do differently</h3>
          <ul>
            <li><strong>Before ignition:</strong> lower relative risk hours, or “postpone today”.</li>
            <li><strong>Coordinates and verifies:</strong> burn declarations, Willaq confirmation, satellite cross-check.</li>
            <li><strong>Reaches people offline:</strong> community radio, SMS, voice and a printable card.</li>
          </ul>
        </div>
      </div>
    </details>
  );
}
