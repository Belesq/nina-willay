import { firmsHandler } from '../server/firms.js';

// GET /api/firms — live NASA FIRMS VIIRS NRT detections for the valley, last 2 days. The MAP_KEY never leaves the server.
export default async function handler(req, res) {
  try {
    const out = await firmsHandler({ method: req.method });
    for (const [k, v] of Object.entries(out.headers ?? {})) res.setHeader(k, v);
    res.status(out.status).json(out.body);
  } catch {
    res.setHeader('Cache-Control', 'no-store');
    res.status(500).json({ ok: false, error: 'server error' });
  }
}
