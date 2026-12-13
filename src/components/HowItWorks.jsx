import { useLang } from '../i18n/index.jsx';

const REPO = 'https://github.com/Belesq/nina-willay/blob/main';

// "How it works" in five steps, each linked to its evidence. Rules and data, no chatbot.
export default function HowItWorks({ setTab }) {
  const { t } = useLang();
  const go = (tab, id) => {
    setTab(tab);
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 120);
  };
  const steps = [
    { k: 'data', ev: [{ label: t('how.evStatus'), href: '/estado' }, { label: t('how.evMap'), onClick: () => go('map') }] },
    { k: 'rules', ev: [{ label: t('how.evValidation'), href: `${REPO}/docs/VALIDATION.md` }, { label: t('how.evExplain'), href: '/explica?c=calca' }] },
    { k: 'willaq', ev: [{ label: t('how.evLive'), onClick: () => go('communicate', 'tglive-h') }, { label: t('how.evPhone'), onClick: () => go('communicate', 'phone-h') }] },
    { k: 'community', ev: [{ label: t('how.evRadio'), onClick: () => go('communicate', 'msg-h') }, { label: t('how.evCard'), onClick: () => go('communicate', 'a5-h') }] },
    { k: 'ack', ev: [{ label: t('how.evLog'), onClick: () => go('communicate', 'tglive-h') }, { label: t('how.evYesterday'), onClick: () => document.getElementById('trust-h')?.scrollIntoView({ block: 'start' }) }] },
  ];
  return (
    <nav className="how-works" aria-labelledby="how-h">
      <h2 id="how-h">{t('how.title')}</h2>
      <ol>
        {steps.map((s) => (
          <li key={s.k}>
            <strong>{t(`how.${s.k}`)}</strong>
            <span className="how-ev">
              {s.ev.map((e) =>
                e.href ? (
                  <a key={e.label} href={e.href} {...(e.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{e.label}</a>
                ) : (
                  <button key={e.label} type="button" className="btn-link" onClick={e.onClick}>{e.label}</button>
                ),
              )}
            </span>
          </li>
        ))}
      </ol>
      <p className="how-line">{t('how.line')}</p>
    </nav>
  );
}
