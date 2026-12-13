// In-memory stand-in for the subset of @upstash/redis the server uses. Records TTLs so tests can check them.
export function createFakeRedis() {
  const data = new Map();
  const ttl = new Map();
  const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));
  const api = {
    data,
    ttl,
    async get(k) { return data.has(k) ? clone(data.get(k)) : null; },
    async set(k, v, opts) { data.set(k, clone(v)); if (opts?.ex) ttl.set(k, opts.ex); return 'OK'; },
    async del(...keys) { let n = 0; for (const k of keys) { if (data.delete(k)) n++; ttl.delete(k); } return n; },
    async expire(k, s) { if (data.has(k)) ttl.set(k, s); return data.has(k) ? 1 : 0; },
    async incr(k) { const v = (data.get(k) ?? 0) + 1; data.set(k, v); return v; },
    async hincrby(k, f, by) { const h = data.get(k) ?? {}; h[f] = (h[f] ?? 0) + by; data.set(k, h); return h[f]; },
    async hset(k, obj) { const h = data.get(k) ?? {}; Object.assign(h, clone(obj)); data.set(k, h); return Object.keys(obj).length; },
    async hgetall(k) { return data.has(k) ? clone(data.get(k)) : null; },
    async sadd(k, ...m) { const s = new Set(data.get(k) ?? []); m.forEach((x) => s.add(String(x))); data.set(k, [...s]); return m.length; },
    async srem(k, ...m) { const s = new Set(data.get(k) ?? []); m.forEach((x) => s.delete(String(x))); data.set(k, [...s]); return m.length; },
    async smembers(k) { return [...(data.get(k) ?? [])]; },
    async rpush(k, ...v) { const l = data.get(k) ?? []; l.push(...clone(v)); data.set(k, l); return l.length; },
    async lrange(k, a, b) { const l = data.get(k) ?? []; return clone(l.slice(a, b === -1 ? undefined : b + 1)); },
  };
  return api;
}
