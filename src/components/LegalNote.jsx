import { useLang } from '../i18n/index.jsx';

// Calm legal framing shown next to the lower-relative-risk hours and on the limits page.
// Source: DS 011-2026-MIDAGRI, Art. 28 (see docs/SOURCES.md [S19]).
export default function LegalNote({ className = '' }) {
  const { t } = useLang();
  return (
    <p className={`legal-note ${className}`} role="note">
      <span aria-hidden="true">§ </span>
      {t('legal')}
    </p>
  );
}
