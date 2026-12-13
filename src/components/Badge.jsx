import { useLang } from '../i18n/index.jsx';

const CLS = {
  experimental: 'badge-experimental',
  demo: 'badge-demo',
  demoPeople: 'badge-demo',
  real: 'badge-real',
  replay: 'badge-replay',
  temp: 'badge-temp',
  approx: 'badge-approx',
  illustrative: 'badge-temp',
};

export default function Badge({ type, children, title }) {
  const { t } = useLang();
  const known = type in CLS;
  return (
    <span className={`badge ${CLS[known ? type : 'demo']}`} title={title}>
      {children ?? t(`badge.${known ? type : 'demo'}`)}
    </span>
  );
}
