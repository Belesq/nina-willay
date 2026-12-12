// Confidence in the INFORMATION about a hotspot, never blame on people.
export const CONFIDENCE = Object.freeze({
  SATELLITE_UNVERIFIED: 'satellite_unverified',
  COMMUNITY_REPORT_RECEIVED: 'community_report_received',
  CORROBORATED_BY_SECOND_SOURCE: 'corroborated_by_second_source',
  CONFIRMED_BY_AUTHORITY: 'confirmed_by_authority',
});

export const CONFIDENCE_LEVELS = [
  { id: CONFIDENCE.SATELLITE_UNVERIFIED, label: 'Satellite only, unverified', color: '#8a8a8a', text: 'One satellite detection. Could be a fire, a controlled burn or a false detection.' },
  { id: CONFIDENCE.COMMUNITY_REPORT_RECEIVED, label: 'Community report received', color: '#1d5fbf', text: 'A community declaration matches this place and time.' },
  { id: CONFIDENCE.CORROBORATED_BY_SECOND_SOURCE, label: 'Corroborated by a second source', color: '#b88a00', text: 'A second detection (another pass or satellite) within 1 km and 3 h.' },
  { id: CONFIDENCE.CONFIRMED_BY_AUTHORITY, label: 'Confirmed by an authority', color: '#6a2c91', text: 'An authority or brigade confirmed it.' },
];
