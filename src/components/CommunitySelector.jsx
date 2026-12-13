import { useLang } from '../i18n/index.jsx';

export default function CommunitySelector({ communities, selectedId, onSelect }) {
  const { t } = useLang();
  return (
    <div className="selector" role="group" aria-label={t('dash.chooseCommunity')}>
      {communities.map((c) => (
        <button key={c.id} type="button" aria-pressed={c.id === selectedId} onClick={() => onSelect(c.id)}>
          {c.name}
        </button>
      ))}
    </div>
  );
}
