import { timingSafeEqual } from 'node:crypto';

export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const header = (req, name) => {
  const v = req.headers?.[name] ?? req.headers?.[name.toLowerCase()];
  return Array.isArray(v) ? v[0] : v;
};

export const bearerOk = (req, secret) => safeEqual(String(header(req, 'authorization') ?? '').replace(/^Bearer\s+/i, ''), secret ?? '');

