const GRID_SIZE = 41;
const CELL_SIZE_M = 50;
const CENTER = Math.floor(GRID_SIZE / 2);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function seededRandom(seed) {
  let state;
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    state = Math.trunc(seed) >>> 0;
  } else {
    state = 2166136261;
    for (const char of String(seed)) state = Math.imul(state ^ char.charCodeAt(0), 16777619) >>> 0;
  }
  if (state === 0) state = 0x6d2b79f5;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

function ignitionProbability(dr, dc, windKmh, windDirDeg, dryness) {
  const length = Math.hypot(dr, dc);
  const theta = (windDirDeg ?? 0) * Math.PI / 180;
  // Rows increase southward; wind direction is clockwise from north, toward travel.
  const alignment = (dc / length) * Math.sin(theta) + (-dr / length) * Math.cos(theta);
  const base = 0.015 + windKmh * 0.0025 + dryness * 0.08;
  const windBias = windDirDeg == null ? 0 : Math.min(windKmh / 40, 1) * 0.75;
  return clamp(base * (1 + windBias * alignment), 0, 0.95);
}

function legacyDryness({ rh, dryDays }) {
  const days = typeof dryDays === 'number' ? dryDays : dryDays?.days;
  const dryDaySignal = days == null ? 0.5 : clamp(days / 15, 0, 1);
  const humiditySignal = rh == null ? 0.5 : clamp((100 - rh) / 100, 0, 1);
  return clamp(dryDaySignal * 0.6 + humiditySignal * 0.4, 0, 1);
}

/**
 * Run an illustrative simulation, not a validated fire model, on a 41×41 grid.
 * Cells are 50 m; `dryness` is normalized from 0 (less dry) to 1 (very dry).
 * Wind direction is clockwise from north and points toward travel. Probabilities
 * represent the share of seeded runs where a cell burned within `steps` steps.
 * Legacy `wind`, `windDir`, `rh`, and `dryDays` keys remain accepted for P2's UI.
 */
export function simulateSpread({
  windKmh: requestedWindKmh,
  windDirDeg: requestedWindDirDeg,
  dryness: requestedDryness,
  steps = 10,
  runs = 200,
  seed = 1,
  // P2 panel's established inputs:
  wind,
  windDir,
  rh,
  dryDays,
} = {}) {
  const windKmh = requestedWindKmh ?? wind ?? 0;
  const windDirDeg = requestedWindDirDeg !== undefined ? requestedWindDirDeg : (windDir ?? null);
  const dryness = requestedDryness ?? legacyDryness({ rh, dryDays });

  if (!Number.isFinite(windKmh) || windKmh < 0) throw new RangeError('windKmh must be a non-negative number.');
  if (windDirDeg != null && !Number.isFinite(windDirDeg)) throw new TypeError('windDirDeg must be a finite number or null.');
  if (!Number.isFinite(dryness) || dryness < 0 || dryness > 1) throw new RangeError('dryness must be between 0 and 1.');
  if (!Number.isInteger(steps) || steps < 0) throw new RangeError('steps must be a non-negative integer.');
  if (!Number.isInteger(runs) || runs < 1) throw new RangeError('runs must be a positive integer.');

  const normalizedDirection = windDirDeg == null ? null : ((windDirDeg % 360) + 360) % 360;
  const random = seededRandom(seed);
  const burnedCounts = new Uint32Array(GRID_SIZE * GRID_SIZE);

  for (let run = 0; run < runs; run++) {
    const burned = new Uint8Array(GRID_SIZE * GRID_SIZE);
    let frontier = [CENTER * GRID_SIZE + CENTER];
    burned[frontier[0]] = 1;

    for (let step = 0; step < steps && frontier.length > 0; step++) {
      const nextFrontier = [];
      for (const cell of frontier) {
        const row = Math.floor(cell / GRID_SIZE), column = cell % GRID_SIZE;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nextRow = row + dr, nextColumn = column + dc;
          if (nextRow < 0 || nextRow >= GRID_SIZE || nextColumn < 0 || nextColumn >= GRID_SIZE) continue;
          const neighbor = nextRow * GRID_SIZE + nextColumn;
          if (burned[neighbor]) continue;
          if (random() < ignitionProbability(dr, dc, windKmh, normalizedDirection, dryness)) {
            burned[neighbor] = 1;
            nextFrontier.push(neighbor);
          }
        }
      }
      frontier = nextFrontier;
    }

    for (let cell = 0; cell < burned.length; cell++) burnedCounts[cell] += burned[cell];
  }

  const grid = Array.from({ length: GRID_SIZE }, (_, row) =>
    Array.from({ length: GRID_SIZE }, (_, column) => burnedCounts[row * GRID_SIZE + column] / runs));
  const params = {
    windKmh,
    windDirDeg: normalizedDirection,
    dryness,
    steps,
    runs,
    seed,
    gridSize: GRID_SIZE,
    cellSizeM: CELL_SIZE_M,
  };

  return {
    grid,
    cellSizeM: CELL_SIZE_M,
    cellKm: CELL_SIZE_M / 1000,
    runs,
    params,
    note: 'Illustrative simulation, not a validated fire model.',
    // Newer explicit names retained as additive aliases for other callers.
    probabilityGrid: grid,
    parameters: params,
  };
}
