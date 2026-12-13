/** "Estación real: aeropuerto de Cusco (no es el valle). Ayer anunciamos … ; la estación midió …" (web and tests). */
export function stationText(cmp, lang = 'es') {
  if (!cmp) return null;
  const es = lang !== 'en';
  const g = (v) => (v == null ? '—' : `${v} km/h`);
  const r = (v) => (v == null ? '—' : es ? `${v} %` : `${v}%`);
  // METAR reports gusts only when notable; with none reported, the measured value is the strongest sustained wind.
  const measured = cmp.observed.gustReports > 0
    ? (es ? `ráfagas de ${g(cmp.observed.gust)}` : `gusts of ${g(cmp.observed.gust)}`)
    : (es ? `viento de hasta ${g(cmp.observed.gust)} (sin ráfagas reportadas)` : `wind up to ${g(cmp.observed.gust)} (no gusts reported)`);
  return es
    ? `Estación real: aeropuerto de Cusco (no es el valle). Ayer anunciamos ráfagas de hasta ${g(cmp.forecast.gust)} y humedad mínima ${r(cmp.forecast.rh)}; la estación midió ${measured} y humedad mínima ${r(cmp.observed.rh)}.`
    : `Real station: Cusco airport (not the valley). Yesterday we said gusts up to ${g(cmp.forecast.gust)} and minimum humidity ${r(cmp.forecast.rh)}; the station measured ${measured} and minimum humidity ${r(cmp.observed.rh)}.`;
}
