import { Redis } from '@upstash/redis';

// Upstash Redis connection. Vercel's Upstash integration sets KV_REST_API_URL / KV_REST_API_TOKEN;
// a direct Upstash setup uses UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN. Either works.
// Values are never logged.
export function redisConfig(env = process.env) {
  if (env.KV_REST_API_URL && env.KV_REST_API_TOKEN) {
    return { url: env.KV_REST_API_URL, token: env.KV_REST_API_TOKEN, source: 'KV_REST_API' };
  }
  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
    return { url: env.UPSTASH_REDIS_REST_URL, token: env.UPSTASH_REDIS_REST_TOKEN, source: 'UPSTASH_REDIS_REST' };
  }
  return null;
}

let client = null;

/** Shared client; tests inject a fake with setRedis(). */
export function getRedis() {
  if (client) return client;
  const cfg = redisConfig();
  if (!cfg) throw new Error('Redis is not configured (KV_REST_API_* or UPSTASH_REDIS_REST_*)');
  client = new Redis({ url: cfg.url, token: cfg.token });
  return client;
}

export function setRedis(fake) {
  client = fake;
}
