// DEMO burn declarations stored only in this browser's localStorage.
// Shape: { id, lat, lon, communityId, communityName, date: 'YYYY-MM-DD', start: hour, end: hour, type, createdAt, demo: true }
// No names or phone numbers are stored.
import { useEffect, useState } from 'react';

const KEY = 'ninawillay.declarations.v1';
const EVT = 'ninawillay:declarations';

export const BURN_TYPES = ['Pasture renewal', 'Field clearing', 'Crop residue', 'Other'];

export function readDeclarations() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? [];
  } catch {
    return [];
  }
}

function write(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(EVT));
}

export function addDeclaration(d) {
  const item = { ...d, id: `decl-${Date.now()}`, createdAt: new Date().toISOString(), demo: true };
  write([item, ...readDeclarations()]);
  return item;
}

export function removeDeclaration(id) {
  write(readDeclarations().filter((d) => d.id !== id));
}

export function useDeclarations() {
  const [list, setList] = useState(readDeclarations);
  useEffect(() => {
    const on = () => setList(readDeclarations());
    window.addEventListener(EVT, on);
    window.addEventListener('storage', on);
    return () => {
      window.removeEventListener(EVT, on);
      window.removeEventListener('storage', on);
    };
  }, []);
  return list;
}
