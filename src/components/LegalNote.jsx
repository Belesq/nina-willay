// Calm legal framing shown next to the lower-relative-risk hours and on the limits page.
// Source: DS 011-2026-MIDAGRI, Art. 28 (see docs/SOURCES.md [S19]).
export const LEGAL_NOTE =
  'Burning agrarian waste is prohibited in Peru (DS 011-2026-MIDAGRI, Art. 28). Nina Willay is not a permit system; if your community burns, follow local authorities.';

export default function LegalNote({ className = '' }) {
  return (
    <p className={`legal-note ${className}`} role="note">
      <span aria-hidden="true">§ </span>
      {LEGAL_NOTE}
    </p>
  );
}
