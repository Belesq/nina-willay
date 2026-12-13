// The four tabs of the single-page app. One URL; the hash (#today, #communicate, #map, #about) picks the tab.
export const TABS = [
  { id: 'today', label: 'Today', icon: '☀' },
  { id: 'communicate', label: 'Communicate', icon: '📣' },
  { id: 'map', label: 'Map & verify', icon: '🗺' },
  { id: 'about', label: 'About', icon: 'ⓘ' },
];

export const DEFAULT_TAB = 'today';

/** Tab for a location hash, or null when the hash is not a tab (e.g. #content from the skip link). */
export function tabFromHash(hash = '') {
  const h = hash.replace(/^#\/?/, '');
  if (h === '' ) return DEFAULT_TAB;
  if (h.startsWith('cannot-do-yet')) return 'about'; // old link to the limits page
  return TABS.some((t) => t.id === h) ? h : null;
}
