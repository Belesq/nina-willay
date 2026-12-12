// Approximate district-capital points for the Sacred Valley pilot communities.
// Coordinates follow the UI's existing COMMUNITIES values; the source identifies
// each district capital and publishes its geographic location at rounded precision.
const source = 'INEI, Compendio Estadístico Cusco 2025, Table 1.2 (district-capital locations, 2024), pp. 24–26: https://www.inei.gob.pe/media/MenuRecursivo/publicaciones_digitales/Est/CompDptal2025/Cusco2025.pdf';

export const COMMUNITIES = [
  { id: 'calca', name: 'Calca', lat: -13.3226, lon: -71.9567, approx: true, source },
  { id: 'pisac', name: 'Pisac', lat: -13.4236, lon: -71.8506, approx: true, source },
  { id: 'urubamba', name: 'Urubamba', lat: -13.3047, lon: -72.1158, approx: true, source },
  { id: 'ollantaytambo', name: 'Ollantaytambo', lat: -13.2583, lon: -72.2633, approx: true, source },
  { id: 'chinchero', name: 'Chinchero', lat: -13.3925, lon: -72.0486, approx: true, source },
];
