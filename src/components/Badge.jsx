const TYPES = {
  experimental: { cls: 'badge-experimental', label: 'Experimental' },
  demo: { cls: 'badge-demo', label: 'Demo data' },
  demoPeople: { cls: 'badge-demo', label: 'Demo people' },
  real: { cls: 'badge-real', label: 'Real data' },
  replay: { cls: 'badge-replay', label: 'Historical replay' },
  temp: { cls: 'badge-temp', label: 'Temp audio' },
  approx: { cls: 'badge-approx', label: 'Approx. location' },
  illustrative: { cls: 'badge-temp', label: 'Illustrative simulation' },
};

export default function Badge({ type, children, title }) {
  const t = TYPES[type] ?? TYPES.demo;
  return (
    <span className={`badge ${t.cls}`} title={title}>
      {children ?? t.label}
    </span>
  );
}
