import { describe, expect, it } from 'vitest';
import en from '../en.js';
import es from '../es.js';

// Every leaf as 'a.b.0.c' -> value.
function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object') flatten(v, key, out);
    else out[key] = v;
  }
  return out;
}
const EN = flatten(en);
const ES = flatten(es);
const placeholders = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const tags = (s) => [...String(s).matchAll(/<(\w+)>/g)].map((m) => m[1]).sort();

describe('interface dictionary', () => {
  it('has every key in both languages', () => {
    expect(Object.keys(ES).filter((k) => !(k in EN))).toEqual([]);
    expect(Object.keys(EN).filter((k) => !(k in ES))).toEqual([]);
  });
  it('has no empty strings', () => {
    expect(Object.entries({ ...EN }).filter(([, v]) => v === '')).toEqual([]);
    expect(Object.entries({ ...ES }).filter(([, v]) => v === '')).toEqual([]);
  });
  it('uses the same {placeholders} and markup tags in both languages', () => {
    for (const k of Object.keys(EN)) {
      expect([k, placeholders(ES[k])]).toEqual([k, placeholders(EN[k])]);
      expect([k, tags(ES[k])]).toEqual([k, tags(EN[k])]);
    }
  });
  it('never calls conditions "safe" / "seguro"', () => {
    expect(Object.entries(EN).filter(([, v]) => /\bsafe\b/i.test(v))).toEqual([]);
    expect(Object.entries(ES).filter(([, v]) => /\bsegur[oa]s?\b/i.test(v))).toEqual([]);
  });
  it('keeps the required Spanish labels', () => {
    expect(es.badge.real).toBe('Datos reales');
    expect(es.badge.replay).toBe('Replay histórico');
    expect(es.badge.temp).toBe('Audio provisional');
    expect(es.badge.illustrative).toBe('Simulación ilustrativa');
    expect(es.badge.demo).toBe('Demo');
    expect(es.badge.experimental).toBe('Experimental');
  });
});
