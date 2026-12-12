// Approximate district-capital points for the Sacred Valley pilot communities.
// INEI lists the capital points in degrees, minutes and seconds. Convert to
// decimal degrees (south and west are negative) and round to four places.
const source = 'INEI, Compendio Estadístico Cusco 2025, Table 1.2 (district-capital locations, 2024), pp. 24–26: https://www.inei.gob.pe/media/MenuRecursivo/publicaciones_digitales/Est/CompDptal2025/Cusco2025.pdf';

export const COMMUNITIES = [
  { id: 'calca', name: 'Calca', lat: -13.3211, lon: -71.9556, approx: true, source },
  { id: 'pisac', name: 'Pisac', lat: -13.4206, lon: -71.8506, approx: true, source },
  { id: 'urubamba', name: 'Urubamba', lat: -13.3056, lon: -72.1161, approx: true, source },
  { id: 'ollantaytambo', name: 'Ollantaytambo', lat: -13.2589, lon: -72.2633, approx: true, source },
  { id: 'chinchero', name: 'Chinchero', lat: -13.3919, lon: -72.0489, approx: true, source },
];
