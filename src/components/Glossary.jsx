import { useState } from 'react';
import { useLang } from '../i18n/index.jsx';

/** A row of "term ?" buttons; each opens one plain-language sentence (ES/EN). */
export default function Glossary({ terms }) {
  const { t } = useLang();
  const [open, setOpen] = useState(null);
  return (
    <div className="glossary">
      <span className="glossary-row">
        {terms.map((k) => (
          <button key={k} type="button" className="glossary-btn" aria-expanded={open === k} onClick={() => setOpen(open === k ? null : k)}>
            {t(`gloss.${k}.term`)} <span aria-hidden="true">?</span>
          </button>
        ))}
      </span>
      {open && <p className="glossary-def" role="note"><strong>{t(`gloss.${open}.term`)}:</strong> {t(`gloss.${open}.def`)}</p>}
    </div>
  );
}
