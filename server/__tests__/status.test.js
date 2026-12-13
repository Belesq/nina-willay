import { describe, expect, it } from 'vitest';
import { critic, dailyHandler } from '../handlers.js';
import { statusHandler, _resetStatus } from '../status.js';

const memRedis = () => {
  const data = new Map();
  return {
    data,
    set: async (k, v) => { data.set(k, v); return 'OK'; },
    get: async (k) => data.get(k) ?? null,
  };
};

describe('Critic', () => {
  it('blocks forbidden wording and adds a missing disclaimer', () => {
    expect(critic('Hoy es seguro quemar').ok).toBe(false);
    expect(critic('It is safe today', 'en').ok).toBe(false);
    const c = critic('Evite el fuego de 11 a 17.');
    expect(c).toMatchObject({ ok: true, note: 'disclaimer added' });
    expect(c.text).toMatch(/No garantiza seguridad/);
    expect(critic('Evite el fuego. Indicador experimental. No garantiza seguridad.').note).toBe('passed');
  });
});

describe('/estado', () => {
  it('the daily cycle stores a public 4-step log with no chat ids', async () => {
    const { createStore } = await import('../store.js');
    const r = memRedis();
    const store = createStore(r, () => Date.parse('2026-12-13T10:00:00Z'));
    store.subscribersOf = async () => ['123456789'];
    store.alreadySent = async () => false;
    store.getChat = async () => ({ lang: 'es' });
    store.createAlert = async () => ({ id: 'a1' });
    const sent = [];
    const out = await dailyHandler({ headers: { authorization: 'Bearer s' }, query: {} }, {
      store, cronSecret: 's', explainImage: false, recordedAudio: new Set(),
      tg: async (m, p) => { sent.push({ m, p }); return { ok: true }; },
      summaryFor: async () => { throw new Error('no weather'); },
    });
    expect(out.status).toBe(200);
    const run = await store.lastRun();
    expect(run.steps.map((s) => s.step)).toEqual(['forecaster', 'verifier', 'critic', 'communicator']);
    expect(run.steps[0].outcome).toMatch(/^0\/5 communities with weather/);
    expect(JSON.stringify(run)).not.toContain('123456789');
  });
  it('reports every component with green/amber/red and no secrets', async () => {
    _resetStatus();
    const store = { lastRun: async () => ({ date: '2026-12-13', startedAt: '2026-12-13T10:00:00Z', finishedAt: '2026-12-13T10:00:05Z', automatic: true, communities: 5, channels: { telegram: { sent: 2 } }, steps: [] }), ping: async () => true };
    const fetchImpl = async () => ({ ok: true, status: 200, json: async () => [], text: async () => '' });
    const out = await statusHandler({ method: 'GET' }, { store, fetchImpl, now: () => Date.parse('2026-12-13T13:00:00Z'), twilio: { configured: false },
      tg: async () => ({ ok: true, result: { url: 'https://x.example/api/telegram?secret=zzz', pending_update_count: 0 } }) });
    expect(out.status).toBe(200);
    const ids = out.body.components.map((c) => c.id);
    expect(ids).toEqual(['openmeteo', 'firms', 'telegram', 'daily', 'twilio', 'redis', 'station']);
    const by = Object.fromEntries(out.body.components.map((c) => [c.id, c.state]));
    expect(by).toMatchObject({ openmeteo: 'green', telegram: 'green', daily: 'green', twilio: 'amber', redis: 'green' });
    expect(JSON.stringify(out.body)).not.toMatch(/secret|zzz|x\.example/);
  });
});
