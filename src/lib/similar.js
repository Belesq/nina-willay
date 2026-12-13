// "Un día parecido": the nearest past day for the same community in the standardized v0.3 feature space
// (same mean/SD as the model), 2023–2026 fire seasons. Historical context, not a forecast.
import model from '../engine/model_v03.json' with { type: 'json' };

export function similarDay(cid, features, data, excludeDate = null) {
  const rows = data?.communities?.[cid];
  if (!rows?.length || !features) return null;
  const names = data.features;
  const z = (i, x) => (x - model.mean[i]) / model.sd[i];
  const idx = names.map((n) => model.features.indexOf(n));
  if (idx.some((i) => i < 0)) return null;
  const q = names.map((n, k) => z(idx[k], features[n]));
  if (q.some((x) => !Number.isFinite(x))) return null;
  let best = null;
  for (const r of rows) {
    if (r[0] === excludeDate) continue;
    let d = 0;
    for (let k = 0; k < names.length; k++) d += (z(idx[k], r[1 + k]) - q[k]) ** 2;
    if (!best || d < best.d) best = { d, r };
  }
  if (!best) return null;
  return { date: best.r[0], detections: best.r[1 + names.length], distance: Math.round(Math.sqrt(best.d) * 100) / 100, features: Object.fromEntries(names.map((n, k) => [n, best.r[1 + k]])) };
}

const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function similarText(s, lang = 'es') {
  if (!s) return null;
  const [y, m, d] = s.date.split('-').map(Number);
  return lang === 'es'
    ? `Un día parecido: el ${d} de ${MES[m - 1]} de ${y}, con un clima parecido, el satélite vio ${s.detections} ${s.detections === 1 ? 'fuego' : 'fuegos'} a menos de 10 km.`
    : `A similar day: on ${d} ${MON[m - 1]} ${y}, with similar weather, the satellite saw ${s.detections} ${s.detections === 1 ? 'fire' : 'fires'} within 10 km.`;
}
