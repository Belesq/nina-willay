import { useLang } from '../i18n/index.jsx';
import { BOT_USERNAME } from '../lib/liveLog.js';

const REPO = 'https://github.com/Belesq/nina-willay/blob/main';

// "For the judges": one card per judging criterion with links to the evidence.
export default function JuryCards() {
  const { t } = useLang();
  const ext = { target: '_blank', rel: 'noopener noreferrer' };
  const cards = [
    { k: 'importance', links: [{ l: t('jury.l.why'), h: 'https://github.com/Belesq/nina-willay#2-why-it-matters', ext }, { l: t('jury.l.sources'), h: `${REPO}/docs/SOURCES.md`, ext }] },
    { k: 'neglect', links: [{ l: t('jury.l.neglect'), h: `${REPO}/docs/NEGLECT.md`, ext }, { l: t('jury.l.search'), h: `${REPO}/docs/NEGLECT.md#3-search-methodology`, ext }] },
    { k: 'build', links: [{ l: '/simple', h: '/simple' }, { l: '/explica', h: '/explica?c=calca' }, { l: '/estado', h: '/estado' }, BOT_USERNAME ? { l: `@${BOT_USERNAME}`, h: `https://t.me/${BOT_USERNAME}`, ext } : null] },
    { k: 'honesty', links: [{ l: t('jury.l.validation'), h: `${REPO}/docs/VALIDATION.md`, ext }, { l: t('jury.l.cannot'), h: `${REPO}/docs/CANNOT_DO_YET.md`, ext }, { l: t('jury.l.field'), h: `${REPO}/docs/FIELD_TEST.md`, ext }, { l: t('jury.l.audit'), h: `${REPO}/docs/AUDIT.md`, ext }] },
    { k: 'tiebreak', links: [{ l: t('jury.l.neglect7'), h: `${REPO}/docs/NEGLECT.md#7-would-this-exist-if-we-hadnt-built-it`, ext }, { l: t('jury.l.recording'), h: `${REPO}/docs/RECORDING_SCRIPT.md`, ext }] },
  ];
  return (
    <section className="panel col-12 jury" aria-labelledby="jury-h">
      <h2 id="jury-h">{t('jury.title')}</h2>
      <p className="meta">{t('jury.nameNote')}</p>
      <div className="jury-grid">
        {cards.map((c) => (
          <article key={c.k} className="jury-card">
            <h3>{t(`jury.${c.k}.h`)}</h3>
            <p>{t(`jury.${c.k}.p`)}</p>
            <p className="jury-links">
              {c.links.filter(Boolean).map((x) => <a key={x.l} href={x.h} {...(x.ext ?? {})}>{x.l}</a>)}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
